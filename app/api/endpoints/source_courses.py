import datetime
import json
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, File, Form, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app import models, database
from app.logger import logger
from app.schemas import CourseOut, SourceCourseConfirmRequest
from app.services import agent_service
from app.services.settings_service import resolve_user_ai_config, get_cognitive_summaries
from app.services.source_ingestion_service import (
    MAX_FILES_PER_REQUEST,
    MAX_TOTAL_CHARS,
    build_source_context_for_item,
    chunk_sources,
    clean_extracted_text,
    extract_text_from_file,
)
from app.services.quiz_gate_service import get_course_quiz_gate_map
from app.api.endpoints.media import serialize_item_media
from app.api.endpoints.auth import get_current_user, require_amir_user

router = APIRouter()


def _collect_sources(
    files: Optional[List[UploadFile]],
    raw_text: Optional[str],
) -> List[dict]:
    """Extracts and validates text from uploaded files and/or pasted raw text."""
    collected: List[dict] = []
    valid_files = [f for f in (files or []) if f and f.filename]

    if len(valid_files) > MAX_FILES_PER_REQUEST:
        raise HTTPException(
            status_code=400,
            detail=f"حداکثر تعداد فایل مجاز در هر درخواست {MAX_FILES_PER_REQUEST} فایل است.",
        )

    for upload in valid_files:
        raw_bytes = upload.file.read()
        try:
            source_type, text = extract_text_from_file(upload.filename, raw_bytes)
        except ValueError as ve:
            raise HTTPException(status_code=400, detail=str(ve))
        collected.append({
            "filename": upload.filename,
            "source_type": source_type,
            "raw_text": text,
            "char_count": len(text),
        })

    cleaned_raw = clean_extracted_text(raw_text or "")
    if cleaned_raw:
        collected.append({
            "filename": "متن واردشده توسط کاربر",
            "source_type": "text",
            "raw_text": cleaned_raw,
            "char_count": len(cleaned_raw),
        })

    if not collected:
        raise HTTPException(
            status_code=400,
            detail="لطفاً حداقل یک فایل (PDF، Word، TXT، Markdown) آپلود کنید یا متن خود را وارد نمایید.",
        )

    total_chars = sum(s["char_count"] for s in collected)
    if total_chars < 80:
        raise HTTPException(
            status_code=400,
            detail="حجم متن استخراج‌شده برای ساخت یک دوره خیلی کم است (حداقل ۸۰ کاراکتر نیاز است).",
        )

    if total_chars > MAX_TOTAL_CHARS:
        raise HTTPException(
            status_code=400,
            detail=f"مجموع متن منابع ({total_chars:,} کاراکتر) بیشتر از سقف مجاز ({MAX_TOTAL_CHARS:,} کاراکتر) است. لطفاً محتوا را به چند دوره تقسیم کنید.",
        )

    return collected


def _serialize_course_out(course: models.Course, db: Session) -> dict:
    completed = [i for i in course.items if i.is_completed]
    progress = (len(completed) / len(course.items) * 100) if course.items else 0
    gate_map = get_course_quiz_gate_map(db, course.user_id, course.items)

    def _parse_list(raw):
        try:
            return json.loads(raw) if raw else []
        except Exception:
            return []

    items_out = []
    for item in sorted(course.items, key=lambda x: x.order):
        g = gate_map.get(item.id, {})
        items_out.append({
            "id": item.id,
            "session_id": item.session_id,
            "title": item.title,
            "chapter": item.chapter,
            "chapter_id": item.chapter_id,
            "description": item.description,
            "learning_objectives": _parse_list(item.learning_objectives),
            "key_concepts": _parse_list(item.key_concepts),
            "order": item.order,
            "is_completed": item.is_completed,
            "content": item.content,
            "study_time": item.study_time,
            "source_chunk_ids": _parse_list(item.source_chunk_ids),
            "is_locked": g.get("is_locked", False),
            "quiz_passed": g.get("quiz_passed", False),
            "best_quiz_score": g.get("best_quiz_score"),
            "media": serialize_item_media(item),
        })

    return {
        "id": course.id,
        "title": course.title,
        "short_title": course.short_title,
        "description": course.description,
        "course_description": course.course_description,
        "level": course.level,
        "hours": course.hours,
        "total_estimated_hours": course.total_estimated_hours,
        "sessions": course.sessions,
        "target_user_summary": course.target_user_summary,
        "course_goal": course.course_goal,
        "learning_outcomes": _parse_list(course.learning_outcomes),
        "prerequisites": _parse_list(course.prerequisites),
        "progress": progress,
        "color": course.color or "purple",
        "cover_image": course.cover_image,
        "is_published": course.is_published,
        "published_at": course.published_at.isoformat() if course.published_at else None,
        "source_course_id": course.source_course_id,
        "source_mode": course.source_mode or "ai",
        "assigned_by_admin_id": course.assigned_by_admin_id,
        "has_department_exercises": __import__("app.services.exercise_service", fromlist=["is_enterprise_ai_course"]).is_enterprise_ai_course(course),
        "items": items_out,
    }


@router.post("/courses/from-source/extract")
def extract_source_preview(
    files: List[UploadFile] = File(default=[]),
    raw_text: str = Form(default=""),
    current_user: models.User = Depends(require_amir_user),
):
    """
    Lightweight preview endpoint (no LLM call): extracts text from uploaded files and/or raw text
    so the user can verify Persian PDF/Word extraction quality before generating the outline.
    """
    sources = _collect_sources(files, raw_text)
    chunks = chunk_sources(sources)
    total_chars = sum(s["char_count"] for s in sources)
    return {
        "sources": [
            {
                "filename": s["filename"],
                "source_type": s["source_type"],
                "char_count": s["char_count"],
                "preview": s["raw_text"][:500],
            }
            for s in sources
        ],
        "total_chars": total_chars,
        "total_chunks": len(chunks),
    }


@router.post("/courses/from-source/analyze")
def analyze_source_course(
    files: List[UploadFile] = File(default=[]),
    raw_text: str = Form(default=""),
    source_mode: str = Form(default="strict_source"),
    level: str = Form(default="default"),
    duration_sessions: int = Form(default=0),
    learning_style: str = Form(default="default"),
    custom_instructions: str = Form(default=""),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(require_amir_user),
):
    """
    Extracts and chunks user-provided sources, then invokes the AI curriculum designer
    to produce a reviewed draft course outline mapped to exact chunk indices.
    """
    logger.log_info(f"API Endpoint: /courses/from-source/analyze hit by user {current_user.id}")

    if source_mode not in ("strict_source", "enriched_source"):
        source_mode = "strict_source"

    sources = _collect_sources(files, raw_text)
    chunks = chunk_sources(sources)
    if not chunks:
        raise HTTPException(status_code=400, detail="هیچ بخش متنی قابل پردازشی از منابع استخراج نشد.")

    ai_cfg = resolve_user_ai_config(db, current_user.id)
    try:
        result = agent_service.generate_outline_from_source(
            chunks=chunks,
            source_mode=source_mode,
            level=level,
            duration_sessions=duration_sessions if duration_sessions and duration_sessions > 0 else None,
            learning_style=learning_style,
            custom_instructions=custom_instructions,
            user_info=ai_cfg["user_info"],
            api_key=ai_cfg["api_key"],
            content_model=ai_cfg["content_model"],
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as exc:
        logger.log_error(f"Source course outline generation failed: {str(exc)}")
        raise HTTPException(status_code=500, detail=f"خطا در تحلیل منبع و طراحی سرفصل‌ها: {str(exc)}")

    total_chars = sum(s["char_count"] for s in sources)
    return {
        "course_data": result["course_data"],
        "source_mode": source_mode,
        "sources": sources,
        "chunks": chunks,
        "stats": {
            "total_chars": total_chars,
            "total_chunks": len(chunks),
            "total_sessions": result["total_sessions"],
            "strategy": result["strategy"],
        },
    }


@router.post("/courses/from-source/confirm", response_model=CourseOut)
def confirm_source_course(
    payload: SourceCourseConfirmRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(require_amir_user),
):
    """
    Persists a reviewed source-grounded course, its source documents, numbered chunks,
    and OutlineItems (with source_chunk_ids mapping) in SQLite.
    """
    if not payload.title or not payload.title.strip():
        raise HTTPException(status_code=400, detail="عنوان دوره نمی‌تواند خالی باشد.")
    total_sessions = sum(len(ch.sessions) for ch in payload.chapters)
    if total_sessions == 0:
        raise HTTPException(status_code=400, detail="دوره باید حداقل یک جلسه داشته باشد.")

    source_mode = payload.source_mode if payload.source_mode in ("strict_source", "enriched_source") else "strict_source"
    logger.log_process_start("Database Operation", f"Saving source-grounded course: {payload.short_title or payload.title}")

    publish_now = bool(payload.is_published)
    db_course = models.Course(
        user_id=current_user.id,
        title=payload.title.strip(),
        short_title=(payload.short_title or payload.title).strip(),
        description=payload.course_description or "",
        course_description=payload.course_description or "",
        level=payload.level or "متوسط",
        hours=payload.total_estimated_hours or max(1, total_sessions // 2),
        total_estimated_hours=payload.total_estimated_hours or max(1, total_sessions // 2),
        sessions=total_sessions,
        target_user_summary=payload.target_user_summary or "",
        course_goal=payload.course_goal or "",
        learning_outcomes=json.dumps(payload.learning_outcomes or [], ensure_ascii=False),
        prerequisites=json.dumps(payload.prerequisites or [], ensure_ascii=False),
        color=payload.color or "purple",
        source_mode=source_mode,
        is_published=publish_now,
        published_at=datetime.datetime.utcnow() if publish_now else None,
    )
    db.add(db_course)
    db.commit()
    db.refresh(db_course)

    # Save CourseSource documents
    source_id_by_name = {}
    for src in payload.sources:
        db_src = models.CourseSource(
            course_id=db_course.id,
            filename=src.filename or "منبع کاربر",
            source_type=src.source_type or "text",
            raw_text=src.raw_text or "",
            char_count=src.char_count or len(src.raw_text or ""),
        )
        db.add(db_src)
        db.flush()
        source_id_by_name[db_src.filename] = db_src.id

    # Save numbered CourseSourceChunk records
    valid_chunk_indices = set()
    for ch in payload.chunks:
        db_chunk = models.CourseSourceChunk(
            course_id=db_course.id,
            source_id=source_id_by_name.get(ch.source_name),
            chunk_index=ch.chunk_index,
            source_name=ch.source_name or "",
            heading=ch.heading,
            content=ch.content,
            char_count=ch.char_count or len(ch.content or ""),
        )
        db.add(db_chunk)
        valid_chunk_indices.add(ch.chunk_index)

    # Save OutlineItems with mapped chunk indices
    order = 0
    for ch_idx, chapter in enumerate(payload.chapters):
        ch_id = chapter.chapter_id or f"ch_{ch_idx + 1}"
        for s_idx, session in enumerate(chapter.sessions):
            mapped_chunks = [i for i in (session.source_chunk_indices or []) if i in valid_chunk_indices]
            db_item = models.OutlineItem(
                course_id=db_course.id,
                session_id=session.session_id or f"s_{order + 1}",
                chapter=chapter.title.strip() or f"فصل {ch_idx + 1}",
                chapter_id=ch_id,
                title=session.title.strip() or f"جلسه {s_idx + 1}",
                description=session.description or "",
                learning_objectives=json.dumps(session.learning_objectives or [], ensure_ascii=False),
                key_concepts=json.dumps(session.key_concepts or [], ensure_ascii=False),
                order=order,
                is_completed=False,
                content=None,
                study_time=0,
                source_chunk_ids=json.dumps(mapped_chunks),
            )
            db.add(db_item)
            db.flush()
            for m_idx, m in enumerate(session.media or []):
                if not m.url:
                    continue
                db.add(models.SessionMedia(
                    course_id=db_course.id,
                    item_id=db_item.id,
                    media_type=m.media_type if m.media_type in ("image", "video", "embed") else "image",
                    title=(m.title or "").strip() or None,
                    caption=(m.caption or "").strip() or None,
                    url=m.url.strip(),
                    original_url=m.original_url,
                    position=m.position if m.position in ("top", "bottom") else "top",
                    order=m_idx,
                ))
            order += 1

    db.commit()
    db.refresh(db_course)
    logger.log_success(
        f"Saved source-grounded course '{db_course.title}' (ID={db_course.id}, {order} sessions, {len(payload.chunks)} chunks)"
    )

    # Optional AI cover generation
    if payload.generate_cover:
        try:
            ai_cfg = resolve_user_ai_config(db, current_user.id)
            outline_context = "\n".join(
                [f"- {ch.title}: " + ", ".join([s.title for s in ch.sessions]) for ch in payload.chapters]
            )
            context_text = f"Description: {payload.course_description or ''}\nOutline:\n{outline_context}"
            visual_prompt = agent_service.generate_prompt_for_image(
                db_course.title,
                context_text,
                api_key=ai_cfg["api_key"],
                content_model=ai_cfg["content_model"],
            )
            img_bytes = agent_service.generate_image_cover(
                visual_prompt,
                api_key=ai_cfg["image_api_key"],
                image_model=ai_cfg["image_model"],
            )
            if img_bytes:
                os.makedirs("static/images/covers", exist_ok=True)
                file_path = f"static/images/covers/{db_course.id}.jpg"
                with open(file_path, "wb") as f:
                    f.write(img_bytes)
                db_course.cover_image = f"/assets/images/covers/{db_course.id}.jpg"
                db.commit()
                db.refresh(db_course)
        except Exception as img_err:
            logger.log_error(f"Error generating cover for source course {db_course.id}: {str(img_err)}")

    # Log LearningEventLog for the cognitive profiler
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if user_profile:
        source_names = "، ".join([s.filename for s in payload.sources[:5]])
        event = models.LearningEventLog(
            user_id=user_profile.id,
            event_type="course_created",
            course_title=db_course.title,
            session_title="ایجاد دوره از محتوای شخصی",
            raw_interaction_text=(
                f"کاربر دوره جدیدی به نام '{db_course.title}' از روی منابع شخصی خود ({source_names}) ایجاد کرد. "
                f"توضیحات دوره: '{db_course.course_description or 'ندارد'}' | سطح: '{db_course.level or 'نامشخص'}' | "
                f"تعداد جلسات: {order} | حالت وفاداری: {source_mode}."
            ),
            is_profiled=False,
        )
        db.add(event)
        db.commit()

    return _serialize_course_out(db_course, db)


@router.post("/courses/{course_id}/generate-all")
def generate_all_course_sessions(
    course_id: int,
    generate_cover: bool = False,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Sequentially generates content for all ungenerated sessions in a course,
    streaming NDJSON progress events so the UI can show live per-session progress.
    Commits each session immediately so partial progress is safely preserved.
    """
    course = db.query(models.Course).filter(
        models.Course.id == course_id,
        models.Course.user_id == current_user.id,
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="دوره مورد نظر یافت نشد.")

    ai_cfg = resolve_user_ai_config(db, current_user.id)
    cognitive_summaries = get_cognitive_summaries(db, current_user.id)
    ordered_items = sorted(course.items, key=lambda x: x.order)
    pending_ids = [item.id for item in ordered_items if not (item.content and item.content.strip())]
    already_done = len(ordered_items) - len(pending_ids)
    total_pending = len(pending_ids)

    def event_stream():
        def _emit(obj: dict) -> str:
            return json.dumps(obj, ensure_ascii=False) + "\n"

        yield _emit({
            "type": "start",
            "total": total_pending,
            "already_generated": already_done,
            "total_sessions": len(ordered_items),
        })

        if total_pending == 0:
            yield _emit({"type": "complete", "generated": 0, "failed": 0})
            return

        gen_db = database.SessionLocal()
        generated_count = 0
        failed_count = 0
        try:
            c_db = gen_db.query(models.Course).filter(models.Course.id == course_id).first()
            if not c_db:
                yield _emit({"type": "complete", "generated": 0, "failed": total_pending})
                return

            all_ordered = sorted(c_db.items, key=lambda x: x.order)
            full_outline = [i.title for i in all_ordered]
            detailed_outline = []
            for i in all_ordered:
                try:
                    lo = json.loads(i.learning_objectives) if i.learning_objectives else []
                except Exception:
                    lo = []
                try:
                    kc = json.loads(i.key_concepts) if i.key_concepts else []
                except Exception:
                    kc = []
                detailed_outline.append({
                    "title": i.title,
                    "chapter": i.chapter,
                    "description": i.description,
                    "learning_objectives": lo,
                    "key_concepts": kc,
                })

            try:
                learning_outcomes = json.loads(c_db.learning_outcomes) if c_db.learning_outcomes else []
            except Exception:
                learning_outcomes = []
            try:
                prerequisites = json.loads(c_db.prerequisites) if c_db.prerequisites else []
            except Exception:
                prerequisites = []

            for idx, item_id in enumerate(pending_ids, start=1):
                item = gen_db.query(models.OutlineItem).filter(models.OutlineItem.id == item_id).first()
                if not item:
                    continue

                yield _emit({
                    "type": "progress",
                    "index": idx,
                    "total": total_pending,
                    "item_id": item.id,
                    "title": item.title,
                    "status": "generating",
                })

                try:
                    try:
                        item_lo = json.loads(item.learning_objectives) if item.learning_objectives else []
                    except Exception:
                        item_lo = []
                    try:
                        item_kc = json.loads(item.key_concepts) if item.key_concepts else []
                    except Exception:
                        item_kc = []

                    source_context = build_source_context_for_item(gen_db, item)
                    content = agent_service.get_content(
                        subject=c_db.title,
                        item_title=item.title,
                        course_description=c_db.description or "",
                        full_outline=full_outline,
                        user_info=ai_cfg["user_info"],
                        course_level=c_db.level,
                        course_goal=c_db.course_goal,
                        learning_outcomes=learning_outcomes,
                        prerequisites=prerequisites,
                        target_user=c_db.target_user_summary,
                        detailed_outline=detailed_outline,
                        session_description=item.description,
                        session_learning_objectives=item_lo,
                        session_key_concepts=item_kc,
                        source_context=source_context,
                        source_mode=c_db.source_mode or "ai",
                        learning_style_summary=cognitive_summaries["learning_style_summary"],
                        personality_summary=cognitive_summaries["personality_summary"],
                        coach_chat_summary=c_db.chat_summary,
                        api_key=ai_cfg["api_key"],
                        content_model=ai_cfg["content_model"],
                    )

                    if generate_cover:
                        try:
                            context_text = f"This is a session titled '{item.title}' in the course '{c_db.title}' which covers: {c_db.description or ''}"
                            visual_prompt = agent_service.generate_prompt_for_image(
                                item.title,
                                context_text,
                                api_key=ai_cfg["api_key"],
                                content_model=ai_cfg["content_model"],
                            )
                            img_bytes = agent_service.generate_image_cover(
                                visual_prompt,
                                api_key=ai_cfg["image_api_key"] or ai_cfg["api_key"],
                                image_model=ai_cfg["image_model"],
                            )
                            if img_bytes:
                                os.makedirs("static/images/sessions", exist_ok=True)
                                file_path = f"static/images/sessions/{item.id}.jpg"
                                with open(file_path, "wb") as f:
                                    f.write(img_bytes)
                                img_url = f"/assets/images/sessions/{item.id}.jpg"
                                content = f"![{item.title}]({img_url})\n\n{content}"
                        except Exception as img_err:
                            logger.log_error(f"Batch cover generation skipped for item {item.id}: {str(img_err)}")

                    item.content = content
                    gen_db.commit()
                    generated_count += 1
                    yield _emit({
                        "type": "progress",
                        "index": idx,
                        "total": total_pending,
                        "item_id": item.id,
                        "title": item.title,
                        "status": "done",
                    })
                except Exception as exc:
                    gen_db.rollback()
                    failed_count += 1
                    logger.log_error(f"Batch generation failed for item {item.id}: {str(exc)}")
                    yield _emit({
                        "type": "progress",
                        "index": idx,
                        "total": total_pending,
                        "item_id": item.id,
                        "title": item.title,
                        "status": "error",
                        "error": str(exc),
                    })

            yield _emit({
                "type": "complete",
                "generated": generated_count,
                "failed": failed_count,
            })
        finally:
            gen_db.close()

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")
