import os
import re
import uuid
from typing import List, Optional, Tuple
from urllib.parse import urlparse, parse_qs

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app import database, models
from app.api.endpoints.auth import get_current_user, require_amir_user
from app.logger import logger
from app.schemas import (
    SessionMediaLinkRequest,
    SessionMediaOut,
    SessionMediaUpdateRequest,
)

router = APIRouter()

MEDIA_UPLOAD_DIR = os.path.join("static", "uploads", "session_media")
MEDIA_URL_PREFIX = "/assets/uploads/session_media/"

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".ogg", ".mov"}
MAX_IMAGE_BYTES = 15 * 1024 * 1024    # 15 MB
MAX_VIDEO_BYTES = 500 * 1024 * 1024   # 500 MB
CHUNK_READ_SIZE = 1024 * 1024         # 1 MB chunked streaming writes


def serialize_media(m: models.SessionMedia) -> dict:
    return {
        "id": m.id,
        "course_id": m.course_id,
        "item_id": m.item_id,
        "media_type": m.media_type,
        "title": m.title,
        "caption": m.caption,
        "url": m.url,
        "original_url": m.original_url,
        "position": m.position or "top",
        "order": m.order or 0,
    }


def serialize_item_media(item: models.OutlineItem) -> List[dict]:
    items = sorted(item.media or [], key=lambda m: (m.order or 0, m.id))
    return [serialize_media(m) for m in items]


def parse_media_link(raw_url: str) -> Tuple[str, str, str]:
    """
    Validates and normalizes an external image, video, or embed link (Aparat, YouTube, Vimeo).
    Returns (media_type, resolved_url, original_url).
    """
    url = (raw_url or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="لینک رسانه نمی‌تواند خالی باشد.")

    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise HTTPException(status_code=400, detail="لینک واردشده معتبر نیست. لینک باید با http:// یا https:// شروع شود.")

    host = parsed.netloc.lower().replace("www.", "")
    path = parsed.path or ""

    # 1. Aparat: https://www.aparat.com/v/HASH or embed URL
    if host.endswith("aparat.com"):
        m_v = re.search(r"/v/([A-Za-z0-9_-]+)", path)
        m_embed = re.search(r"/videohash/([A-Za-z0-9_-]+)", path)
        video_hash = (m_v.group(1) if m_v else (m_embed.group(1) if m_embed else None))
        if not video_hash:
            raise HTTPException(status_code=400, detail="لینک آپارات نامعتبر است (مثال: https://www.aparat.com/v/xxxxx).")
        embed_url = f"https://www.aparat.com/video/video/embed/videohash/{video_hash}/vt/frame"
        return "embed", embed_url, url

    # 2. YouTube: watch?v=ID, youtu.be/ID, /shorts/ID, /embed/ID
    if host in ("youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"):
        video_id = None
        if host == "youtu.be":
            video_id = path.strip("/").split("/")[0]
        elif path.startswith("/watch"):
            video_id = (parse_qs(parsed.query).get("v") or [None])[0]
        elif path.startswith("/embed/") or path.startswith("/shorts/"):
            parts = path.strip("/").split("/")
            if len(parts) >= 2:
                video_id = parts[1]
        if not video_id or not re.match(r"^[A-Za-z0-9_-]{6,20}$", video_id):
            raise HTTPException(status_code=400, detail="لینک یوتیوب نامعتبر است.")
        embed_url = f"https://www.youtube.com/embed/{video_id}"
        return "embed", embed_url, url

    # 3. Vimeo: vimeo.com/123456 or player.vimeo.com/video/123456
    if host in ("vimeo.com", "player.vimeo.com"):
        m_vm = re.search(r"/(?:video/)?(\d+)", path)
        if not m_vm:
            raise HTTPException(status_code=400, detail="لینک ویمیو نامعتبر است.")
        embed_url = f"https://player.vimeo.com/video/{m_vm.group(1)}"
        return "embed", embed_url, url

    # 4. Direct video file URL
    ext = os.path.splitext(path)[1].lower()
    if ext in VIDEO_EXTENSIONS:
        return "video", url, url

    # 5. Direct image URL (explicit image extension or general direct image link)
    if ext in IMAGE_EXTENSIONS or ext == ".svg":
        return "image", url, url

    # Default to image if user pasted an image CDN URL without extension (e.g. Unsplash)
    return "image", url, url


def save_uploaded_media_file(upload: UploadFile) -> Tuple[str, str, int]:
    """
    Validates an uploaded image or video file and streams it to disk in 1MB chunks.
    Runs synchronously in FastAPI's worker threadpool so the event loop is never blocked.
    Returns (media_type, public_url, size_bytes).
    """
    if not upload or not upload.filename:
        raise HTTPException(status_code=400, detail="هیچ فایلی انتخاب نشده است.")

    ext = os.path.splitext(upload.filename)[1].lower()
    if ext in IMAGE_EXTENSIONS:
        media_type = "image"
        max_bytes = MAX_IMAGE_BYTES
    elif ext in VIDEO_EXTENSIONS:
        media_type = "video"
        max_bytes = MAX_VIDEO_BYTES
    else:
        raise HTTPException(
            status_code=400,
            detail="فرمت فایل پشتیبانی نمی‌شود. فرمت‌های مجاز: تصاویر (JPG, PNG, WEBP, GIF) و ویدیوها (MP4, WEBM, OGG, MOV).",
        )

    os.makedirs(MEDIA_UPLOAD_DIR, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    disk_path = os.path.join(MEDIA_UPLOAD_DIR, safe_name)

    total_bytes = 0
    try:
        with open(disk_path, "wb") as out_file:
            while True:
                chunk = upload.file.read(CHUNK_READ_SIZE)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise HTTPException(
                        status_code=400,
                        detail=f"حجم فایل بیشتر از حد مجاز ({max_bytes // (1024 * 1024)} مگابایت) است.",
                    )
                out_file.write(chunk)
    except HTTPException:
        if os.path.exists(disk_path):
            try:
                os.remove(disk_path)
            except Exception:
                pass
        raise
    except Exception as exc:
        if os.path.exists(disk_path):
            try:
                os.remove(disk_path)
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=f"خطا در ذخیره فایل: {str(exc)}")

    if total_bytes == 0:
        if os.path.exists(disk_path):
            try:
                os.remove(disk_path)
            except Exception:
                pass
        raise HTTPException(status_code=400, detail="فایل آپلودشده خالی است.")

    return media_type, f"{MEDIA_URL_PREFIX}{safe_name}", total_bytes


def cleanup_unreferenced_media_file(db: Session, url: Optional[str]) -> None:
    """
    Reference-counted disk cleanup: removes a locally uploaded session media file
    ONLY when zero remaining SessionMedia rows reference it (protects enrolled clones).
    """
    if not url or not url.startswith(MEDIA_URL_PREFIX):
        return
    remaining = db.query(models.SessionMedia).filter(models.SessionMedia.url == url).count()
    if remaining > 0:
        return
    filename = os.path.basename(url)
    disk_path = os.path.join(MEDIA_UPLOAD_DIR, filename)
    if os.path.exists(disk_path):
        try:
            os.remove(disk_path)
            logger.log_info(f"Removed unreferenced media file: {disk_path}")
        except Exception as exc:
            logger.log_error(f"Could not delete media file {disk_path}: {str(exc)}")


def sync_item_media_to_enrolled_clones(
    db: Session,
    source_course: models.Course,
    source_item: models.OutlineItem,
) -> None:
    """
    When the author of a globally-published course adds, updates, or deletes media on a session,
    propagates the session's current media list to all existing enrolled clones so EVERY user
    (both already enrolled and future enrollees) sees the latest videos & images.
    """
    if not source_course or source_course.source_course_id is not None:
        return
    if not source_course.is_published:
        return

    clones = db.query(models.Course).filter(models.Course.source_course_id == source_course.id).all()
    if not clones:
        return

    author_media = sorted(source_item.media or [], key=lambda m: (m.order or 0, m.id))

    for clone in clones:
        target_item = None
        if source_item.session_id:
            target_item = next((it for it in clone.items if it.session_id == source_item.session_id), None)
        if not target_item:
            target_item = next((it for it in clone.items if it.order == source_item.order), None)
        if not target_item:
            continue

        # Replace cloned item's media with mirrors of the author's media
        db.query(models.SessionMedia).filter(models.SessionMedia.item_id == target_item.id).delete()
        for idx, m in enumerate(author_media):
            db.add(models.SessionMedia(
                course_id=clone.id,
                item_id=target_item.id,
                media_type=m.media_type,
                title=m.title,
                caption=m.caption,
                url=m.url,
                original_url=m.original_url,
                position=m.position or "top",
                order=idx,
            ))


def _ensure_author_item(db: Session, item_id: int, user_id: int) -> models.OutlineItem:
    item = db.query(models.OutlineItem).filter(models.OutlineItem.id == item_id).first()
    if not item or not item.course or item.course.user_id != user_id:
        raise HTTPException(status_code=404, detail="جلسه مورد نظر یافت نشد.")
    if item.course.source_course_id is not None or item.course.assigned_by_admin_id is not None:
        raise HTTPException(
            status_code=403,
            detail="مدیریت ویدیو و تصویر فقط برای سازنده اصلی دوره مجاز است.",
        )
    return item


@router.post("/media/upload-draft")
def upload_draft_media(
    file: UploadFile = File(...),
    current_user: models.User = Depends(require_amir_user),
):
    """
    Uploads an image or video during course creation/editing (before the session is saved).
    Returns the public URL and detected media_type so it can be attached to a draft session.
    """
    media_type, public_url, size_bytes = save_uploaded_media_file(file)
    logger.log_success(f"Uploaded draft {media_type} media ({size_bytes} bytes) by user {current_user.id}: {public_url}")
    return {
        "media_type": media_type,
        "url": public_url,
        "original_url": None,
        "filename": file.filename,
        "size_bytes": size_bytes,
    }


@router.post("/media/parse-link")
def parse_draft_media_link(
    payload: SessionMediaLinkRequest,
    current_user: models.User = Depends(require_amir_user),
):
    """Validates and normalizes an Aparat/YouTube/Vimeo/direct media URL for course creation drafts."""
    media_type, resolved_url, original_url = parse_media_link(payload.url)
    position = payload.position if payload.position in ("top", "bottom") else "top"
    return {
        "media_type": media_type,
        "url": resolved_url,
        "original_url": original_url,
        "title": (payload.title or "").strip() or None,
        "caption": (payload.caption or "").strip() or None,
        "position": position,
    }


@router.get("/items/{item_id}/media", response_model=List[SessionMediaOut])
def list_item_media(
    item_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Lists all media attached to a session (accessible to course author and enrolled learners)."""
    item = db.query(models.OutlineItem).filter(models.OutlineItem.id == item_id).first()
    if not item or not item.course or item.course.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="جلسه مورد نظر یافت نشد.")
    return serialize_item_media(item)


@router.post("/items/{item_id}/media/upload", response_model=SessionMediaOut)
def upload_item_media(
    item_id: int,
    file: UploadFile = File(...),
    title: str = Form(default=""),
    caption: str = Form(default=""),
    position: str = Form(default="top"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Uploads an image or video directly to a session and syncs it to enrolled clones if published."""
    item = _ensure_author_item(db, item_id, current_user.id)
    media_type, public_url, _ = save_uploaded_media_file(file)
    pos = position if position in ("top", "bottom") else "top"
    next_order = len(item.media or [])

    db_media = models.SessionMedia(
        course_id=item.course_id,
        item_id=item.id,
        media_type=media_type,
        title=(title or "").strip() or os.path.splitext(file.filename or "")[0] or None,
        caption=(caption or "").strip() or None,
        url=public_url,
        original_url=None,
        position=pos,
        order=next_order,
    )
    db.add(db_media)
    db.flush()
    db.refresh(item)
    sync_item_media_to_enrolled_clones(db, item.course, item)
    db.commit()
    db.refresh(db_media)
    logger.log_success(f"Added {media_type} media (ID={db_media.id}) to item {item.id}")
    return serialize_media(db_media)


@router.post("/items/{item_id}/media/link", response_model=SessionMediaOut)
def add_item_media_link(
    item_id: int,
    payload: SessionMediaLinkRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Attaches an Aparat, YouTube, Vimeo, or direct video/image URL to a session."""
    item = _ensure_author_item(db, item_id, current_user.id)
    media_type, resolved_url, original_url = parse_media_link(payload.url)
    pos = payload.position if payload.position in ("top", "bottom") else "top"
    next_order = len(item.media or [])

    db_media = models.SessionMedia(
        course_id=item.course_id,
        item_id=item.id,
        media_type=media_type,
        title=(payload.title or "").strip() or None,
        caption=(payload.caption or "").strip() or None,
        url=resolved_url,
        original_url=original_url,
        position=pos,
        order=next_order,
    )
    db.add(db_media)
    db.flush()
    db.refresh(item)
    sync_item_media_to_enrolled_clones(db, item.course, item)
    db.commit()
    db.refresh(db_media)
    logger.log_success(f"Added {media_type} link media (ID={db_media.id}) to item {item.id}")
    return serialize_media(db_media)


@router.patch("/items/{item_id}/media/{media_id}", response_model=SessionMediaOut)
def update_item_media(
    item_id: int,
    media_id: int,
    payload: SessionMediaUpdateRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Updates media title, caption, or position (top/bottom)."""
    item = _ensure_author_item(db, item_id, current_user.id)
    db_media = (
        db.query(models.SessionMedia)
        .filter(models.SessionMedia.id == media_id, models.SessionMedia.item_id == item.id)
        .first()
    )
    if not db_media:
        raise HTTPException(status_code=404, detail="رسانه مورد نظر یافت نشد.")

    if payload.title is not None:
        db_media.title = payload.title.strip() or None
    if payload.caption is not None:
        db_media.caption = payload.caption.strip() or None
    if payload.position in ("top", "bottom"):
        db_media.position = payload.position

    db.flush()
    db.refresh(item)
    sync_item_media_to_enrolled_clones(db, item.course, item)
    db.commit()
    db.refresh(db_media)
    return serialize_media(db_media)


@router.delete("/items/{item_id}/media/{media_id}")
def delete_item_media(
    item_id: int,
    media_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Deletes a media item from a session, syncs enrolled clones, and removes unreferenced disk files."""
    item = _ensure_author_item(db, item_id, current_user.id)
    db_media = (
        db.query(models.SessionMedia)
        .filter(models.SessionMedia.id == media_id, models.SessionMedia.item_id == item.id)
        .first()
    )
    if not db_media:
        raise HTTPException(status_code=404, detail="رسانه مورد نظر یافت نشد.")

    media_url = db_media.url
    db.delete(db_media)
    db.flush()
    db.refresh(item)
    sync_item_media_to_enrolled_clones(db, item.course, item)
    db.commit()
    cleanup_unreferenced_media_file(db, media_url)
    return {"status": "success"}
