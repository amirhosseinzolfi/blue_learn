from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app import models, database
from app.api.endpoints.auth import get_current_user
from app.services.ranking_service import (
    build_leaderboard,
    compute_user_score_summary,
    WEIGHT_SESSION_COMPLETED,
    WEIGHT_COURSE_COMPLETED,
    WEIGHT_COACH_MESSAGE,
    MAX_COACH_XP,
    WEIGHT_ACTIVE_DAY,
    WEIGHT_STREAK_DAY,
    WEIGHT_MASTERED_CONCEPT,
)

router = APIRouter()

SCORING_RULES = [
    {"key": "sessions_xp", "label": "تکمیل هر جلسه", "value": f"+{WEIGHT_SESSION_COMPLETED} XP", "hint": "پایان دادن به هر درس و قبولی در آزمون"},
    {"key": "courses_xp", "label": "اتمام کامل دوره", "value": f"+{WEIGHT_COURSE_COMPLETED} XP", "hint": "تکمیل ۱۰۰٪ جلسات یک دوره"},
    {"key": "exams_xp", "label": "عملکرد در آزمون‌ها", "value": "تا ۱۶۰ XP / آزمون", "hint": "بر اساس بهترین نمره هر آزمون + پاداش نمره ۹۰٪ به بالا"},
    {"key": "coach_xp", "label": "تعامل با مربی بلو", "value": f"+{WEIGHT_COACH_MESSAGE} XP", "hint": f"پرسش و یادگیری فعال با مربی (سقف {MAX_COACH_XP} XP)"},
    {"key": "study_xp", "label": "زمان مطالعه متمرکز", "value": "+۱.۵ XP / دقیقه", "hint": "ثبت زمان مطالعه واقعی در جلسات"},
    {"key": "streak_xp", "label": "تداوم و استریک روزانه", "value": f"+{WEIGHT_ACTIVE_DAY} روز / +{WEIGHT_STREAK_DAY} استریک", "hint": "حضور مستمر و مطالعه روزهای متوالی"},
    {"key": "mastery_xp", "label": "تسلط مفاهیم و بینش‌ها", "value": f"+{WEIGHT_MASTERED_CONCEPT} XP / مفهوم", "hint": "ارتقای نقشه دانش و ثبت بینش‌های یادگیری"},
]


@router.get("/ranking")
def get_ranking(
    scope: str = Query("auto", description="auto | organization | global"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Returns gamified score, rank, level, badges, and leaderboard.
    - If user belongs to an admin (company/school), defaults to comparing against
      that admin's cohort.
    - If user is independent (no admin_id), shows the global learner ranking.
    """
    has_org = current_user.admin_id is not None
    org_name = None

    if has_org and scope != "global":
        effective_scope = "organization"
        admin_obj = db.query(models.User).filter(models.User.id == current_user.admin_id).first()
        org_name = (admin_obj.organization_name or admin_obj.username) if admin_obj else "سازمان شما"
        cohort_users = db.query(models.User).filter(
            models.User.admin_id == current_user.admin_id
        ).all()
    elif (current_user.role or "user") == "admin" and scope != "global":
        managed = db.query(models.User).filter(models.User.admin_id == current_user.id).all()
        if managed:
            effective_scope = "organization"
            org_name = current_user.organization_name or current_user.username
            cohort_users = managed
        else:
            effective_scope = "global"
            cohort_users = db.query(models.User).filter(models.User.role != "admin").all()
    else:
        effective_scope = "global"
        if has_org:
            admin_obj = db.query(models.User).filter(models.User.id == current_user.admin_id).first()
            org_name = (admin_obj.organization_name or admin_obj.username) if admin_obj else None
        cohort_users = db.query(models.User).filter(models.User.role != "admin").all()

    leaderboard = build_leaderboard(db, cohort_users)

    my_entry = None
    for entry in leaderboard:
        entry["is_me"] = entry["user_id"] == current_user.id
        if entry["is_me"]:
            my_entry = entry

    if my_entry is None:
        my_entry = compute_user_score_summary(db, current_user)
        my_entry["rank"] = None
        my_entry["is_me"] = True

    return {
        "scope": effective_scope,
        "has_organization": has_org,
        "organization_name": org_name,
        "total_participants": len(leaderboard),
        "me": my_entry,
        "leaderboard": leaderboard,
        "scoring_rules": SCORING_RULES,
    }
