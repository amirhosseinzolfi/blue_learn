import json
from typing import Optional
from urllib.parse import quote
from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import HTMLResponse, Response
from sqlalchemy.orm import Session

from app import database, models
from app.api.endpoints.auth import get_current_user, is_amir_user
from app.schemas import (
    ExerciseStepCheckRequest,
    ExerciseStepDraftSaveRequest,
    ExerciseSubmitRequest,
)
from app.services.exercise_service import (
    ENTERPRISE_EXERCISES,
    MAX_STEP_CHECKS,
    build_exercise_zip_bytes,
    execute_and_record_step_check,
    extract_answer_file_text,
    get_exercise_client_summary,
    get_exercise_detail,
    get_exercise_file_bytes,
    get_exercise_meta,
    get_exercises_for_department,
    get_step_checks_map,
    get_step_drafts_map,
    is_enterprise_ai_course,
    load_exercise_html,
    run_exercise_grading_background_task,
    serialize_submission,
    upsert_step_drafts,
)

router = APIRouter()


def _get_authorized_enterprise_course(db: Session, course_id: int, current_user: models.User) -> models.Course:
    course = (
        db.query(models.Course)
        .filter(
            models.Course.id == course_id,
            models.Course.user_id == current_user.id,
        )
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="دوره مورد نظر یافت نشد.")
    if not is_enterprise_ai_course(course):
        raise HTTPException(status_code=404, detail="صفحه تمرین‌های عملی فقط برای دوره هوش مصنوعی سازمانی فعال است.")
    return course


def _get_user_department(db: Session, user_id: int) -> str:
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    us = db.query(models.UserSettings).filter(models.UserSettings.user_id == user_id).first()
    return ((us.department if us and us.department else None) or (profile.department if profile else None) or "").strip()


def _can_browse_all_departments(user: models.User) -> bool:
    return bool(is_amir_user(user) or (user.role or "user") == "admin")


def _can_access_exercise(
    exercise_id: str,
    user_department: str,
    can_browse_all: bool,
) -> bool:
    if can_browse_all:
        return get_exercise_meta(exercise_id) is not None
    resolved = get_exercises_for_department(user_department)
    return any(ex["id"] == exercise_id for ex in resolved["exercises"])


@router.get("/courses/{course_id}/exercises")
def list_course_exercises(
    course_id: int,
    department_override: Optional[str] = Query(None, description="Admin/amir preview override for department"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Lists department-specific practical exercises for the Enterprise AI course.
    Regular learners strictly receive exercises mapped to their own department.
    """
    course = _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    can_browse_all = _can_browse_all_departments(current_user)

    effective_dept = (
        department_override.strip()
        if (can_browse_all and department_override and department_override.strip())
        else user_dept
    )

    if can_browse_all and effective_dept == "__ALL__":
        resolved = {
            "department": "همه دپارتمان‌ها",
            "has_department": True,
            "is_management_fallback": False,
            "exercises": ENTERPRISE_EXERCISES,
        }
    else:
        resolved = get_exercises_for_department(effective_dept)

    # Fetch user's submissions for this course
    submissions = (
        db.query(models.ExerciseSubmission)
        .filter(
            models.ExerciseSubmission.user_id == current_user.id,
            models.ExerciseSubmission.course_id == course.id,
        )
        .order_by(models.ExerciseSubmission.id.desc())
        .all()
    )
    latest_by_ex = {}
    for s in submissions:
        if s.exercise_id not in latest_by_ex:
            latest_by_ex[s.exercise_id] = serialize_submission(s)

    items = []
    for ex in resolved["exercises"]:
        summary = get_exercise_client_summary(ex["id"])
        summary["latest_submission"] = latest_by_ex.get(ex["id"])
        items.append(summary)

    all_depts = []
    if can_browse_all:
        seen = set()
        for ex in ENTERPRISE_EXERCISES:
            for d in ex["departments"]:
                if d not in seen:
                    seen.add(d)
                    all_depts.append(d)

    return {
        "course_id": course.id,
        "course_title": course.short_title or course.title,
        "user_department": user_dept,
        "active_department": resolved["department"],
        "has_department": resolved["has_department"],
        "is_management_fallback": resolved["is_management_fallback"],
        "can_browse_all": can_browse_all,
        "available_departments": all_depts,
        "exercises": items,
    }


@router.get("/courses/{course_id}/exercises/{exercise_id}/html")
def get_exercise_html(
    course_id: int,
    exercise_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Serves the interactive HTML case-study file to authorized learners."""
    _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    if not _can_access_exercise(exercise_id, user_dept, _can_browse_all_departments(current_user)):
        raise HTTPException(status_code=403, detail="این تمرین مربوط به دپارتمان شما نیست.")

    html = load_exercise_html(exercise_id)
    if not html:
        raise HTTPException(status_code=404, detail="فایل تمرین یافت نشد.")

    return HTMLResponse(content=html, media_type="text/html; charset=utf-8")


@router.get("/courses/{course_id}/exercises/{exercise_id}/detail")
def get_exercise_detail_endpoint(
    course_id: int,
    exercise_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Returns extracted, dark-theme-ready exercise content (scenario, docs, 4 steps)."""
    _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    if not _can_access_exercise(exercise_id, user_dept, _can_browse_all_departments(current_user)):
        raise HTTPException(status_code=403, detail="این تمرین مربوط به دپارتمان شما نیست.")

    detail = get_exercise_detail(exercise_id)
    if not detail:
        raise HTTPException(status_code=404, detail="تمرین یافت نشد.")

    saved_prompts = get_step_drafts_map(db, current_user.id, course_id, exercise_id)
    step_checks = get_step_checks_map(
        db,
        current_user.id,
        course_id,
        exercise_id,
        steps_count=len(detail.get("steps") or []) or 4,
    )
    return {
        **detail,
        "saved_step_prompts": saved_prompts,
        "step_checks": step_checks,
        "max_step_checks": MAX_STEP_CHECKS,
    }


@router.put("/courses/{course_id}/exercises/{exercise_id}/drafts")
def save_exercise_step_drafts(
    course_id: int,
    exercise_id: str,
    payload: ExerciseStepDraftSaveRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Persists the learner's per-step prompts in the database at every stage."""
    _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    if not _can_access_exercise(exercise_id, user_dept, _can_browse_all_departments(current_user)):
        raise HTTPException(status_code=403, detail="این تمرین مربوط به دپارتمان شما نیست.")
    if not get_exercise_meta(exercise_id):
        raise HTTPException(status_code=404, detail="تمرین یافت نشد.")

    saved = upsert_step_drafts(db, current_user.id, course_id, exercise_id, payload.step_prompts)
    return {"saved_step_prompts": saved}


@router.post("/courses/{course_id}/exercises/{exercise_id}/steps/{step_number}/check")
def check_exercise_step_prompt(
    course_id: int,
    exercise_id: str,
    step_number: int,
    payload: ExerciseStepCheckRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Executes the learner's prompt for `step_number` using gemini-flash-latest on the
    case-study documents, compares the resulting AI answer against the official step
    ground truth from the workbook, and enforces a strict limit of 2 checks per step.
    """
    _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    if not _can_access_exercise(exercise_id, user_dept, _can_browse_all_departments(current_user)):
        raise HTTPException(status_code=403, detail="این تمرین مربوط به دپارتمان شما نیست.")

    if step_number < 1 or step_number > 10 or not get_exercise_meta(exercise_id):
        raise HTTPException(status_code=404, detail="گام یا تمرین مورد نظر یافت نشد.")

    try:
        res = execute_and_record_step_check(
            db=db,
            user_id=current_user.id,
            course_id=course_id,
            exercise_id=exercise_id,
            step_number=step_number,
            prompt_text=payload.prompt_text,
        )
        return res
    except PermissionError as pe:
        raise HTTPException(status_code=400, detail=str(pe))
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"خطا در بررسی و سنجش پرامپت: {str(exc)}")


@router.get("/courses/{course_id}/exercises/{exercise_id}/files/{file_idx}")
def download_exercise_document(
    course_id: int,
    exercise_id: str,
    file_idx: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Downloads a single case-study attachment (.xlsx, .pdf, .txt, .jpg) for the exercise."""
    _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    if not _can_access_exercise(exercise_id, user_dept, _can_browse_all_departments(current_user)):
        raise HTTPException(status_code=403, detail="این تمرین مربوط به دپارتمان شما نیست.")

    res = get_exercise_file_bytes(exercise_id, file_idx)
    if not res:
        raise HTTPException(status_code=404, detail="فایل مورد نظر یافت نشد.")
    filename, raw_bytes = res
    return Response(
        content=raw_bytes,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )


@router.get("/courses/{course_id}/exercises/{exercise_id}/files.zip")
def download_exercise_documents_zip(
    course_id: int,
    exercise_id: str,
    include_late: bool = Query(False),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Downloads the exercise attachments bundled as a ZIP archive."""
    _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    if not _can_access_exercise(exercise_id, user_dept, _can_browse_all_departments(current_user)):
        raise HTTPException(status_code=403, detail="این تمرین مربوط به دپارتمان شما نیست.")

    res = build_exercise_zip_bytes(exercise_id, include_late=include_late)
    if not res:
        raise HTTPException(status_code=404, detail="فایلی برای دانلود یافت نشد.")
    zip_name, zip_bytes = res
    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(zip_name)}"},
    )


@router.post("/courses/{course_id}/exercises/{exercise_id}/submit")
def submit_course_exercise(
    course_id: int,
    exercise_id: str,
    payload: ExerciseSubmitRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Stores the learner's exercise answers and schedules non-blocking AI grading
    with weakness keyword extraction.
    """
    course = _get_authorized_enterprise_course(db, course_id, current_user)
    user_dept = _get_user_department(db, current_user.id)
    can_browse_all = _can_browse_all_departments(current_user)
    if not _can_access_exercise(exercise_id, user_dept, can_browse_all):
        raise HTTPException(status_code=403, detail="شما مجاز به ارسال پاسخ برای تمرین دپارتمان دیگر نیستید.")

    meta = get_exercise_meta(exercise_id)
    if not meta:
        raise HTTPException(status_code=404, detail="تمرین یافت نشد.")

    step_prompts = {str(k): (v or "").strip() for k, v in (payload.step_prompts or {}).items() if (v or "").strip()}
    own_prompt = (payload.own_prompt or "").strip()
    ai_notes = (payload.ai_outputs_or_notes or "").strip()
    imported_report = (payload.imported_report_text or "").strip()

    if not (step_prompts or own_prompt or ai_notes or imported_report):
        raise HTTPException(
            status_code=400,
            detail="لطفاً پیش از ارسال، حداقل پرامپت‌های تمرین یا گزارش/پاسخ‌های خود را وارد کنید.",
        )

    answers_blob = {
        "step_prompts": step_prompts,
        "own_prompt": own_prompt,
        "ai_outputs_or_notes": ai_notes,
        "imported_report_text": imported_report,
        "self_check_summary": payload.self_check_summary or {},
        "manual_minutes": payload.manual_minutes,
        "spent_seconds": int(payload.spent_seconds or 0),
    }

    if step_prompts:
        upsert_step_drafts(db, current_user.id, course.id, exercise_id, step_prompts)

    dept_label = user_dept or "عمومی"
    sub = models.ExerciseSubmission(
        user_id=current_user.id,
        course_id=course.id,
        exercise_id=exercise_id,
        exercise_title=meta["title"],
        department=dept_label,
        answers_json=json.dumps(answers_blob, ensure_ascii=False),
        status="pending",
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)

    background_tasks.add_task(run_exercise_grading_background_task, sub.id)

    return {
        "submission": serialize_submission(sub),
        "message": "پاسخ‌های شما با موفقیت ثبت شد. تمرین شما توسط هوش مصنوعی نمره‌دهی خواهد شد و نمره نهایی همراه با نقاط ضعف به‌صورت کلیدواژه در پروفایل شما نمایش داده می‌شود.",
    }


@router.post("/courses/{course_id}/exercises/submissions/{submission_id}/regrade")
def regrade_exercise_submission(
    course_id: int,
    submission_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Retries AI grading for a pending or failed exercise submission."""
    course = _get_authorized_enterprise_course(db, course_id, current_user)
    sub = (
        db.query(models.ExerciseSubmission)
        .filter(
            models.ExerciseSubmission.id == submission_id,
            models.ExerciseSubmission.user_id == current_user.id,
            models.ExerciseSubmission.course_id == course.id,
        )
        .first()
    )
    if not sub:
        raise HTTPException(status_code=404, detail="ارسال مورد نظر یافت نشد.")

    sub.status = "pending"
    sub.error_message = None
    db.commit()
    background_tasks.add_task(run_exercise_grading_background_task, sub.id)
    return {"submission": serialize_submission(sub), "message": "ارزیابی مجدد توسط هوش مصنوعی در صف بررسی قرار گرفت."}


@router.post("/courses/{course_id}/exercises/parse-answer-file")
def parse_exercise_answer_file(
    course_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Extracts text from an uploaded learner answer file (.pdf, .docx, .xlsx, .csv, .txt, .md)."""
    _get_authorized_enterprise_course(db, course_id, current_user)
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="هیچ فایلی انتخاب نشده است.")
    raw_bytes = file.file.read()
    try:
        extracted = extract_answer_file_text(file.filename, raw_bytes)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    return {"filename": file.filename, "extracted_text": extracted}
