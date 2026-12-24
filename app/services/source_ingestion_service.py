import io
import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session

from app import models
from app.logger import logger

SUPPORTED_EXTENSIONS = {".txt", ".md", ".markdown", ".pdf", ".docx"}
MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB per file
MAX_FILES_PER_REQUEST = 10
MAX_TOTAL_CHARS = 450_000  # Safety ceiling (~110k+ tokens)
TARGET_CHUNK_CHARS = 2600
MAX_CHUNK_CHARS = 3600
HARD_SPLIT_OVERLAP = 200


def clean_extracted_text(text: str) -> str:
    """Normalizes extracted text while preserving Persian/Unicode, headings, and code blocks."""
    if not text:
        return ""
    # Remove NUL and control characters except tab/newline
    text = text.replace("\x00", "")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    # Trim trailing spaces per line
    lines = [line.rstrip() for line in text.split("\n")]
    cleaned = "\n".join(lines)
    # Collapse 4+ consecutive newlines to 2
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def extract_text_from_txt(raw_bytes: bytes) -> str:
    """Decodes plain text / markdown files with UTF-8 and Persian Windows-1256 fallbacks."""
    for enc in ("utf-8-sig", "utf-8", "cp1256", "utf-16", "latin-1"):
        try:
            return clean_extracted_text(raw_bytes.decode(enc))
        except Exception:
            continue
    return clean_extracted_text(raw_bytes.decode("utf-8", errors="ignore"))


def extract_text_from_pdf(raw_bytes: bytes, filename: str = "document.pdf") -> str:
    """
    Extracts text from a PDF file.
    Prefers PyMuPDF (fitz) for accurate Persian/RTL layout, with pypdf as fallback.
    """
    extracted_pages: List[str] = []

    # 1. Try PyMuPDF (pymupdf preferred, fallback to legacy fitz alias)
    try:
        try:
            import pymupdf as fitz
        except ImportError:
            import fitz  # PyMuPDF legacy import

        with fitz.open(stream=raw_bytes, filetype="pdf") as doc:
            for page_idx, page in enumerate(doc, start=1):
                page_text = (page.get_text("text") or "").strip()
                if page_text:
                    extracted_pages.append(f"--- صفحه {page_idx} ---\n{page_text}")
    except ImportError:
        logger.log_info("PyMuPDF (fitz) not installed; falling back to pypdf for PDF extraction.")
    except Exception as e:
        logger.log_error(f"PyMuPDF extraction error for '{filename}': {str(e)}")

    # 2. Fallback to pypdf if fitz unavailable or produced nothing
    if not extracted_pages:
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(raw_bytes))
            for page_idx, page in enumerate(reader.pages, start=1):
                page_text = (page.extract_text() or "").strip()
                if page_text:
                    extracted_pages.append(f"--- صفحه {page_idx} ---\n{page_text}")
        except ImportError:
            raise ValueError(
                "کتابخانه استخراج PDF (pymupdf یا pypdf) روی سرور نصب نیست."
            )
        except Exception as e:
            raise ValueError(f"خطا در خواندن فایل PDF «{filename}»: {str(e)}")

    combined = clean_extracted_text("\n\n".join(extracted_pages))
    if len(combined) < 20:
        raise ValueError(
            f"از فایل PDF «{filename}» متنی استخراج نشد. این فایل احتمالاً اسکن‌شده (تصویری) یا رمزگذاری‌شده است."
        )
    return combined


def _extract_docx_stdlib(raw_bytes: bytes) -> str:
    """Zero-dependency fallback extractor for .docx files using zipfile + XML."""
    w_ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    paragraphs: List[str] = []
    with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
        if "word/document.xml" not in zf.namelist():
            raise ValueError("ساختار فایل Word نامعتبر است.")
        xml_bytes = zf.read("word/document.xml")
        root = ET.fromstring(xml_bytes)

        for p in root.iter(f"{w_ns}p"):
            runs: List[str] = []
            for elem in p.iter():
                if elem.tag == f"{w_ns}t" and elem.text:
                    runs.append(elem.text)
                elif elem.tag == f"{w_ns}tab":
                    runs.append("\t")
                elif elem.tag == f"{w_ns}br":
                    runs.append("\n")
            line = "".join(runs).strip()
            if line:
                paragraphs.append(line)
    return clean_extracted_text("\n\n".join(paragraphs))


def extract_text_from_docx(raw_bytes: bytes, filename: str = "document.docx") -> str:
    """
    Extracts paragraphs and tables from a .docx file.
    Uses python-docx if installed, otherwise seamlessly falls back to built-in XML extraction.
    """
    try:
        import docx  # python-docx

        doc = docx.Document(io.BytesIO(raw_bytes))
        blocks: List[str] = []
        for para in doc.paragraphs:
            txt = para.text.strip()
            if not txt:
                continue
            style_name = (para.style.name or "").lower() if para.style else ""
            if "heading 1" in style_name:
                blocks.append(f"# {txt}")
            elif "heading 2" in style_name:
                blocks.append(f"## {txt}")
            elif "heading" in style_name:
                blocks.append(f"### {txt}")
            else:
                blocks.append(txt)

        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip().replace("\n", " ") for c in row.cells]
                if any(cells):
                    blocks.append(" | ".join(cells))

        combined = clean_extracted_text("\n\n".join(blocks))
        if combined:
            return combined
    except ImportError:
        pass
    except Exception as e:
        logger.log_error(f"python-docx failed on '{filename}', using stdlib fallback: {str(e)}")

    try:
        combined = _extract_docx_stdlib(raw_bytes)
    except Exception as e:
        raise ValueError(f"خطا در خواندن فایل Word «{filename}»: {str(e)}")

    if len(combined) < 10:
        raise ValueError(f"از فایل Word «{filename}» متنی استخراج نشد.")
    return combined


def extract_text_from_file(filename: str, raw_bytes: bytes) -> Tuple[str, str]:
    """
    Dispatches file bytes to the appropriate extractor based on file extension.
    Returns (source_type, cleaned_text).
    """
    if not raw_bytes:
        raise ValueError(f"فایل «{filename}» خالی است.")
    if len(raw_bytes) > MAX_FILE_SIZE_BYTES:
        raise ValueError(f"حجم فایل «{filename}» بیشتر از حد مجاز (۲۵ مگابایت) است.")

    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"فرمت فایل «{filename}» پشتیبانی نمی‌شود. فرمت‌های مجاز: PDF, DOCX, TXT, MD"
        )

    if ext == ".pdf":
        return "pdf", extract_text_from_pdf(raw_bytes, filename)
    if ext == ".docx":
        return "docx", extract_text_from_docx(raw_bytes, filename)
    if ext in (".md", ".markdown"):
        return "md", extract_text_from_txt(raw_bytes)
    return "txt", extract_text_from_txt(raw_bytes)


def _detect_heading(block: str) -> Optional[str]:
    """Detects a likely section heading from the first line of a text block."""
    first_line = block.strip().split("\n", 1)[0].strip()
    if not first_line:
        return None
    if re.match(r"^#{1,4}\s+.+", first_line):
        return re.sub(r"^#{1,4}\s+", "", first_line).strip()[:120]
    if re.match(r"^---\s*صفحه\s+\d+\s*---$", first_line):
        return first_line.strip("- ").strip()
    # Short title-like line without ending punctuation
    if 3 <= len(first_line) <= 90 and not first_line.endswith((".", "؟", "!", "؛", ":", "،")):
        if "\n" in block:
            return first_line[:120]
    return None


def _split_long_block(text: str, max_chars: int = MAX_CHUNK_CHARS, overlap: int = HARD_SPLIT_OVERLAP) -> List[str]:
    """Splits an oversized single paragraph cleanly at sentence or word boundaries."""
    parts: List[str] = []
    start = 0
    length = len(text)
    while start < length:
        end = min(length, start + max_chars)
        if end < length:
            # Prefer splitting on sentence end or newline or space
            cut = max(
                text.rfind("\n", start + max_chars // 2, end),
                text.rfind(". ", start + max_chars // 2, end),
                text.rfind("؟ ", start + max_chars // 2, end),
                text.rfind(" ", start + max_chars // 2, end),
            )
            if cut > start:
                end = cut + 1
        piece = text[start:end].strip()
        if piece:
            parts.append(piece)
        if end >= length:
            break
        start = max(end - overlap, start + 1)
    return parts


def chunk_sources(sources: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Splits one or more cleaned source documents into numbered semantic chunks.
    Each chunk has: {chunk_index, source_name, heading, content, char_count}.
    """
    chunks: List[Dict[str, Any]] = []
    chunk_index = 0

    for src in sources:
        source_name = src.get("filename") or "متن ورودی"
        raw_text = clean_extracted_text(src.get("raw_text") or "")
        if not raw_text:
            continue

        # Split by markdown headings or page markers first while keeping heading attached
        raw_blocks = re.split(r"\n{2,}", raw_text)
        normalized_blocks: List[str] = []
        for blk in raw_blocks:
            blk = blk.strip()
            if not blk:
                continue
            if len(blk) > MAX_CHUNK_CHARS:
                normalized_blocks.extend(_split_long_block(blk))
            else:
                normalized_blocks.append(blk)

        current_parts: List[str] = []
        current_len = 0
        current_heading: Optional[str] = None

        def flush_chunk():
            nonlocal chunk_index, current_parts, current_len, current_heading
            if not current_parts:
                return
            body = "\n\n".join(current_parts).strip()
            if not body:
                current_parts = []
                current_len = 0
                return
            chunks.append({
                "chunk_index": chunk_index,
                "source_name": source_name,
                "heading": current_heading or _detect_heading(body) or f"بخش {chunk_index + 1}",
                "content": body,
                "char_count": len(body),
            })
            chunk_index += 1
            current_parts = []
            current_len = 0
            current_heading = None

        for blk in normalized_blocks:
            is_md_heading = bool(re.match(r"^#{1,3}\s+", blk))
            blk_len = len(blk)

            # Start a fresh chunk at major headings if current chunk already has meaningful content
            if is_md_heading and current_len >= TARGET_CHUNK_CHARS * 0.45:
                flush_chunk()

            if current_len + blk_len + 2 > TARGET_CHUNK_CHARS and current_parts:
                flush_chunk()

            if not current_heading:
                detected = _detect_heading(blk)
                if detected:
                    current_heading = detected

            current_parts.append(blk)
            current_len += blk_len + 2

        flush_chunk()

    return chunks


def ensure_full_chunk_coverage(chapters: List[Dict[str, Any]], total_chunks: int) -> List[Dict[str, Any]]:
    """
    Guarantees every generated session has valid chunk indices in [0, total_chunks-1],
    no session is left unmapped, and every source chunk is covered by at least one session.
    """
    if total_chunks <= 0 or not chapters:
        return chapters

    flat_sessions: List[Dict[str, Any]] = []
    for ch in chapters:
        for sess in ch.get("sessions", []):
            raw_indices = sess.get("source_chunk_indices") or []
            clean_indices = sorted({
                int(idx) for idx in raw_indices
                if isinstance(idx, (int, float, str)) and str(idx).lstrip("-").isdigit()
                and 0 <= int(idx) < total_chunks
            })
            sess["source_chunk_indices"] = clean_indices
            flat_sessions.append(sess)

    if not flat_sessions:
        return chapters

    num_sessions = len(flat_sessions)

    # 1. Assign proportional slice to any session that got empty indices
    for s_idx, sess in enumerate(flat_sessions):
        if not sess["source_chunk_indices"]:
            start_c = int((s_idx * total_chunks) / num_sessions)
            end_c = max(start_c + 1, int(((s_idx + 1) * total_chunks) / num_sessions))
            sess["source_chunk_indices"] = list(range(start_c, min(total_chunks, end_c)))

    # 2. Ensure no source chunk was silently dropped by attaching orphaned chunks to nearest session
    covered = set()
    for sess in flat_sessions:
        covered.update(sess["source_chunk_indices"])

    missing = [c for c in range(total_chunks) if c not in covered]
    for m in missing:
        best_sess = min(
            flat_sessions,
            key=lambda s: min(abs(m - idx) for idx in s["source_chunk_indices"])
        )
        best_sess["source_chunk_indices"] = sorted(set(best_sess["source_chunk_indices"] + [m]))

    return chapters


def build_source_context_for_item(
    db: Session,
    item: models.OutlineItem,
    max_chars: int = 16000,
) -> str:
    """
    Fetches and formats the user-provided source chunks mapped to an OutlineItem.
    Returns an empty string for regular (non-source) courses.
    """
    if not item or not item.course_id:
        return ""

    all_chunks = (
        db.query(models.CourseSourceChunk)
        .filter(models.CourseSourceChunk.course_id == item.course_id)
        .order_by(models.CourseSourceChunk.chunk_index.asc())
        .all()
    )
    if not all_chunks:
        return ""

    chunk_map = {c.chunk_index: c for c in all_chunks}
    selected_indices: List[int] = []

    if item.source_chunk_ids:
        try:
            parsed = json.loads(item.source_chunk_ids)
            if isinstance(parsed, list):
                selected_indices = [int(i) for i in parsed if int(i) in chunk_map]
        except Exception:
            selected_indices = []

    # Graceful fallback if an item was manually added/edited without explicit chunk IDs
    if not selected_indices:
        # Score chunks by simple keyword overlap with session title + description
        query_terms = {
            w.strip()
            for w in re.findall(r"[\w\u0600-\u06FF]{3,}", f"{item.title or ''} {item.description or ''}".lower())
        }
        if query_terms:
            scored = []
            for c in all_chunks:
                hay = f"{c.heading or ''} {c.content or ''}".lower()
                score = sum(1 for t in query_terms if t in hay)
                scored.append((score, c.chunk_index))
            scored.sort(key=lambda x: (-x[0], x[1]))
            top = [idx for sc, idx in scored[:3] if sc > 0]
            if top:
                selected_indices = sorted(top)

        if not selected_indices:
            # Final proportional fallback based on item order
            total_items = max(1, len(item.course.items) if item.course else 1)
            order = max(0, item.order or 0)
            start_idx = min(len(all_chunks) - 1, int((order * len(all_chunks)) / total_items))
            end_idx = min(len(all_chunks), max(start_idx + 1, int(((order + 1) * len(all_chunks)) / total_items)))
            selected_indices = [c.chunk_index for c in all_chunks[start_idx:end_idx]]

    # Format chunks within max_chars budget
    blocks: List[str] = []
    used_chars = 0
    for idx in selected_indices:
        ch = chunk_map.get(idx)
        if not ch:
            continue
        header = f"[منبع: {ch.source_name or 'محتوای کاربر'} | بخش {ch.chunk_index + 1}"
        if ch.heading:
            header += f" — {ch.heading}"
        header += "]"
        block = f"{header}\n{ch.content.strip()}"
        if used_chars + len(block) > max_chars and blocks:
            remaining = max_chars - used_chars
            if remaining > 400:
                blocks.append(block[:remaining] + "\n[... ادامه متن برای حفظ محدودیت توکن کوتاه شد ...]")
            break
        blocks.append(block)
        used_chars += len(block) + 2

    return "\n\n---\n\n".join(blocks)
