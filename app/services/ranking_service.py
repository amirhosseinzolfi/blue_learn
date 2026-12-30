import math
from datetime import date, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models

# Scoring weights (transparent & balanced for gamification)
WEIGHT_SESSION_COMPLETED = 50
WEIGHT_COURSE_COMPLETED = 200
WEIGHT_QUIZ_SCORE_MULT = 1.2        # Up to 120 XP per unique session quiz
WEIGHT_QUIZ_EXCELLENCE_BONUS = 40   # Extra bonus for >= 90% on a quiz
WEIGHT_COACH_MESSAGE = 8
MAX_COACH_XP = 500                  # Cap to reward curiosity while preventing chat spam
WEIGHT_STUDY_MINUTE = 1.5
MAX_STUDY_XP = 3000
WEIGHT_ACTIVE_DAY = 25
WEIGHT_STREAK_DAY = 30
WEIGHT_MASTERED_CONCEPT = 20
WEIGHT_LEARNING_CONCEPT = 10
WEIGHT_INSIGHT = 15
MAX_INSIGHT_XP = 150


def _compute_streaks(active_dates: List[str]) -> tuple:
    """Returns (current_streak, longest_streak) from a list of ISO date strings (YYYY-MM-DD)."""
    if not active_dates:
        return 0, 0
    parsed = sorted({date.fromisoformat(d[:10]) for d in active_dates if d and len(d) >= 10})
    if not parsed:
        return 0, 0

    longest = 1
    run = 1
    for i in range(1, len(parsed)):
        if (parsed[i] - parsed[i - 1]).days == 1:
            run += 1
            if run > longest:
                longest = run
        else:
            run = 1

    today = date.today()
    last_day = parsed[-1]
    if (today - last_day).days > 1:
        current = 0
    else:
        current = 1
        for i in range(len(parsed) - 2, -1, -1):
            if (parsed[i + 1] - parsed[i]).days == 1:
                current += 1
            else:
                break

    return current, longest


def _resolve_tier(level: int) -> dict:
    if level >= 11:
        return {"id": "diamond", "label": "اسطوره بلو", "color": "cyan"}
    if level >= 8:
        return {"id": "platinum", "label": "استاد", "color": "purple"}
    if level >= 5:
        return {"id": "gold", "label": "متخصص", "color": "amber"}
    if level >= 3:
        return {"id": "silver", "label": "کاوشگر", "color": "sky"}
    return {"id": "bronze", "label": "نوظهور", "color": "emerald"}


def _compute_badges(
    completed_sessions: int,
    completed_courses: int,
    avg_quiz_score: Optional[float],
    unique_quizzes: int,
    current_streak: int,
    coach_messages: int,
    mastered_concepts: int,
) -> List[dict]:
    badges = []
    if completed_sessions >= 1:
        badges.append({"id": "first_step", "title": "آغازگر", "desc": "تکمیل اولین جلسه آموزشی"})
    if completed_courses >= 1:
        badges.append({"id": "course_finisher", "title": "فاتح دوره", "desc": "تکمیل کامل حداقل یک دوره"})
    if unique_quizzes >= 2 and avg_quiz_score is not None and avg_quiz_score >= 85.0:
        badges.append({"id": "quiz_ace", "title": "آزمون‌باز ممتاز", "desc": "میانگین نمره آزمون بالای ۸۵٪"})
    if current_streak >= 3:
        badges.append({"id": "streak_flame", "title": "شعله پایدار", "desc": "حداقل ۳ روز مطالعه متوالی"})
    if coach_messages >= 10:
        badges.append({"id": "coach_ally", "title": "همراه بلو", "desc": "بیش از ۱۰ گفتگو با مربی هوشمند"})
    if mastered_concepts >= 5:
        badges.append({"id": "concept_master", "title": "استاد مفاهیم", "desc": "تسلط بالا بر حداقل ۵ مفهوم"})
    return badges


def compute_user_score_summary(db: Session, user: models.User) -> dict:
    """
    Computes a comprehensive, gamified learning score, XP breakdown, level,
    tier, badges, and weekly growth metrics for a single user.
    """
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user.id).first()
    full_name = (profile.name if profile and profile.name else None) or user.username
    department = profile.department if profile else None
    education_level = profile.education_level if profile else None
    avatar_url = (profile.avatar_url if profile else None) or ""

    # 1. Courses & sessions
    courses = db.query(models.Course).filter(models.Course.user_id == user.id).all()
    total_courses = len(courses)
    completed_courses = 0
    total_sessions = 0
    completed_sessions = 0
    item_study_seconds = 0
    latest_completed_at = None

    for c in courses:
        items = c.items or []
        total_sessions += len(items)
        c_done = sum(1 for it in items if it.is_completed)
        completed_sessions += c_done
        if items and c_done == len(items):
            completed_courses += 1
        for it in items:
            item_study_seconds += int(it.study_time or 0)
            if it.completed_at and (not latest_completed_at or it.completed_at > latest_completed_at):
                latest_completed_at = it.completed_at

    # 2. Quizzes (best score per unique session to prevent farming)
    quiz_attempts = db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == user.id).all()
    best_by_item: Dict[int, float] = {}
    for qa in quiz_attempts:
        prev = best_by_item.get(qa.item_id)
        if prev is None or qa.score_percent > prev:
            best_by_item[qa.item_id] = float(qa.score_percent or 0.0)

    unique_quizzes = len(best_by_item)
    passed_quizzes = sum(1 for s in best_by_item.values() if s >= 70.0)
    avg_quiz_score = (
        round(sum(best_by_item.values()) / unique_quizzes, 1) if unique_quizzes > 0 else None
    )
    exams_xp = int(
        sum(
            s * WEIGHT_QUIZ_SCORE_MULT + (WEIGHT_QUIZ_EXCELLENCE_BONUS if s >= 90.0 else 0)
            for s in best_by_item.values()
        )
    )

    # 3. Smart Coach chats (user turns across user's courses)
    course_ids = [c.id for c in courses]
    coach_messages = 0
    if course_ids:
        coach_messages = (
            db.query(func.count(models.CourseChatMessage.id))
            .filter(
                models.CourseChatMessage.course_id.in_(course_ids),
                models.CourseChatMessage.role == "user",
            )
            .scalar()
            or 0
        )

    # 4. Daily activity, study time, streaks & weekly growth
    daily_rows = db.query(models.DailyActivity).filter(models.DailyActivity.user_id == user.id).all()
    daily_study_seconds = sum(int(d.study_time or 0) for d in daily_rows)
    total_study_seconds = max(daily_study_seconds, item_study_seconds)
    study_minutes = total_study_seconds // 60

    active_dates = [d.date for d in daily_rows if (d.study_time or 0) > 0 and d.date]
    active_days = len(set(active_dates))
    current_streak, longest_streak = _compute_streaks(active_dates)

    today = date.today()
    d7_start = (today - timedelta(days=6)).isoformat()
    d14_start = (today - timedelta(days=13)).isoformat()
    weekly_seconds = sum(int(d.study_time or 0) for d in daily_rows if d.date and d.date >= d7_start)
    prev_weekly_seconds = sum(
        int(d.study_time or 0) for d in daily_rows if d.date and d14_start <= d.date < d7_start
    )
    weekly_minutes = weekly_seconds // 60
    prev_weekly_minutes = prev_weekly_seconds // 60
    if prev_weekly_minutes > 0:
        growth_pct = round(((weekly_minutes - prev_weekly_minutes) / prev_weekly_minutes) * 100, 1)
    elif weekly_minutes > 0:
        growth_pct = 100.0
    else:
        growth_pct = 0.0

    last_active_date = max(active_dates) if active_dates else (latest_completed_at[:10] if latest_completed_at else None)

    # 5. Concept mastery & insights
    mastered_concepts = 0
    learning_concepts = 0
    if profile:
        nodes = db.query(models.KnowledgeNode).filter(models.KnowledgeNode.user_id == profile.id).all()
        for n in nodes:
            score = float(n.mastery_score or 0.0)
            if score >= 0.7:
                mastered_concepts += 1
            elif score >= 0.3:
                learning_concepts += 1

    insights_count = (
        db.query(func.count(models.KnowledgeInsight.id))
        .filter(models.KnowledgeInsight.user_id == user.id)
        .scalar()
        or 0
    )

    # 6. XP Breakdown & Total Score
    sessions_xp = completed_sessions * WEIGHT_SESSION_COMPLETED
    courses_xp = completed_courses * WEIGHT_COURSE_COMPLETED
    coach_xp = min(coach_messages * WEIGHT_COACH_MESSAGE, MAX_COACH_XP)
    study_xp = min(int(study_minutes * WEIGHT_STUDY_MINUTE), MAX_STUDY_XP)
    streak_xp = active_days * WEIGHT_ACTIVE_DAY + current_streak * WEIGHT_STREAK_DAY
    mastery_xp = (
        mastered_concepts * WEIGHT_MASTERED_CONCEPT
        + learning_concepts * WEIGHT_LEARNING_CONCEPT
        + min(insights_count * WEIGHT_INSIGHT, MAX_INSIGHT_XP)
    )

    total_xp = sessions_xp + courses_xp + exams_xp + coach_xp + study_xp + streak_xp + mastery_xp

    # Level & progress bar
    level = int(math.floor(math.sqrt(total_xp / 100.0))) + 1
    floor_xp = ((level - 1) ** 2) * 100
    next_level_xp = (level ** 2) * 100
    level_progress_pct = round(((total_xp - floor_xp) / max(1, next_level_xp - floor_xp)) * 100, 1)
    tier = _resolve_tier(level)
    badges = _compute_badges(
        completed_sessions,
        completed_courses,
        avg_quiz_score,
        unique_quizzes,
        current_streak,
        coach_messages,
        mastered_concepts,
    )

    return {
        "user_id": user.id,
        "username": user.username,
        "full_name": full_name,
        "avatar_url": avatar_url,
        "department": department,
        "education_level": education_level,
        "role": user.role or "user",
        "total_xp": total_xp,
        "level": level,
        "next_level_xp": next_level_xp,
        "xp_to_next_level": max(0, next_level_xp - total_xp),
        "level_progress_pct": level_progress_pct,
        "tier": tier,
        "badges": badges,
        "metrics": {
            "total_courses": total_courses,
            "completed_courses": completed_courses,
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "unique_quizzes": unique_quizzes,
            "passed_quizzes": passed_quizzes,
            "avg_quiz_score": avg_quiz_score,
            "coach_messages": coach_messages,
            "study_minutes": study_minutes,
            "active_days": active_days,
            "current_streak": current_streak,
            "longest_streak": longest_streak,
            "mastered_concepts": mastered_concepts,
            "insights_count": insights_count,
            "weekly_minutes": weekly_minutes,
            "prev_weekly_minutes": prev_weekly_minutes,
            "growth_pct": growth_pct,
            "last_active_date": last_active_date,
        },
        "breakdown": {
            "sessions_xp": sessions_xp,
            "courses_xp": courses_xp,
            "exams_xp": exams_xp,
            "coach_xp": coach_xp,
            "study_xp": study_xp,
            "streak_xp": streak_xp,
            "mastery_xp": mastery_xp,
        },
    }


def build_leaderboard(db: Session, users: List[models.User]) -> List[dict]:
    """Computes and sorts leaderboard entries for the provided list of users."""
    entries = [compute_user_score_summary(db, u) for u in users]
    entries.sort(
        key=lambda e: (
            e["total_xp"],
            e["metrics"]["avg_quiz_score"] or 0.0,
            e["metrics"]["completed_sessions"],
            e["metrics"]["study_minutes"],
        ),
        reverse=True,
    )
    for idx, entry in enumerate(entries, start=1):
        entry["rank"] = idx
    return entries
