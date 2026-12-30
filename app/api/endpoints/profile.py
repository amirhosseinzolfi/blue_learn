import json
import os
import uuid
import sqlalchemy
from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile
from sqlalchemy.orm import Session

from app import models, database
from app.logger import logger
from app.services import agent_service, profile_service
from app.services.exercise_service import get_user_exercise_stats
from app.services.settings_service import resolve_user_ai_config, format_department_with_description
from app.api.endpoints.auth import get_current_user

router = APIRouter()

@router.get("/stats")
def get_stats(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Retrieves global user analytics:
    - Overall course completion numbers and durations.
    - Last 20 completed sessions.
    - 365-day learning heatmap activity dataset.
    - Static user bio details and dynamic cognitive velocity/retention coefficients.
    - Full conceptual mastery node records.
    """
    total_courses = db.query(models.Course).filter(models.Course.user_id == current_user.id).count()
    completed_items = db.query(models.OutlineItem).join(models.Course).filter(
        models.Course.user_id == current_user.id,
        models.OutlineItem.is_completed == True
    ).all()

    total_sessions = db.query(models.OutlineItem).join(models.Course).filter(
        models.Course.user_id == current_user.id
    ).count()
    total_completed_sessions = len(completed_items)

    total_study_time = db.query(sqlalchemy.func.sum(models.OutlineItem.study_time)).join(models.Course).filter(
        models.Course.user_id == current_user.id
    ).scalar() or 0

    # Calculate completed courses
    all_courses = db.query(models.Course).filter(models.Course.user_id == current_user.id).all()
    completed_courses_count = 0
    for course in all_courses:
        if course.items and all(item.is_completed for item in course.items):
            completed_courses_count += 1

    # Recent completed sessions
    recent_completed = []
    sorted_completed = sorted(completed_items, key=lambda x: (x.completed_at or '', x.id))
    for item in sorted_completed[-20:]:  # Last 20
        recent_completed.append({
            "id": item.id,
            "title": item.title,
            "course_id": item.course_id,
            "course_title": item.course.title if item.course else "Unknown",
            "study_time": item.study_time,
            "completed_at": item.completed_at
        })

    # Activity Heatmap Data (Last 365 days)
    start_date = (date.today() - timedelta(days=364)).isoformat()
    daily_activities = db.query(models.DailyActivity).filter(
        models.DailyActivity.user_id == current_user.id,
        models.DailyActivity.date >= start_date
    ).all()
    activity_map = {d.date: d.study_time for d in daily_activities}
    
    # Group completed items by date
    completed_items_by_date = {}
    for item in completed_items:
        if hasattr(item, 'completed_at') and item.completed_at:
            date_str = item.completed_at.split('T')[0]
            if date_str not in completed_items_by_date:
                completed_items_by_date[date_str] = []
            completed_items_by_date[date_str].append(item.title)
    
    activity_data = []
    for i in range(364, -1, -1):
        d = (date.today() - timedelta(days=i)).isoformat()
        study_time = activity_map.get(d, 0)
        sessions = completed_items_by_date.get(d, [])
        
        activity_data.append({
            "date": d,
            "minutes": study_time // 60,
            "completed_sessions": sessions
        })

    # Fetch Cognitive Profile Data
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    cognitive_profile = None
    user_info = None
    knowledge_nodes = []
    
    if user_profile:
        user_info = {
            "name": user_profile.name,
            "age": user_profile.age,
            "education_level": user_profile.education_level,
            "department": user_profile.department,
            "background_experience": user_profile.background_experience,
            "primary_goals": user_profile.primary_goals,
            "interests": user_profile.interests,
            "additional_info": user_profile.additional_info,
            "avatar_url": user_profile.avatar_url or "",
        }
        if user_profile.cognitive_profile:
            cp = user_profile.cognitive_profile
            cognitive_profile = {
                "global_learning_velocity": cp.global_learning_velocity,
                "cognitive_data": json.loads(cp.cognitive_data_json) if cp.cognitive_data_json else {},
                "interests": json.loads(cp.interests_json) if cp.interests_json else [],
                "learning_style_summary": cp.learning_style_summary or "",
                "personality_summary": cp.personality_summary or "",
                "strength_areas": json.loads(cp.strength_areas_json) if cp.strength_areas_json else [],
                "recommended_topics": json.loads(cp.recommended_topics_json) if cp.recommended_topics_json else [],
            }
        
        # Fetch knowledge nodes grid sorted descending by mastery score
        nodes = db.query(models.KnowledgeNode).filter(models.KnowledgeNode.user_id == user_profile.id).order_by(models.KnowledgeNode.mastery_score.desc()).all()
        for n in nodes:
            prereqs = []
            difficulty_level = "مقدماتی"
            key_terms = []
            if n.dependencies_json:
                try:
                    dep_data = json.loads(n.dependencies_json)
                    if isinstance(dep_data, dict):
                        prereqs = dep_data.get("prerequisites", [])
                        difficulty_level = dep_data.get("difficulty_level", "مقدماتی")
                        key_terms = dep_data.get("key_terms", [])
                except Exception:
                    pass
            knowledge_nodes.append({
                "concept": n.concept,
                "category": n.category,
                "mastery_score": n.mastery_score,
                "prerequisites": prereqs,
                "difficulty_level": difficulty_level,
                "key_terms": key_terms
            })

    # Aggregate quiz performance stats for user's profile
    quiz_attempts = (
        db.query(models.QuizAttempt)
        .filter(models.QuizAttempt.user_id == current_user.id)
        .order_by(models.QuizAttempt.id.desc())
        .all()
    )
    course_title_map = {c.id: c.title for c in all_courses}
    item_title_map = {}
    for c in all_courses:
        for it in c.items:
            item_title_map[it.id] = it.title

    total_quiz_attempts = len(quiz_attempts)
    avg_quiz_score = (
        round(sum(a.score_percent for a in quiz_attempts) / total_quiz_attempts, 1)
        if total_quiz_attempts > 0
        else None
    )
    best_quiz_score = max((a.score_percent for a in quiz_attempts), default=None)
    passed_quiz_count = sum(1 for a in quiz_attempts if a.score_percent >= 70.0)
    unique_sessions_tested = len({a.item_id for a in quiz_attempts})

    recent_quizzes = []
    for a in quiz_attempts[:20]:
        try:
            strong = json.loads(a.strong_concepts_json) if a.strong_concepts_json else []
        except Exception:
            strong = []
        try:
            weak = json.loads(a.weak_concepts_json) if a.weak_concepts_json else []
        except Exception:
            weak = []
        recent_quizzes.append({
            "id": a.id,
            "course_id": a.course_id,
            "course_title": course_title_map.get(a.course_id, "دوره"),
            "item_id": a.item_id,
            "session_title": item_title_map.get(a.item_id, "جلسه"),
            "score_percent": a.score_percent,
            "correct_count": a.correct_count,
            "total_questions": a.total_questions,
            "passed": a.score_percent >= 70.0,
            "strong_concepts": strong,
            "weak_concepts": weak,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })

    quiz_stats = {
        "total_attempts": total_quiz_attempts,
        "unique_sessions_tested": unique_sessions_tested,
        "average_score": avg_quiz_score,
        "best_score": best_quiz_score,
        "passed_count": passed_quiz_count,
        "recent_attempts": recent_quizzes,
    }

    return {
        "total_courses": total_courses,
        "completed_courses": completed_courses_count,
        "total_sessions": total_sessions,
        "total_completed_sessions": total_completed_sessions,
        "total_study_time": total_study_time,
        "recent_completed": recent_completed,
        "activity_data": activity_data,
        "cognitive_profile": cognitive_profile,
        "user_info": user_info,
        "knowledge_nodes": knowledge_nodes,
        "quiz_stats": quiz_stats,
        "exercise_stats": get_user_exercise_stats(db, current_user.id),
    }

@router.post("/profile/avatar")
async def upload_profile_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Uploads and saves a user's profile image (avatar) and updates UserProfile.avatar_url."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="لطفاً یک فایل تصویری معتبر انتخاب کنید.")

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
        ext = ".jpg"

    avatars_dir = os.path.join("static", "uploads", "avatars")
    os.makedirs(avatars_dir, exist_ok=True)
    filename = f"user_{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    file_path = os.path.join(avatars_dir, filename)

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="حجم تصویر نباید بیشتر از ۵ مگابایت باشد.")

    with open(file_path, "wb") as f:
        f.write(content)

    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = models.UserProfile(user_id=current_user.id, name=current_user.username)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    # Remove old avatar file if it exists
    old_url = profile.avatar_url or ""
    if old_url.startswith("/assets/uploads/avatars/"):
        old_name = os.path.basename(old_url)
        old_path = os.path.join(avatars_dir, old_name)
        if os.path.exists(old_path):
            try:
                os.remove(old_path)
            except Exception:
                pass

    avatar_url = f"/assets/uploads/avatars/{filename}"
    profile.avatar_url = avatar_url
    db.commit()
    return {"avatar_url": avatar_url}


@router.delete("/profile/avatar")
def delete_profile_avatar(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Removes the current user's profile image."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not profile:
        return {"avatar_url": ""}

    old_url = profile.avatar_url or ""
    if old_url.startswith("/assets/uploads/avatars/"):
        old_path = os.path.join("static", "uploads", "avatars", os.path.basename(old_url))
        if os.path.exists(old_path):
            try:
                os.remove(old_path)
            except Exception:
                pass

    profile.avatar_url = None
    db.commit()
    return {"avatar_url": ""}


@router.post("/profile/rebuild")
def rebuild_profile(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Triggers the full, historical double-loop cognitive rebuild service."""
    try:
        result = profile_service.rebuild_user_cognitive_profile(db, current_user.id)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate-insight")
def generate_insight(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Analyzes completed lessons and inserts a fresh reflection insight (Farsi) into database."""
    completed_items = db.query(models.OutlineItem).join(models.Course).filter(
        models.Course.user_id == current_user.id,
        models.OutlineItem.is_completed == True
    ).all()

    completed_sessions_data = [
        {"course_title": item.course.title if item.course else "Unknown", "item_title": item.title}
        for item in completed_items
    ]

    ai_cfg = resolve_user_ai_config(db, current_user.id)
    user_api_key = ai_cfg["api_key"]
    user_content_model = ai_cfg["content_model"]

    insight_content = agent_service.generate_knowledge_insight(completed_sessions_data, api_key=user_api_key, content_model=user_content_model)

    new_insight = models.KnowledgeInsight(
        user_id=current_user.id,
        content=insight_content,
        created_at=datetime.now().isoformat()
    )
    db.add(new_insight)
    db.commit()
    db.refresh(new_insight)
    return new_insight

@router.get("/insights")
def get_insights(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Retrieves all past reflective insights logged in descending order."""
    insights = db.query(models.KnowledgeInsight).filter(
        models.KnowledgeInsight.user_id == current_user.id
    ).order_by(models.KnowledgeInsight.id.desc()).all()
    return insights


# ─── Token-Efficient Smart Learning Path Recommendations ───────────────────

_DEPT_FALLBACK_PATHS = {
    "فنی و تحقیق و توسعه": [
        {"title": "شناسایی، کدینگ و طبقه‌بندی فنی ابزارها", "reason": "هم‌راستا با دپارتمان فنی و R&D", "level": "intermediate"},
        {"title": "تحلیل مشخصات فنی و انتخاب ابزار مناسب", "reason": "بهینه‌سازی راهکارهای تخصصی", "level": "intermediate"},
        {"title": "اصول مستندسازی فنی و پشتیبانی مهندسی", "reason": "ارتقای کیفیت راهکارها", "level": "beginner"},
        {"title": "تحلیل و پاک‌سازی داده‌های فنی محصولات", "reason": "هم‌راستا با دپارتمان شما", "level": "beginner"},
    ],
    "بازرگانی خارجی": [
        {"title": "تحلیل و مقایسه حرفه‌ای پرفورما", "reason": "مهارت کلیدی بازرگانی", "level": "intermediate"},
        {"title": "ارزیابی تامین‌کنندگان و مذاکره بین‌المللی", "reason": "ارتقای اثربخشی خرید خارجی", "level": "intermediate"},
        {"title": "مدیریت زنجیره تامین و اینکوترمز", "reason": "هم‌راستا با دپارتمان شما", "level": "beginner"},
        {"title": "پیگیری سفارش‌های وارداتی و داشبوردسازی در اکسل", "reason": "تصمیم‌گیری داده‌محور", "level": "intermediate"},
    ],
    "فروش": [
        {"title": "مدیریت قیف و فرصت‌های فروش", "reason": "بهبود نرخ تبدیل فروش", "level": "intermediate"},
        {"title": "تحلیل نیاز مشتری و فروش مشاوره‌ای", "reason": "مهارت محوری تیم فروش", "level": "intermediate"},
        {"title": "تکنیک‌های پیگیری حرفه‌ای مشتریان", "reason": "هم‌راستا با دپارتمان فروش", "level": "beginner"},
        {"title": "گزارش‌گیری و تحلیل عملکرد فروش با هوش مصنوعی", "reason": "افزایش بهره‌وری روزانه", "level": "beginner"},
    ],
    "CRM": [
        {"title": "مدیریت حرفه‌ای تماس‌های ورودی و خروجی", "reason": "مهارت محوری CRM", "level": "beginner"},
        {"title": "ثبت دقیق رویدادها و پیگیری درخواست‌های مشتری", "reason": "افزایش سرعت پاسخ‌گویی", "level": "intermediate"},
        {"title": "ارزیابی کیفیت پاسخ‌گویی و رضایت مشتریان", "reason": "هم‌راستا با دپارتمان CRM", "level": "intermediate"},
        {"title": "خودکارسازی گزارش‌های ارتباط با مشتری", "reason": "افزایش بهره‌وری تیم", "level": "beginner"},
    ],
    "مالی و حسابداری": [
        {"title": "بررسی اسناد مالی و تطبیق حساب‌ها", "reason": "افزایش دقت کنترل مالی", "level": "intermediate"},
        {"title": "مدیریت دریافتنی‌ها، پرداختنی‌ها و نقدینگی", "reason": "مهارت راهبردی مالی", "level": "intermediate"},
        {"title": "اتوماسیون گزارش‌های مالی در اکسل", "reason": "صرفه‌جویی در زمان مغایرت‌گیری", "level": "intermediate"},
        {"title": "کاربرد هوش مصنوعی در حسابداری مدرن", "reason": "افزایش دقت و سرعت", "level": "beginner"},
    ],
    "منابع انسانی": [
        {"title": "مصاحبه رفتاری و جذب هوشمند نیرو", "reason": "مهارت کلیدی منابع انسانی", "level": "intermediate"},
        {"title": "طراحی نظام آموزش و ارزیابی عملکرد کارکنان", "reason": "هم‌راستا با دپارتمان شما", "level": "intermediate"},
        {"title": "تحلیل داده‌های منابع انسانی (HR Analytics)", "reason": "تصمیم‌گیری داده‌محور", "level": "intermediate"},
        {"title": "استفاده از AI در غربال رزومه و فرآیندهای اداری", "reason": "افزایش بهره‌وری تیم", "level": "beginner"},
    ],
    "سیستم و روش": [
        {"title": "مدل‌سازی و تحلیل فرآیندهای سازمانی (BPMN)", "reason": "مهارت کلیدی سیستم و روش", "level": "intermediate"},
        {"title": "تدوین مستندات، روش‌های اجرایی و دستورالعمل‌ها", "reason": "هم‌راستا با دپارتمان شما", "level": "beginner"},
        {"title": "طراحی و پایش شاخص‌های کلیدی عملکرد (KPI)", "reason": "بهبود مستمر فرآیندها", "level": "intermediate"},
        {"title": "شناسایی فرصت‌های بهبود و اتوماسیون با هوش مصنوعی", "reason": "چابک‌سازی سازمان", "level": "intermediate"},
    ],
    "انبار و لجستیک": [
        {"title": "اصول کنترل موجودی و انبارداری مدرن", "reason": "بهینه‌سازی موجودی انبار", "level": "beginner"},
        {"title": "مدیریت ورود و خروج کالا و آماده‌سازی سفارشات", "reason": "کاهش خطای ارسال", "level": "intermediate"},
        {"title": "برنامه‌ریزی لجستیک و هماهنگی ارسال و تحویل", "reason": "هم‌راستا با دپارتمان شما", "level": "intermediate"},
        {"title": "داشبورد کنترل موجودی و تحلیل انبار در اکسل", "reason": "تصمیم‌گیری سریع‌تر", "level": "beginner"},
    ],
    "خدمات اداری و لجستیک": [
        {"title": "مدیریت هوشمند اقلام مصرفی و نقطه سفارش", "reason": "جلوگیری از کسری و انباشت راکد", "level": "beginner"},
        {"title": "اولویت‌بندی خرید و بودجه‌بندی امور اداری", "reason": "هم‌راستا با خدمات اداری و لجستیک", "level": "intermediate"},
        {"title": "مستندسازی و اتوماسیون فرآیندهای پشتیبانی", "reason": "ارتقای سرعت خدمات داخلی", "level": "beginner"},
        {"title": "گزارش‌گیری و کنترل هزینه‌های پشتیبانی در اکسل", "reason": "تصمیم‌گیری داده‌محور", "level": "intermediate"},
    ],
    "طراحی و گرافیک و محتوا": [
        {"title": "طراحی سیستم بصری و کاتالوگ مدرن محصولات", "reason": "هم‌راستا با دپارتمان شما", "level": "intermediate"},
        {"title": "استراتژی محتوا و تولید محتوای تبلیغاتی اثربخش", "reason": "ارتقای اثربخشی برند", "level": "intermediate"},
        {"title": "تولید محتوای سریع با ابزارهای هوش مصنوعی", "reason": "افزایش سرعت خلاقیت", "level": "beginner"},
        {"title": "مبانی طراحی رابط کاربری و تجربه بصری", "reason": "رشد مهارت تخصصی", "level": "beginner"},
    ],
    "فناوری اطلاعات": [
        {"title": "مدیریت زیرساخت، شبکه و سرویس‌های سازمانی", "reason": "پایداری سامانه‌های شرکت", "level": "intermediate"},
        {"title": "اصول امنیت اطلاعات و حفاظت از داده‌ها", "reason": "مهارت حیاتی IT", "level": "intermediate"},
        {"title": "مدیریت پشتیبانی کاربران و سیستم تیکتینگ", "reason": "بهبود کیفیت پشتیبانی", "level": "beginner"},
        {"title": "توسعه و یکپارچه‌سازی راهکارهای نرم‌افزاری", "reason": "هم‌راستا با دپارتمان شما", "level": "intermediate"},
    ],
    "مدیریت": [
        {"title": "تحلیل عملکرد سازمان با شاخص‌های کلیدی (OKR و KPI)", "reason": "پایش دقیق اهداف سازمان", "level": "intermediate"},
        {"title": "تصمیم‌گیری داده‌محور بر اساس گزارش‌های مدیریتی", "reason": "ارتقای کیفیت تصمیم‌گیری", "level": "intermediate"},
        {"title": "برنامه‌ریزی استراتژیک و هم‌سوسازی تیم‌ها", "reason": "هم‌راستا با سطح مدیریت", "level": "intermediate"},
        {"title": "هوش مصنوعی در تحلیل گزارش‌ها و مدیریت اجرایی", "reason": "افزایش سرعت تحلیل", "level": "beginner"},
    ],
}

_DEFAULT_FALLBACK_PATHS = [
    {"title": "پایتون کاربردی از صفر تا پروژه", "reason": "پایه قدرتمند برای رشد شغلی", "level": "beginner"},
    {"title": "تحلیل داده و اکسل پیشرفته", "reason": "مهارت کلیدی در هر تیمی", "level": "intermediate"},
    {"title": "مهارت‌های هوش مصنوعی و پرامپت‌نویسی", "reason": "افزایش چندبرابری بهره‌وری", "level": "beginner"},
    {"title": "تفکر سیستمی و حل مسئله حرفه‌ای", "reason": "تقویت تصمیم‌گیری", "level": "intermediate"},
]


def _normalize_rec_item(raw) -> dict:
    """Normalizes either a string or a structured dict recommendation into a unified full-course card payload."""
    if isinstance(raw, dict):
        title = str(raw.get("title") or raw.get("topic") or "").strip()
        reason = str(raw.get("reason") or "مسیر جامع پیشنهادی بر اساس کل سابقه یادگیری شما").strip()
        level = str(raw.get("level") or "default").strip()
        raw_areas = raw.get("focus_areas") or raw.get("modules") or []
        focus_areas = [str(a).strip() for a in raw_areas if str(a).strip()][:3] if isinstance(raw_areas, list) else []
    else:
        title = str(raw or "").strip()
        reason = "دوره جامع پیشنهادی بر اساس کل پروفایل و گراف دانش شما"
        level = "default"
        focus_areas = []
    if level not in ("default", "beginner", "intermediate", "expert", "high_expert"):
        level = "default"
    areas_clause = f" شامل محورهای: {'، '.join(focus_areas)}." if focus_areas else ""
    return {
        "title": title,
        "reason": reason,
        "level": level,
        "focus_areas": focus_areas,
        "prompt": f"می‌خواهم یک دوره کامل، جامع و چندفصلی در مورد «{title}» یاد بگیرم.{areas_clause} لطفاً بر اساس سطح، سابقه و هدف یادگیری من طراحی‌اش کن.",
    }


@router.get("/recommendations")
def get_recommendations(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Returns cached personalized learning-path course recommendations (0 LLM tokens).
    Falls back to department/profile-aware suggestions for brand-new users.
    """
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    items = []
    source = "fallback"

    if profile and profile.cognitive_profile and profile.cognitive_profile.recommended_topics_json:
        try:
            raw_list = json.loads(profile.cognitive_profile.recommended_topics_json)
            if isinstance(raw_list, list) and len(raw_list) > 0:
                items = [_normalize_rec_item(r) for r in raw_list if r]
                items = [it for it in items if it["title"]][:6]
                if items:
                    source = "profile"
        except Exception:
            pass

    if not items:
        dept = (profile.department if profile else "") or ""
        fallback_list = _DEPT_FALLBACK_PATHS.get(dept, _DEFAULT_FALLBACK_PATHS)
        items = [_normalize_rec_item(r) for r in fallback_list]
        source = "department" if dept in _DEPT_FALLBACK_PATHS else "default"

    return {"source": source, "recommendations": items}


@router.post("/recommendations/refresh")
def refresh_recommendations(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Ultra-low-token holistic AI refresh of full-course learning-path recommendations.
    Summarizes the user's ENTIRE history compactly (all courses + completion %,
    full knowledge graph bucketed by mastery, aggregated quiz weak concepts, and bio/cognitive traits)
    with NO full lesson texts or chat logs. Saves results to CognitiveProfile.recommended_topics_json
    so subsequent reads cost 0 tokens.
    """
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="پروفایل کاربر یافت نشد")

    # 1. Compact full biography & cognitive traits
    dept = profile.department or "عمومی"
    edu = (profile.education_level or "")[:60]
    bg = (profile.background_experience or "")[:120]
    goals = (profile.primary_goals or "")[:120]

    strengths, interests, style_summary = [], [], ""
    if profile.cognitive_profile:
        cp = profile.cognitive_profile
        style_summary = (cp.learning_style_summary or "")[:120]
        try:
            strengths = json.loads(cp.strength_areas_json) if cp.strength_areas_json else []
        except Exception:
            strengths = []
        try:
            interests = json.loads(cp.interests_json) if cp.interests_json else []
        except Exception:
            interests = []

    # 2. ALL user courses in compact "Title(X%)" format (no lesson bodies)
    all_courses = db.query(models.Course).filter(models.Course.user_id == current_user.id).order_by(models.Course.id.asc()).all()
    course_entries = []
    for c in all_courses:
        name = (c.short_title or c.title or "").strip()
        if not name:
            continue
        items = c.items or []
        pct = round((sum(1 for it in items if it.is_completed) / len(items)) * 100) if items else 0
        course_entries.append(f"{name}({pct}%)")

    # 3. FULL knowledge graph compressed into mastery buckets
    all_nodes = (
        db.query(models.KnowledgeNode)
        .filter(models.KnowledgeNode.user_id == profile.id)
        .order_by(models.KnowledgeNode.mastery_score.desc())
        .all()
    )
    mastered, developing, weak_nodes = [], [], []
    for n in all_nodes:
        sc = float(n.mastery_score or 0.0)
        label = f"{n.concept}({int(round(sc * 100))}%)"
        if sc >= 0.65:
            mastered.append(label)
        elif sc >= 0.30:
            developing.append(label)
        else:
            weak_nodes.append(label)

    # 4. Aggregated weak concepts across ALL quiz attempts (deduplicated, capped)
    quiz_attempts = db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == current_user.id).all()
    quiz_weak_counts = {}
    for qa in quiz_attempts:
        try:
            for wc in (json.loads(qa.weak_concepts_json) if qa.weak_concepts_json else []):
                wc_s = str(wc).strip()
                if wc_s:
                    quiz_weak_counts[wc_s] = quiz_weak_counts.get(wc_s, 0) + 1
        except Exception:
            pass
    top_quiz_gaps = [k for k, _ in sorted(quiz_weak_counts.items(), key=lambda x: x[1], reverse=True)[:6]]

    ai_cfg = resolve_user_ai_config(db, current_user.id)
    api_key = ai_cfg["api_key"]
    model_name = ai_cfg["knowledge_model"]

    prompt = (
        "You are Blue Learn's senior curriculum strategist.\n"
        "Analyze the user's ENTIRE learning journey and recommend EXACTLY 5 FULL, COMPREHENSIVE next-course concepts in fluent Persian.\n"
        "CRITICAL RULES:\n"
        "- Each MUST be substantial enough to become a complete multi-chapter course (6-14 sessions), NOT a tiny tip or single-lesson topic.\n"
        "- DO NOT just awkwardly combine/mash together two concepts the user already learned!\n"
        "- Create a BALANCED portfolio of 5 DISTINCT courses:\n"
        "  1-2 courses: Logical NEXT STEPS or filling real gaps from their existing path & knowledge graph.\n"
        "  2 courses: High-value practical skills the user NEEDS for their role, department, or long-term goals (even if completely new to their course list).\n"
        "  1-2 courses: Fresh, inspiring NEW domains the user would likely LOVE based on their personality, curiosity, and interests.\n"
        "- Do NOT repeat or paraphrase any existing course.\n"
        f"\nProfile: Dept={format_department_with_description(dept, fallback='عمومی')} | Role={edu} | Goal={goals} | Bg={bg}\n"
        f"Style={style_summary} | Strengths={', '.join(strengths[:6]) or '-'} | Interests={', '.join(interests[:6]) or '-'}\n"
        f"ALL Courses ({len(course_entries)}): {', '.join(course_entries) or 'none'}\n"
        f"Knowledge Graph — Mastered: {', '.join(mastered) or '-'} | Developing: {', '.join(developing) or '-'} | Low: {', '.join(weak_nodes) or '-'}\n"
        f"Quiz Gaps: {', '.join(top_quiz_gaps) or '-'}\n"
        "\nReturn ONLY a valid JSON array of 5 objects:\n"
        '[{"title":"clear 3-6 word Persian course title","reason":"concise 6-11 word Persian reason why it fits","level":"beginner|intermediate|expert","focus_areas":["pillar 1","pillar 2","pillar 3"]}]'
    )

    try:
        from langchain_core.messages import HumanMessage
        llm = agent_service.get_knowledge_llm(api_key=api_key, model=model_name)
        resp = llm.invoke([HumanMessage(content=prompt)])
        raw_text = resp.content if hasattr(resp, "content") else str(resp)
        if isinstance(raw_text, list):
            raw_text = "".join(part.get("text", "") if isinstance(part, dict) else str(part) for part in raw_text)
        cleaned = raw_text.strip()
        if "```" in cleaned:
            cleaned = cleaned.split("```")[1].replace("json", "", 1).strip()
            if "```" in cleaned:
                cleaned = cleaned.split("```")[0].strip()
        start_i, end_i = cleaned.find("["), cleaned.rfind("]")
        if start_i != -1 and end_i != -1:
            cleaned = cleaned[start_i:end_i + 1]
        parsed = json.loads(cleaned)
        if not isinstance(parsed, list) or len(parsed) == 0:
            raise ValueError("Invalid recommendations list")

        normalized = [_normalize_rec_item(r) for r in parsed][:6]
        stored = [
            {
                "title": x["title"],
                "reason": x["reason"],
                "level": x["level"],
                "focus_areas": x["focus_areas"],
            }
            for x in normalized if x["title"]
        ]

        if not profile.cognitive_profile:
            cp = models.CognitiveProfile(user_id=profile.id, recommended_topics_json=json.dumps(stored, ensure_ascii=False))
            db.add(cp)
        else:
            profile.cognitive_profile.recommended_topics_json = json.dumps(stored, ensure_ascii=False)
        db.commit()

        return {"source": "ai_refreshed", "recommendations": normalized}
    except Exception as e:
        logger.log_error(f"Recommendation refresh failed: {e}")
        raise HTTPException(status_code=500, detail="خطا در به‌روزرسانی پیشنهادات هوشمند")
