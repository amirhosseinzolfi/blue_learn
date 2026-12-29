import datetime
import io
import json
import os
import re
import xml.etree.ElementTree as ET
import zipfile
from functools import lru_cache
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app import database, models
from app.logger import logger
from app.services import agent_service
from app.services.settings_service import (
    build_learner_personalization_context,
    format_department_with_description,
    resolve_user_ai_config,
)
from app.services.source_ingestion_service import (
    MAX_FILE_SIZE_BYTES,
    clean_extracted_text,
    extract_text_from_file,
)

EXERCISES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "exercises"))

# Canonical registry of all 13 KaranSa department exercises in `app/data/exercises/`.
ENTERPRISE_EXERCISES: List[Dict[str, Any]] = [
    {
        "id": "01-IT-Budget",
        "filename": "KaranSa-01-IT-Budget.html",
        "title": "بودجهٔ زمستان را تا ظهر ببندید",
        "subtitle": "استخراج قیمت از ۵ مدرک با ۳ واحد پول، تبدیل به اکسل و تحلیل علت تغییر بودجه فناوری اطلاعات",
        "badge": "فناوری اطلاعات / بازنگری بودجه",
        "role_label": "کارشناس فناوری اطلاعات",
        "departments": ["فناوری اطلاعات"],
    },
    {
        "id": "02-HR-Recruitment",
        "filename": "KaranSa-02-HR-Recruitment.html",
        "title": "ده رزومه، یک صندلی خالی",
        "subtitle": "غربالگری منصفانه ۱۰ رزومه، طراحی سؤال مصاحبه اختصاصی و تنظیم پیشنهاد شغلی",
        "badge": "منابع انسانی / جذب",
        "role_label": "کارشناس جذب",
        "departments": ["منابع انسانی"],
    },
    {
        "id": "03-Performance-Evaluation",
        "filename": "KaranSa-03-Performance-Evaluation.html",
        "title": "نمره‌ای که بشود از آن دفاع کرد",
        "subtitle": "تطبیق شاخص‌های عملکردی با شواهد، محاسبه امتیاز و پاداش و نگارش بازخورد ساختاریافته",
        "badge": "سیستم و روش / ارزیابی عملکرد",
        "role_label": "کارشناس سیستم و روش",
        "departments": ["سیستم و روش"],
    },
    {
        "id": "04-Petty-Cash",
        "filename": "KaranSa-04-Petty-Cash.html",
        "title": "یک مشت رسید، یک فرم تمیز",
        "subtitle": "استخراج اطلاعات از تصاویر رسیدهای تنخواه، کنترل مغایرت‌ها و صدور سند پیشنهادی",
        "badge": "مالی / تنخواه",
        "role_label": "کارشناس مالی",
        "departments": ["مالی و حسابداری"],
    },
    {
        "id": "05-Cash-Flow",
        "filename": "KaranSa-05-Cash-Flow.html",
        "title": "کدام هفته پول کم می‌آوریم؟",
        "subtitle": "پیش‌بینی جریان نقدی ۸ هفته‌ای، تحلیل سناریوهای وصول و پیشنهاد جابه‌جایی پرداخت‌ها",
        "badge": "مالی / جریان نقدی",
        "role_label": "کارشناس خزانه",
        "departments": ["مالی و حسابداری"],
    },
    {
        "id": "06-Foreign-Payment",
        "filename": "KaranSa-06-Foreign-Payment.html",
        "title": "قبل از اینکه حواله بزنید",
        "subtitle": "کنترل قلم‌به‌قلم پیش‌فاکتور خارجی با درخواست خرید، بررسی ایمیل تغییر حساب و پرونده تأیید",
        "badge": "بازرگانی / پرداخت خرید خارجی",
        "role_label": "کارشناس بازرگانی خارجی",
        "departments": ["بازرگانی خارجی"],
    },
    {
        "id": "07-Landed-Cost",
        "filename": "KaranSa-07-Landed-Cost.html",
        "title": "این فرز واقعاً چند تمام شد؟",
        "subtitle": "تسهیم هزینه‌های حمل، ترخیص و کارمزد ارزی و محاسبه بهای تمام‌شده هر واحد کالا",
        "badge": "بازرگانی و مالی / بهای تمام‌شده",
        "role_label": "کارشناس بازرگانی / مالی",
        "departments": ["بازرگانی خارجی", "مالی و حسابداری"],
    },
    {
        "id": "08-Technical-Equivalence",
        "filename": "KaranSa-08-Technical-Equivalence.html",
        "title": "مشتری نوردکپ دارد، ما ورنر و هارمن",
        "subtitle": "کدگشایی اینسرت‌ها، یافتن معادل دقیق از کاتالوگ‌ها و بررسی پارامترهای ماشین‌کاری",
        "badge": "فنی / معادل‌سازی",
        "role_label": "کارشناس فنی",
        "departments": ["فنی و تحقیق و توسعه"],
    },
    {
        "id": "09-Warehouse-Report",
        "filename": "KaranSa-09-Warehouse-Report.html",
        "title": "از ۷۶ ردیف خام تا داشبورد مدیر",
        "subtitle": "پاک‌سازی خروجی خام سپیدار، محاسبه زمان آماده‌سازی کاری و کشف گلوگاه تأخیر شعب",
        "badge": "انبار / گزارش عملکرد انبار",
        "role_label": "کارشناس انبار",
        "departments": ["انبار و لجستیک"],
    },
    {
        "id": "10-Collections",
        "filename": "KaranSa-10-Collections.html",
        "title": "امروز به چه کسی زنگ بزنیم؟",
        "subtitle": "پالایش بدهی‌های واقعی، اولویت‌بندی تماس با مشتریان و تطبیق پیامک‌های واریز با فاکتورها",
        "badge": "مرکز تماس / وصول مطالبات",
        "role_label": "کارشناس وصول / CRM",
        "departments": ["CRM"],
    },
    {
        "id": "11-Sales-Proforma",
        "filename": "KaranSa-11-Sales-Proforma.html",
        "title": "پیام واتس‌اپ را به پیش‌فاکتور برسانید",
        "subtitle": "تطبیق اقلام خودمانی مشتری با کد کالا، کنترل موجودی و تخفیف و صدور پیش‌فاکتور",
        "badge": "فروش / صدور پیش‌فاکتور",
        "role_label": "کارشناس فروش",
        "departments": ["فروش"],
    },
    {
        "id": "12-Label-Design",
        "filename": "KaranSa-12-Label-Design.html",
        "title": "لیبلی که دوباره چاپ نشود",
        "subtitle": "کنترل خطاهای املایی، گروه ISO و رقم کنترل بارکد پیش از طراحی و چاپ نهایی لیبل",
        "badge": "گرافیک / طراحی لیبل",
        "role_label": "طراح گرافیک",
        "departments": ["طراحی و گرافیک و محتوا"],
    },
    {
        "id": "13-Office-Supplies",
        "filename": "KaranSa-13-Office-Supplies.html",
        "title": "قبل از اینکه چای تمام شود",
        "subtitle": "محاسبه نقطه سفارش اقلام مصرفی، اولویت‌بندی خرید در سقف بودجه و کشف اقلام راکد",
        "badge": "اداری / پایش موجودی اقلام مصرفی",
        "role_label": "کارشناس اداری / منابع انسانی",
        "departments": ["منابع انسانی"],
    },
]

_EXERCISE_BY_ID: Dict[str, Dict[str, Any]] = {ex["id"]: ex for ex in ENTERPRISE_EXERCISES}

# Fallback analytical exercises shown for Management (until a dedicated management exercise is added)
_MANAGEMENT_FALLBACK_IDS = ["05-Cash-Flow", "03-Performance-Evaluation", "09-Warehouse-Report"]

_DEPARTMENT_ALIASES: Dict[str, str] = {
    "فنی و R&D": "فنی و تحقیق و توسعه",
    "منابع انسانی (HR)": "منابع انسانی",
    "فناوری اطلاعات (IT)": "فناوری اطلاعات",
}


def _normalize_persian(text: Optional[str]) -> str:
    if not text:
        return ""
    cleaned = text.replace("\u200c", " ").replace("ي", "ی").replace("ك", "ک")
    return re.sub(r"\s+", " ", cleaned).strip().lower()


def is_enterprise_ai_course(course_or_title: Any) -> bool:
    """
    Returns True ONLY for the corporate AI course ('هوش مصنوعی و پرامپت‌نویسی سازمانی'
    / 'هوش مصنوعی سازمانی' or its enrolled/assigned copies).
    """
    if course_or_title is None:
        return False
    if isinstance(course_or_title, str):
        candidates = [course_or_title]
    else:
        candidates = [
            getattr(course_or_title, "title", "") or "",
            getattr(course_or_title, "short_title", "") or "",
        ]
    compact_targets = (
        "هوشمصنوعیوپرامپتنویسیسازمانی",
        "پرامپتنویسیسازمانی",
        "هوشمصنوعیسازمانی",
    )
    for c in candidates:
        if not c:
            continue
        compact = _normalize_persian(c).replace(" ", "")
        if any(t in compact for t in compact_targets):
            return True
    return False


def normalize_department_name(department: Optional[str]) -> str:
    raw = (department or "").strip()
    return _DEPARTMENT_ALIASES.get(raw, raw)


def get_exercises_for_department(department: Optional[str]) -> Dict[str, Any]:
    """
    Resolves which exercise(s) belong to the given Karansa department.
    """
    raw = (department or "").strip()
    norm = normalize_department_name(raw)

    if not norm:
        return {
            "department": "",
            "has_department": False,
            "is_management_fallback": False,
            "exercises": [],
        }

    # Legacy combined "فروش و CRM"
    if norm == "فروش و CRM":
        matched = [_EXERCISE_BY_ID["11-Sales-Proforma"], _EXERCISE_BY_ID["10-Collections"]]
        return {
            "department": raw,
            "has_department": True,
            "is_management_fallback": False,
            "exercises": matched,
        }

    if norm == "مدیریت":
        matched = [_EXERCISE_BY_ID[eid] for eid in _MANAGEMENT_FALLBACK_IDS if eid in _EXERCISE_BY_ID]
        return {
            "department": raw,
            "has_department": True,
            "is_management_fallback": True,
            "exercises": matched,
        }

    matched = [ex for ex in ENTERPRISE_EXERCISES if norm in ex["departments"]]
    return {
        "department": raw,
        "has_department": True,
        "is_management_fallback": False,
        "exercises": matched,
    }


def get_exercise_meta(exercise_id: str) -> Optional[Dict[str, Any]]:
    return _EXERCISE_BY_ID.get(exercise_id)


def get_exercise_html_path(exercise_id: str) -> Optional[str]:
    meta = get_exercise_meta(exercise_id)
    if not meta:
        return None
    path = os.path.join(EXERCISES_DIR, meta["filename"])
    return path if os.path.isfile(path) else None


@lru_cache(maxsize=32)
def _parse_exercise_data(exercise_id: str) -> Dict[str, Any]:
    """Parses the embedded `<script id="D">` JSON payload from an exercise HTML file."""
    path = get_exercise_html_path(exercise_id)
    if not path:
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            html = f.read()
        marker = 'id="D"'
        idx = html.find(marker)
        if idx == -1:
            return {}
        gt = html.find(">", idx)
        end = html.find("</script>", gt)
        if gt == -1 or end == -1:
            return {}
        return json.loads(html[gt + 1 : end])
    except Exception as exc:
        logger.log_error(f"Failed parsing exercise JSON for {exercise_id}: {exc}")
        return {}


_SIMPLIFY_EXERCISE_CSS = """
<style id="karansa-simplify">
section.time, #g5, #s5, details.prev, [data-undo], footer, .actions a[href="#s5"] { display: none !important; }
header { padding: 18px 20px !important; }
main { padding-bottom: 24px !important; }
.karansa-submit-hint {
  margin-top: 18px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
  font-size: 13px;
  font-weight: 700;
}
</style>
"""


def _simplify_exercise_html(raw_html: str) -> str:
    """
    Removes self-check boxes, sample guide prompts, full answers, and noisy
    timer/final-letter clutter before serving the workbook to learners.
    Ground-truth checks in `<script id="D">` are also cleared in the client copy
    while preserving `D.steps` and `D.files` for prompt copying & ZIP download.
    """
    html = raw_html
    # 1. Remove full answer boxes, self-check sections, and "گیر کردید؟ راهنما و پرامپت نمونه" blocks
    html = re.sub(r'<details class="answer">.*?</details>', "", html, flags=re.S)
    html = re.sub(r'<section class="checks">.*?</section>', "", html, flags=re.S)
    html = re.sub(r"<details><summary>گیر کردید؟.*?</details>", "", html, flags=re.S)

    # 2. Add a clean hint at the end of step 4 directing learner to the submission panel
    html = html.replace(
        '<a class="next" href="#s5">نتیجه</a>',
        '<span class="karansa-submit-hint">پایان گام‌ها — اکنون پاسخ خود را در کادر «ارسال جواب» کنار صفحه ثبت یا بارگذاری کنید.</span>',
    )

    # 3. Strip ground-truth check answers inside `<script id="D">` copy sent to client
    marker = 'id="D"'
    idx = html.find(marker)
    if idx != -1:
        gt = html.find(">", idx)
        end = html.find("</script>", gt)
        if gt != -1 and end != -1:
            try:
                data_obj = json.loads(html[gt + 1 : end])
                for st in data_obj.get("steps") or []:
                    st["checks"] = []
                cleaned_json = json.dumps(data_obj, ensure_ascii=False)
                html = html[: gt + 1] + cleaned_json + html[end:]
            except Exception:
                pass

    # 4. Inject simplification stylesheet
    if "</head>" in html:
        html = html.replace("</head>", _SIMPLIFY_EXERCISE_CSS + "\n</head>", 1)
    else:
        html = _SIMPLIFY_EXERCISE_CSS + html
    return html


def load_exercise_html(exercise_id: str) -> Optional[str]:
    path = get_exercise_html_path(exercise_id)
    if not path:
        return None
    with open(path, "r", encoding="utf-8") as f:
        return _simplify_exercise_html(f.read())


def _extract_xlsx_text(raw_bytes: bytes, filename: str) -> str:
    """Lightweight stdlib XLSX text extractor (no external openpyxl dependency)."""
    try:
        with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
            shared: List[str] = []
            if "xl/sharedStrings.xml" in zf.namelist():
                root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
                for si in root.iter():
                    if si.tag.endswith("}si") or si.tag == "si":
                        txt = "".join(t.text or "" for t in si.iter() if t.tag.endswith("}t") or t.tag == "t")
                        shared.append(txt.strip())

            sheets = sorted(n for n in zf.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", n))
            lines: List[str] = []
            for sh in sheets[:6]:
                lines.append(f"--- {os.path.basename(sh)} ---")
                sroot = ET.fromstring(zf.read(sh))
                for row in sroot.iter():
                    if row.tag.endswith("}row") or row.tag == "row":
                        vals: List[str] = []
                        for c in row:
                            ctype = c.attrib.get("t", "")
                            v_el = next((ch for ch in c if ch.tag.endswith("}v") or ch.tag == "v"), None)
                            if v_el is None or v_el.text is None:
                                is_el = next((ch for ch in c if ch.tag.endswith("}is") or ch.tag == "is"), None)
                                if is_el is not None:
                                    vals.append("".join(t.text or "" for t in is_el.iter() if t.tag.endswith("}t") or t.tag == "t"))
                                continue
                            raw_v = v_el.text
                            if ctype == "s":
                                try:
                                    vals.append(shared[int(raw_v)])
                                except Exception:
                                    vals.append(raw_v)
                            else:
                                vals.append(raw_v)
                        if any(v.strip() for v in vals):
                            lines.append(" | ".join(vals))
            return clean_extracted_text("\n".join(lines))[:40000]
    except Exception as exc:
        raise ValueError(f"خطا در خواندن فایل اکسل «{filename}»: {exc}")


def extract_answer_file_text(filename: str, raw_bytes: bytes) -> str:
    """Extracts text from uploaded learner answer files (.txt, .md, .pdf, .docx, .csv, .json, .xlsx)."""
    if not raw_bytes:
        raise ValueError(f"فایل «{filename}» خالی است.")
    if len(raw_bytes) > MAX_FILE_SIZE_BYTES:
        raise ValueError(f"حجم فایل «{filename}» بیشتر از حد مجاز (۲۵ مگابایت) است.")

    ext = os.path.splitext(filename or "")[1].lower()
    if ext in {".txt", ".md", ".markdown", ".pdf", ".docx"}:
        _, text = extract_text_from_file(filename, raw_bytes)
        return text[:40000]
    if ext in {".csv", ".json"}:
        for enc in ("utf-8-sig", "utf-8", "cp1256", "latin-1"):
            try:
                return clean_extracted_text(raw_bytes.decode(enc))[:40000]
            except Exception:
                continue
        raise ValueError(f"امکان رمزگشایی فایل «{filename}» وجود ندارد.")
    if ext == ".xlsx":
        txt = _extract_xlsx_text(raw_bytes, filename)
        if not txt:
            raise ValueError(f"از فایل اکسل «{filename}» داده‌ای استخراج نشد.")
        return txt
    raise ValueError("فرمت فایل پشتیبانی نمی‌شود. فرمت‌های مجاز: PDF, DOCX, XLSX, CSV, TXT, MD")


def get_exercise_client_summary(exercise_id: str) -> Dict[str, Any]:
    """Returns safe metadata (without ground-truth answers) for UI rendering."""
    meta = get_exercise_meta(exercise_id) or {}
    parsed = _parse_exercise_data(exercise_id)
    steps = [
        {
            "step": idx + 1,
            "nav": st.get("nav", f"گام {idx + 1}"),
            "title": st.get("title", f"گام {idx + 1}"),
            "checks_count": len(st.get("checks") or []),
        }
        for idx, st in enumerate(parsed.get("steps") or [])
    ]
    return {
        "id": meta.get("id", exercise_id),
        "title": meta.get("title") or parsed.get("title") or exercise_id,
        "subtitle": meta.get("subtitle", ""),
        "badge": meta.get("badge", ""),
        "role_label": meta.get("role_label", ""),
        "departments": meta.get("departments", []),
        "steps": steps,
        "steps_count": len(steps),
        "files_count": len(parsed.get("files") or []),
    }


def build_exercise_rubric_for_ai(exercise_id: str) -> str:
    """
    Constructs a concise, factual rubric including scenario documents & expected
    self-check targets so the AI grader evaluates accurately (server-side only).
    """
    meta = get_exercise_meta(exercise_id) or {}
    parsed = _parse_exercise_data(exercise_id)
    lines = [
        f"Title: {meta.get('title') or parsed.get('title') or exercise_id}",
        f"Role & Badge: {meta.get('badge', '')} | {meta.get('role_label', '')}",
        f"Overview: {meta.get('subtitle', '')}",
        "",
        "Steps & Reference Verification Checks:",
    ]
    for idx, st in enumerate(parsed.get("steps") or [], 1):
        lines.append(f"- Step {idx} ({st.get('nav', '')}): {st.get('title', '')}")
        for ch in st.get("checks") or []:
            lines.append(
                f"  * Check expected={ch.get('a')} {ch.get('u', '')} (tol={ch.get('t', 0)}) | Hint/Pitfall: {ch.get('h', '')}"
            )

    lines.append("\nCase Study Documents Excerpts:")
    for fobj in (parsed.get("files") or [])[:7]:
        heading = fobj.get("h") or fobj.get("n") or "Doc"
        text_snippet = re.sub(r"\s+", " ", (fobj.get("t") or "")).strip()[:450]
        if text_snippet:
            lines.append(f"- {heading} ({fobj.get('n', '')}): {text_snippet}")

    return "\n".join(lines)


def serialize_submission(sub: models.ExerciseSubmission) -> Dict[str, Any]:
    def _safe_list(raw: Optional[str]) -> List[str]:
        try:
            parsed = json.loads(raw) if raw else []
            return [str(x) for x in parsed if str(x).strip()] if isinstance(parsed, list) else []
        except Exception:
            return []

    return {
        "id": sub.id,
        "course_id": sub.course_id,
        "exercise_id": sub.exercise_id,
        "exercise_title": sub.exercise_title,
        "department": sub.department or "",
        "status": sub.status,
        "score_percent": round(float(sub.score_percent), 1) if sub.score_percent is not None else None,
        "weakness_keywords": _safe_list(sub.weakness_keywords_json),
        "strength_keywords": _safe_list(sub.strength_keywords_json),
        "feedback_summary": sub.feedback_summary or "",
        "error_message": sub.error_message or "",
        "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
        "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
    }


def get_user_exercise_stats(db: Session, user_id: int) -> Dict[str, Any]:
    """Builds the profile/admin summary of a user's graded & pending enterprise exercises."""
    subs = (
        db.query(models.ExerciseSubmission)
        .filter(models.ExerciseSubmission.user_id == user_id)
        .order_by(models.ExerciseSubmission.id.desc())
        .all()
    )
    # Keep latest submission per exercise_id as primary summary, plus full list
    latest_by_ex: Dict[str, models.ExerciseSubmission] = {}
    for s in subs:
        if s.exercise_id not in latest_by_ex:
            latest_by_ex[s.exercise_id] = s

    latest_list = [serialize_submission(s) for s in latest_by_ex.values()]
    graded_scores = [s["score_percent"] for s in latest_list if s["status"] == "graded" and s["score_percent"] is not None]
    avg_score = round(sum(graded_scores) / len(graded_scores), 1) if graded_scores else None

    return {
        "total_submissions": len(subs),
        "unique_exercises_submitted": len(latest_list),
        "graded_count": len(graded_scores),
        "pending_count": sum(1 for s in latest_list if s["status"] == "pending"),
        "average_score": avg_score,
        "submissions": latest_list,
    }


def run_exercise_grading_background_task(submission_id: int):
    """
    Background worker that grades an ExerciseSubmission via AI and records
    both score + Persian weakness keywords in DB and LearningEventLog.
    """
    db = database.SessionLocal()
    try:
        sub = (
            db.query(models.ExerciseSubmission)
            .filter(models.ExerciseSubmission.id == submission_id)
            .first()
        )
        if not sub:
            return

        ai_cfg = resolve_user_ai_config(db, sub.user_id)
        learner_context = build_learner_personalization_context(
            db, sub.user_id, course_id=sub.course_id
        )
        rubric = build_exercise_rubric_for_ai(sub.exercise_id)
        try:
            payload = json.loads(sub.answers_json or "{}")
        except Exception:
            payload = {}

        result = agent_service.grade_department_exercise(
            exercise_title=sub.exercise_title,
            department=format_department_with_description(sub.department, fallback="نامشخص"),
            learner_context=learner_context,
            exercise_rubric=rubric,
            submission_payload=payload,
            api_key=ai_cfg["api_key"],
            model=ai_cfg["knowledge_model"],
        )

        sub.score_percent = float(result["score_percent"])
        sub.weakness_keywords_json = json.dumps(result["weakness_keywords"], ensure_ascii=False)
        sub.strength_keywords_json = json.dumps(result["strength_keywords"], ensure_ascii=False)
        sub.feedback_summary = result["summary_feedback"]
        sub.status = "graded"
        sub.error_message = None
        sub.graded_at = datetime.datetime.utcnow()

        course = db.query(models.Course).filter(models.Course.id == sub.course_id).first()
        course_title = course.title if course else "دوره هوش مصنوعی سازمانی"
        event_text = (
            f"تمرین عملی دپارتمان ({sub.department or 'نامشخص'}): «{sub.exercise_title}»\n"
            f"نمره هوش مصنوعی: {result['score_percent']}%\n"
            f"کلیدواژه‌های نقاط ضعف: {', '.join(result['weakness_keywords']) or 'ندارد'}\n"
            f"نقاط قوت: {', '.join(result['strength_keywords']) or 'ندارد'}"
        )
        db.add(
            models.LearningEventLog(
                user_id=sub.user_id,
                event_type="exercise_graded",
                course_title=course_title,
                session_title=sub.exercise_title,
                raw_interaction_text=event_text,
                study_duration_seconds=int(payload.get("spent_seconds") or 0),
                is_profiled=False,
            )
        )
        db.commit()
    except Exception as exc:
        logger.log_error(f"Exercise grading failed for submission {submission_id}: {exc}")
        try:
            sub = (
                db.query(models.ExerciseSubmission)
                .filter(models.ExerciseSubmission.id == submission_id)
                .first()
            )
            if sub:
                sub.status = "failed"
                sub.error_message = str(exc)[:500]
                db.commit()
        except Exception:
            pass
    finally:
        db.close()
