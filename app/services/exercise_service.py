import base64
import datetime
import io
import json
import os
import re
import xml.etree.ElementTree as ET
import zipfile
from functools import lru_cache
from html.parser import HTMLParser
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from app import database, models
from app.config import settings as app_settings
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

# Canonical active registry of all 14 KaranSa exercises in `app/data/exercises/`.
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
        "badge": "بازرگانی / بهای تمام‌شده",
        "role_label": "کارشناس بازرگانی خارجی",
        "departments": ["بازرگانی خارجی"],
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
        "badge": "خدمات اداری و لجستیک / اقلام مصرفی",
        "role_label": "کارشناس خدمات اداری و لجستیک",
        "departments": ["خدمات اداری و لجستیک"],
    },
    {
        "id": "14-Group-Trip-Everyone",
        "filename": "KaranSa-14-Group-Trip-Everyone.html",
        "title": "از گروه شلوغ تا یک برنامهٔ قطعی",
        "subtitle": "بیست پیام درهم، سه پیشنهاد قیمت و دوستانی که هر کدام یک چیز می‌خواهند.",
        "badge": "مدیریت / برنامه‌ریزی و هماهنگی",
        "role_label": "مدیر / هماهنگ‌کننده",
        "departments": ["مدیریت"],
    },
]

_EXERCISE_BY_ID: Dict[str, Dict[str, Any]] = {ex["id"]: ex for ex in ENTERPRISE_EXERCISES}
_DEFAULT_GENERAL_EXERCISE_ID = "14-Group-Trip-Everyone"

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
    Users without a department (or not matching any specific department)
    receive the general exercise (`14-Group-Trip-Everyone`).
    """
    raw = (department or "").strip()
    norm = normalize_department_name(raw)
    general_ex = _EXERCISE_BY_ID.get(_DEFAULT_GENERAL_EXERCISE_ID)

    if not norm:
        return {
            "department": "عمومی (بدون دپارتمان)",
            "has_department": False,
            "is_management_fallback": False,
            "exercises": [general_ex] if general_ex else [],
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

    # Standard 1-to-1 department match (including "مدیریت" -> 14-Group-Trip-Everyone)
    matched = [ex for ex in ENTERPRISE_EXERCISES if norm in ex["departments"]]
    if not matched and general_ex:
        return {
            "department": raw,
            "has_department": False,
            "is_management_fallback": False,
            "exercises": [general_ex],
        }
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


def _strip_tags(raw_html: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw_html or "")
    return re.sub(r"\s+", " ", txt).strip()


_VOID_HTML_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}


class _TagBlockFinder(HTMLParser):
    """Finds inner HTML of elements matching a specific id or class without external libs."""

    def __init__(self, target_tag: str, target_id: Optional[str] = None, target_class: Optional[str] = None):
        super().__init__(convert_charrefs=False)
        self.target_tag = target_tag
        self.target_id = target_id
        self.target_class = target_class
        self.depth = 0
        self.capturing = False
        self.capture_buf: List[str] = []
        self.results: List[str] = []

    def handle_starttag(self, tag: str, attrs):
        attr_map = dict(attrs)
        if self.capturing:
            if tag.lower() not in _VOID_HTML_TAGS:
                self.depth += 1
            self.capture_buf.append(self.get_starttag_text() or f"<{tag}>")
            return
        if tag == self.target_tag:
            id_ok = (self.target_id is None) or (attr_map.get("id") == self.target_id)
            cls_list = (attr_map.get("class") or "").split()
            cls_ok = (self.target_class is None) or (self.target_class in cls_list)
            if id_ok and cls_ok:
                self.capturing = True
                self.depth = 1
                self.capture_buf = []

    def handle_startendtag(self, tag: str, attrs):
        if self.capturing:
            self.capture_buf.append(self.get_starttag_text() or f"<{tag}/>")

    def handle_endtag(self, tag: str):
        if not self.capturing:
            return
        self.depth -= 1
        if self.depth == 0:
            self.results.append("".join(self.capture_buf))
            self.capturing = False
            self.capture_buf = []
        else:
            self.capture_buf.append(f"</{tag}>")

    def handle_data(self, data: str):
        if self.capturing:
            self.capture_buf.append(data)

    def handle_entityref(self, name: str):
        if self.capturing:
            self.capture_buf.append(f"&{name};")

    def handle_charref(self, name: str):
        if self.capturing:
            self.capture_buf.append(f"&#{name};")


def _extract_block(html: str, tag: str, *, elem_id: Optional[str] = None, class_name: Optional[str] = None) -> str:
    finder = _TagBlockFinder(tag, target_id=elem_id, target_class=class_name)
    finder.feed(html)
    return finder.results[0] if finder.results else ""


def _extract_all_blocks(html: str, tag: str, *, class_name: Optional[str] = None) -> List[str]:
    finder = _TagBlockFinder(tag, target_class=class_name)
    finder.feed(html)
    return finder.results


@lru_cache(maxsize=32)
def get_exercise_detail(exercise_id: str) -> Optional[Dict[str, Any]]:
    """
    Extracts structured scenario, documents (previews + metadata), and 4 steps
    from the HTML workbook so the React UI renders everything natively in dark theme.
    Excludes full answers, sample guides, self-check quizzes, and manual timer clutter.
    """
    path = get_exercise_html_path(exercise_id)
    if not path:
        return None
    with open(path, "r", encoding="utf-8") as f:
        raw_html = f.read()

    meta = get_exercise_meta(exercise_id) or {}
    parsed_json = _parse_exercise_data(exercise_id)

    # Header extraction
    header_html = _extract_block(raw_html, "header")
    case_html = _extract_block(header_html, "p", class_name="case")
    lead_paragraphs = [
        _strip_tags(p)
        for p in re.findall(r"<p(?![^>]*class=)[^>]*>(.*?)</p>", header_html, flags=re.S)
    ]

    # Step 0 (Scenario & Expected Outcomes)
    s0_html = _extract_block(raw_html, "article", elem_id="s0")
    s0_pos_part = s0_html.split('<div class="context">', 1)[0]
    scenario_paragraphs = [
        p.strip()
        for p in re.findall(r"<p(?![^>]*class=)[^>]*>(.*?)</p>", s0_pos_part, flags=re.S)
        if _strip_tags(p)
    ]

    context_html = _extract_block(s0_html, "div", class_name="context")
    outcomes_heading = _strip_tags(_extract_block(context_html, "b")) or "در پایان این تمرین دستتان این‌ها را دارد"
    expected_outcomes = [_strip_tags(li) for li in re.findall(r"<li>(.*?)</li>", context_html, flags=re.S) if _strip_tags(li)]

    # Nav tab labels from <nav id="menu">
    nav_html = _extract_block(raw_html, "nav", elem_id="menu")
    nav_labels: Dict[int, str] = {}
    for idx_m, inner in re.findall(r'<a href="#s(\d+)"[^>]*>(.*?)</a>', nav_html, flags=re.S):
        main_txt = _strip_tags(re.sub(r"<small>.*?</small>", "", inner, flags=re.S))
        if main_txt:
            nav_labels[int(idx_m)] = main_txt

    # Documents (matched by id="d{i}" paired with D.files[i])
    d_files = parsed_json.get("files") or []
    documents: List[Dict[str, Any]] = []
    # Map which step introduces late documents
    late_doc_step: Dict[int, int] = {}
    for s_idx, st_obj in enumerate(parsed_json.get("steps") or [], 1):
        for doc_i in st_obj.get("docs") or []:
            if doc_i < len(d_files) and d_files[doc_i].get("late"):
                late_doc_step[doc_i] = s_idx

    for idx, fobj in enumerate(d_files):
        doc_html = _extract_block(raw_html, "details", elem_id=f"d{idx}")
        doc_type = _strip_tags(_extract_block(doc_html, "span", class_name="ty")) or "فایل"
        dt_html = _extract_block(doc_html, "span", class_name="dt")
        doc_hint = _strip_tags(_extract_block(dt_html, "small"))
        doc_title = _strip_tags(re.sub(r"<small>.*?</small>", "", dt_html, flags=re.S)) or fobj.get("h") or fobj.get("n")
        pv_html = _extract_block(doc_html, "div", class_name="pv")
        if pv_html:
            # Remove embedded `<div class="solo"><button ...>` inside preview (React renders native download buttons)
            pv_html = re.sub(r'<div class="solo">.*?</div>', "", pv_html, flags=re.S).strip()

        documents.append({
            "index": idx,
            "filename": fobj.get("n", f"file_{idx}"),
            "heading": fobj.get("h", doc_title),
            "doc_type": doc_type,
            "title": doc_title,
            "hint": doc_hint,
            "late": bool(fobj.get("late")),
            "step_index": late_doc_step.get(idx, 0),
            "preview_html": pv_html,
            "plain_text": fobj.get("t", ""),
            "has_download": bool(fobj.get("b")),
        })

    # Steps 1..4
    d_steps = parsed_json.get("steps") or []
    steps_out: List[Dict[str, Any]] = []
    for i in range(1, len(d_steps) + 1):
        st_obj = d_steps[i - 1]
        art_html = _extract_block(raw_html, "article", elem_id=f"s{i}")
        before_prompt = art_html.split('<label class="mark"', 1)[0]

        meta_html = _extract_block(before_prompt, "div", class_name="meta")
        meta_spans = [_strip_tags(sp) for sp in re.findall(r"<span>(.*?)</span>", meta_html, flags=re.S)]
        step_badge = meta_spans[0] if len(meta_spans) >= 1 else nav_labels.get(i, f"گام {i}")
        duration_hint = meta_spans[1] if len(meta_spans) >= 2 else ""

        step_title = _strip_tags(_extract_block(before_prompt, "h2")) or st_obj.get("title") or f"گام {i}"
        task_html = _extract_block(before_prompt, "p", class_name="task")
        task_html = re.sub(r"^\s*<b>[^<]*</b>\s*", "", task_html).strip()
        where_html = _extract_block(before_prompt, "p", class_name="where")
        where_text = _strip_tags(re.sub(r"^\s*<b>[^<]*</b>\s*", "", where_html))

        narrative_paragraphs = [
            p.strip()
            for p in re.findall(r"<p(?![^>]*class=)[^>]*>(.*?)</p>", before_prompt, flags=re.S)
            if _strip_tags(p)
        ]

        steps_out.append({
            "step": i,
            "tab_label": nav_labels.get(i, step_badge),
            "nav_subtitle": st_obj.get("nav", ""),
            "badge": step_badge,
            "duration_hint": duration_hint,
            "title": step_title,
            "narrative_paragraphs": narrative_paragraphs,
            "task_html": task_html,
            "where_text": where_text,
            "doc_indices": st_obj.get("docs") or [],
        })

    return {
        "id": meta.get("id", exercise_id),
        "title": meta.get("title") or parsed_json.get("title") or exercise_id,
        "subtitle": meta.get("subtitle") or (lead_paragraphs[0] if lead_paragraphs else ""),
        "badge": meta.get("badge", ""),
        "role_label": meta.get("role_label", ""),
        "case_note_html": case_html.strip(),
        "scenario_paragraphs": scenario_paragraphs,
        "outcomes_heading": outcomes_heading,
        "expected_outcomes": expected_outcomes,
        "documents": documents,
        "steps": steps_out,
    }


def get_exercise_file_bytes(exercise_id: str, file_idx: int) -> Optional[Tuple[str, bytes]]:
    parsed = _parse_exercise_data(exercise_id)
    files = parsed.get("files") or []
    if file_idx < 0 or file_idx >= len(files):
        return None
    fobj = files[file_idx]
    b64 = fobj.get("b") or ""
    if not b64:
        return None
    return fobj.get("n", f"file_{file_idx}"), base64.b64decode(b64)


def build_exercise_zip_bytes(exercise_id: str, include_late: bool = False) -> Optional[Tuple[str, bytes]]:
    parsed = _parse_exercise_data(exercise_id)
    files = parsed.get("files") or []
    selected = [f for f in files if include_late or not f.get("late")]
    if not selected:
        selected = files
    if not selected:
        return None
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fobj in selected:
            b64 = fobj.get("b") or ""
            if b64:
                zf.writestr(fobj.get("n", "file.bin"), base64.b64decode(b64))
    return f"{exercise_id}-files.zip", buf.getvalue()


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

        grading_model = (
            os.getenv("AVALAI_EXERCISE_GRADING_MODEL")
            or app_settings.avalai_exercise_grading_model
            or "gemini-flash-latest"
        ).strip()

        result = agent_service.grade_department_exercise(
            exercise_title=sub.exercise_title,
            department=format_department_with_description(sub.department, fallback="نامشخص"),
            learner_context=learner_context,
            exercise_rubric=rubric,
            submission_payload=payload,
            api_key=ai_cfg["api_key"],
            model=grading_model,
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


MAX_STEP_CHECKS = 2


def _html_table_friendly_text(raw_html: str) -> str:
    """Converts workbook answer HTML (including tables) into readable row-by-row text."""
    if not raw_html:
        return ""
    txt = re.sub(r"<details[^>]*>\s*<summary>.*?</summary>", "", raw_html, flags=re.S)
    txt = re.sub(r"</t[dh]>", " | ", txt, flags=re.I)
    txt = re.sub(r"</tr>|</p>|</li>|<br\s*/?>|</h[1-6]>", "\n", txt, flags=re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    lines = [re.sub(r"\s+", " ", ln).strip(" |") for ln in txt.splitlines()]
    return "\n".join(ln for ln in lines if ln)


def get_step_execution_and_ground_truth(exercise_id: str, step_number: int) -> Optional[Dict[str, Any]]:
    """
    Extracts case-study documents available up to `step_number` alongside the exact
    official answer + self-check ground truth for that step from the workbook HTML.
    """
    path = get_exercise_html_path(exercise_id)
    if not path:
        return None
    meta = get_exercise_meta(exercise_id) or {}
    parsed = _parse_exercise_data(exercise_id)
    steps = parsed.get("steps") or []
    if step_number < 1 or step_number > len(steps):
        return None

    with open(path, "r", encoding="utf-8") as f:
        raw_html = f.read()

    st_obj = steps[step_number - 1]
    step_doc_indices = set(st_obj.get("docs") or [])

    # Determine when late documents appear
    late_doc_step: Dict[int, int] = {}
    for s_idx, s_item in enumerate(steps, 1):
        for doc_i in s_item.get("docs") or []:
            files = parsed.get("files") or []
            if doc_i < len(files) and files[doc_i].get("late"):
                late_doc_step[doc_i] = s_idx

    # Build neutral file attachments without leaking step roles/objectives
    doc_sections: List[str] = []
    for idx, fobj in enumerate(parsed.get("files") or []):
        is_late = bool(fobj.get("late"))
        introduced_at = late_doc_step.get(idx, 0)
        if is_late and (introduced_at == 0 or introduced_at > step_number):
            continue
        txt = (fobj.get("t") or "").strip()
        if not txt:
            continue
        heading = fobj.get("h") or fobj.get("n") or f"Doc {idx}"
        doc_sections.append(f"=== فایل: {heading} ({fobj.get('n', '')}) ===\n{txt}")

    step_documents_text = "\n\n".join(doc_sections)
    if len(step_documents_text) > 28000:
        step_documents_text = step_documents_text[:28000] + "\n[...]"

    # Extract step task, checks, and official full answer block from <article id="s{step_number}">
    art_html = _extract_block(raw_html, "article", elem_id=f"s{step_number}")
    step_title = _strip_tags(_extract_block(art_html, "h2")) or st_obj.get("title") or f"گام {step_number}"
    task_html = _extract_block(art_html, "p", class_name="task")
    step_task_text = _strip_tags(re.sub(r"^\s*<b>[^<]*</b>\s*", "", task_html))

    # Map check question labels to expected numeric/choice answers
    checks_html = _extract_block(art_html, "section", class_name="checks")
    label_by_id: Dict[str, str] = {}
    for for_id, lbl_inner in re.findall(r'<label for="([^"]+)"[^>]*>(.*?)</label>', checks_html, flags=re.S):
        label_by_id[for_id] = _strip_tags(lbl_inner)

    truth_lines: List[str] = [
        f"Exercise: {meta.get('title') or parsed.get('title') or exercise_id}",
        f"Step {step_number}: {step_title}",
        f"Task: {step_task_text}",
        "",
        "=== Verification Check Ground-Truth Answers ===",
    ]
    for j, ch in enumerate(st_obj.get("checks") or []):
        q_lbl = label_by_id.get(f"c{step_number}_{j}", f"Check {j + 1}")
        truth_lines.append(
            f"- {q_lbl}: {ch.get('a')} {ch.get('u', '')} (tolerance={ch.get('t', 0)}) | Note: {ch.get('h', '')}"
        )

    ans_block = _extract_block(art_html, "details", class_name="answer")
    ans_text = _html_table_friendly_text(ans_block)
    if ans_text:
        truth_lines.append("\n=== Official Workbook Answer For This Step ===")
        truth_lines.append(ans_text)

    # Extract step-specific prompt engineering guide & sample benchmark for evaluator ONLY
    guide_match = re.search(r"<details>\s*<summary>گیر کردید؟.*?</details>", art_html, flags=re.S)
    if guide_match:
        guide_text = _html_table_friendly_text(guide_match.group(0))
        if guide_text:
            truth_lines.append("\n=== Prompt Engineering Criteria & Sample Benchmark (Evaluator Reference ONLY - do NOT copy-paste verbatim) ===")
            truth_lines.append(guide_text[:2500])

    if step_number >= 3:
        s5_html = _extract_block(raw_html, "article", elem_id="s5")
        paper_html = _extract_block(s5_html, "div", class_name="paper")
        paper_text = _html_table_friendly_text(paper_html)
        if paper_text:
            truth_lines.append("\n=== Final Reference Deliverable Excerpt ===")
            truth_lines.append(paper_text[:2500])

    return {
        "exercise_title": meta.get("title") or parsed.get("title") or exercise_id,
        "step_title": step_title,
        "step_task_text": step_task_text,
        "step_documents_text": step_documents_text,
        "step_ground_truth": "\n".join(truth_lines),
    }


def get_step_drafts_map(db: Session, user_id: int, course_id: int, exercise_id: str) -> Dict[str, str]:
    rows = (
        db.query(models.ExerciseStepDraft)
        .filter(
            models.ExerciseStepDraft.user_id == user_id,
            models.ExerciseStepDraft.course_id == course_id,
            models.ExerciseStepDraft.exercise_id == exercise_id,
        )
        .all()
    )
    return {str(r.step_number): (r.prompt_text or "") for r in rows}


def upsert_step_drafts(
    db: Session,
    user_id: int,
    course_id: int,
    exercise_id: str,
    step_prompts: Dict[str, str],
) -> Dict[str, str]:
    """Upserts per-step prompt texts for a user/course/exercise in DB."""
    if not isinstance(step_prompts, dict):
        return get_step_drafts_map(db, user_id, course_id, exercise_id)

    now = datetime.datetime.utcnow()
    existing_rows = (
        db.query(models.ExerciseStepDraft)
        .filter(
            models.ExerciseStepDraft.user_id == user_id,
            models.ExerciseStepDraft.course_id == course_id,
            models.ExerciseStepDraft.exercise_id == exercise_id,
        )
        .all()
    )
    by_step = {r.step_number: r for r in existing_rows}

    for k, v in step_prompts.items():
        try:
            step_num = int(k)
        except (TypeError, ValueError):
            continue
        if step_num < 1 or step_num > 10:
            continue
        text_val = str(v) if v is not None else ""
        row = by_step.get(step_num)
        if row:
            if row.prompt_text != text_val:
                row.prompt_text = text_val
                row.updated_at = now
        else:
            row = models.ExerciseStepDraft(
                user_id=user_id,
                course_id=course_id,
                exercise_id=exercise_id,
                step_number=step_num,
                prompt_text=text_val,
                updated_at=now,
            )
            db.add(row)
            by_step[step_num] = row

    db.commit()
    return {str(s): (r.prompt_text or "") for s, r in by_step.items()}


def serialize_step_check(chk: models.ExerciseStepCheck) -> Dict[str, Any]:
    try:
        ev = json.loads(chk.evaluation_json or "{}")
        if not isinstance(ev, dict):
            ev = {}
    except Exception:
        ev = {}

    return {
        "id": chk.id,
        "step_number": chk.step_number,
        "attempt_number": chk.attempt_number,
        "prompt_text": chk.prompt_text,
        "ai_output": chk.ai_output,
        "match_score": chk.match_score,
        "verdict": chk.verdict,
        "comparison_summary": ev.get("comparison_summary", ""),
        "matched_points": ev.get("matched_points", []) if isinstance(ev.get("matched_points"), list) else [],
        "missing_or_wrong_points": ev.get("missing_or_wrong_points", []) if isinstance(ev.get("missing_or_wrong_points"), list) else [],
        "prompt_improvement_tip": ev.get("prompt_improvement_tip", ""),
        "component_scores": ev.get("component_scores") if isinstance(ev.get("component_scores"), dict) else None,
        "model_used": chk.model_used,
        "created_at": chk.created_at.isoformat() if chk.created_at else None,
    }


def get_step_checks_map(
    db: Session,
    user_id: int,
    course_id: int,
    exercise_id: str,
    steps_count: int = 4,
) -> Dict[str, Any]:
    rows = (
        db.query(models.ExerciseStepCheck)
        .filter(
            models.ExerciseStepCheck.user_id == user_id,
            models.ExerciseStepCheck.course_id == course_id,
            models.ExerciseStepCheck.exercise_id == exercise_id,
        )
        .order_by(models.ExerciseStepCheck.attempt_number.asc(), models.ExerciseStepCheck.id.asc())
        .all()
    )
    grouped: Dict[int, List[Dict[str, Any]]] = {i: [] for i in range(1, steps_count + 1)}
    for r in rows:
        grouped.setdefault(r.step_number, []).append(serialize_step_check(r))

    result: Dict[str, Any] = {}
    for s_num, hist in grouped.items():
        used = len(hist)
        result[str(s_num)] = {
            "used_attempts": used,
            "max_attempts": MAX_STEP_CHECKS,
            "remaining_attempts": max(0, MAX_STEP_CHECKS - used),
            "history": hist,
        }
    return result


def execute_and_record_step_check(
    db: Session,
    user_id: int,
    course_id: int,
    exercise_id: str,
    step_number: int,
    prompt_text: str,
) -> Dict[str, Any]:
    """
    Saves the step prompt draft in DB, verifies the learner still has remaining
    attempts (< 2) for this step, executes the prompt with gemini-flash-latest,
    compares the output against the workbook ground truth, and persists the check.
    """
    clean_prompt = (prompt_text or "").strip()
    if not clean_prompt:
        raise ValueError("لطفاً ابتدا متن پرامپت خود را برای این گام وارد کنید.")

    used = (
        db.query(models.ExerciseStepCheck)
        .filter(
            models.ExerciseStepCheck.user_id == user_id,
            models.ExerciseStepCheck.course_id == course_id,
            models.ExerciseStepCheck.exercise_id == exercise_id,
            models.ExerciseStepCheck.step_number == step_number,
        )
        .count()
    )
    if used >= MAX_STEP_CHECKS:
        raise PermissionError("شما حداکثر ۲ بار مجاز به بررسی و سنجش پرامپت در این گام هستید.")

    # Persist the prompt in DB immediately so it is never lost
    upsert_step_drafts(db, user_id, course_id, exercise_id, {str(step_number): clean_prompt})

    bundle = get_step_execution_and_ground_truth(exercise_id, step_number)
    if not bundle:
        raise ValueError("گام یا تمرین مورد نظر یافت نشد.")

    ai_cfg = resolve_user_ai_config(db, user_id)
    grading_model = (
        os.getenv("AVALAI_EXERCISE_GRADING_MODEL")
        or app_settings.avalai_exercise_grading_model
        or "gemini-flash-latest"
    ).strip()

    res = agent_service.run_and_evaluate_exercise_step(
        exercise_title=bundle["exercise_title"],
        step_number=step_number,
        step_title=bundle["step_title"],
        step_task_text=bundle["step_task_text"],
        step_documents_text=bundle["step_documents_text"],
        step_ground_truth=bundle["step_ground_truth"],
        learner_prompt=clean_prompt,
        api_key=ai_cfg["api_key"],
        model=grading_model,
    )

    chk = models.ExerciseStepCheck(
        user_id=user_id,
        course_id=course_id,
        exercise_id=exercise_id,
        step_number=step_number,
        attempt_number=used + 1,
        prompt_text=clean_prompt,
        ai_output=res["ai_output"],
        match_score=res["match_score"],
        verdict=res["verdict"],
        evaluation_json=json.dumps(res["evaluation"], ensure_ascii=False),
        model_used=res["model_used"],
    )
    db.add(chk)
    db.commit()
    db.refresh(chk)

    all_checks = get_step_checks_map(db, user_id, course_id, exercise_id)
    return {
        "check": serialize_step_check(chk),
        "step_state": all_checks.get(str(step_number), {}),
        "step_checks": all_checks,
    }
