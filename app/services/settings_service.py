import json
import os
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from app import models
from app.config import settings as app_settings, get_env_api_key


KARANSA_DEPARTMENT_DESCRIPTIONS: Dict[str, str] = {
    "فنی و تحقیق و توسعه": "شناسایی و کدینگ ابزار، بررسی مشخصات فنی، انتخاب ابزار مناسب و ارائه راهکارهای تخصصی",
    "بازرگانی خارجی": "بررسی نیاز خرید، استعلام و مقایسه قیمت، ارزیابی تامین‌کنندگان، پیگیری سفارش‌های خارجی",
    "فروش": "مدیریت فرصت‌های فروش، تحلیل نیاز مشتری، پیگیری مشتریان",
    "CRM": "مدیریت تماس‌های ورودی و خروجی، ثبت رویدادهای مشتری، پیگیری درخواست‌ها و ارزیابی کیفیت پاسخ‌گویی",
    "مالی و حسابداری": "بررسی اسناد مالی، مدیریت دریافتنی‌ها و پرداختنی‌ها، تطبیق حساب‌ها و تهیه گزارش‌های مالی",
    "منابع انسانی": "جذب و ارزیابی نیرو، مدیریت آموزش، عملکرد کارکنان و فرآیندهای اداری",
    "سیستم و روش": "تحلیل و طراحی فرآیندها، تدوین مستندات، پایش شاخص‌ها و شناسایی فرصت‌های بهبود و اتوماسیون",
    "انبار و لجستیک": "کنترل موجودی، ثبت ورود و خروج کالا، آماده‌سازی سفارشات و هماهنگی ارسال و تحویل",
    "خدمات اداری و لجستیک": "مدیریت امور اداری و پشتیبانی محیط کار، تامین و کنترل اقلام مصرفی و هماهنگی خدمات پشتیبانی و لجستیکی",
    "طراحی و گرافیک و محتوا": "طراحی کاتالوگ و محتوای معرفی محصولات، تولید محتوای تبلیغاتی و ...",
    "فناوری اطلاعات": "مدیریت زیرساخت و سامانه‌ها، پشتیبانی کاربران، امنیت اطلاعات و توسعه راهکارهای نرم‌افزاری",
    "مدیریت": "تحلیل عملکرد سازمان، پایش شاخص‌ها، برنامه‌ریزی و تصمیم‌گیری بر اساس گزارش‌ها",
}


def get_department_description(department: Optional[str]) -> str:
    """Returns the Karansa responsibility description for a department name, or empty string."""
    key = (department or "").strip()
    return KARANSA_DEPARTMENT_DESCRIPTIONS.get(key, "")


def format_department_with_description(department: Optional[str], fallback: str = "N/A") -> str:
    """Formats a department name alongside its Karansa responsibility summary."""
    name = (department or "").strip()
    if not name:
        return fallback
    desc = get_department_description(name)
    return f"{name} ({desc})" if desc else name


def get_default_settings() -> Dict[str, Any]:
    """Returns default AI model and feature values (overridable via .env)."""
    return {
        "content_model": (os.getenv("AVALAI_CONTENT_MODEL") or app_settings.avalai_content_model or "gemini-flash-lite-latest").strip(),
        "coach_model": (os.getenv("AVALAI_COACH_MODEL") or app_settings.avalai_coach_model or "gemini-flash-lite-latest").strip(),
        "knowledge_model": (os.getenv("AVALAI_KNOWLEDGE_MODEL") or app_settings.avalai_knowledge_model or "gemini-flash-lite-latest").strip(),
        "image_model": (os.getenv("AVALAI_IMAGE_MODEL") or app_settings.avalai_image_model or "gemini-flash-lite-latest").strip(),
        "auto_generate_covers": False,
    }


AVAILABLE_MODELS = {
    "text": [
        {"id": "gemini-flash-lite-latest", "label": "Gemini Flash Lite Latest", "description": "سریع، اقتصادی و پیش‌فرض سیستم (پیشنهادی)"},
        {"id": "gpt-4o-mini", "label": "GPT-4o Mini", "description": "سریع، دقیق و اقتصادی"},
        {"id": "gpt-4o", "label": "GPT-4o", "description": "قدرتمند و متعادل برای تولید محتوای عمیق"},
        {"id": "gpt-4.1-mini", "label": "GPT-4.1 Mini", "description": "نسل جدید، سریع با دقت بالا"},
        {"id": "gpt-4.1", "label": "GPT-4.1", "description": "بسیار دقیق برای مباحث تخصصی و کدنویسی"},
        {"id": "gemini-2.5-flash", "label": "Gemini 2.5 Flash", "description": "سریع و بسیار روان در زبان فارسی"},
        {"id": "gemini-2.5-pro", "label": "Gemini 2.5 Pro", "description": "استدلال عمیق و تحلیل پیچیده"},
        {"id": "claude-sonnet-4-5", "label": "Claude Sonnet 4.5", "description": "کیفیت نوشتاری و آموزشی بسیار بالا"},
        {"id": "deepseek-chat", "label": "DeepSeek Chat", "description": "بسیار اقتصادی با عملکرد مناسب"},
    ],
    "image": [
        {"id": "gemini-flash-lite-latest", "label": "Gemini Flash Lite Latest", "description": "مدل پیش‌فرض سیستم"},
        {"id": "dall-e-3", "label": "DALL-E 3", "description": "تولید تصویر باکیفیت"},
        {"id": "gpt-image-1", "label": "GPT Image 1", "description": "نسل جدید تولید تصویر OpenAI"},
        {"id": "gemini-2.5-flash-image", "label": "Gemini 2.5 Flash Image", "description": "تولید تصویر سریع گوگل"},
        {"id": "imagen-3.0-generate-002", "label": "Imagen 3", "description": "کیفیت بصری بالا از گوگل"},
    ],
}


def get_or_create_user_settings(db: Session, user: models.User) -> models.UserSettings:
    """Returns the per-user settings row from DB, creating it with defaults if missing."""
    defaults = get_default_settings()
    us = db.query(models.UserSettings).filter(models.UserSettings.user_id == user.id).first()
    if not us:
        us = models.UserSettings(
            user_id=user.id,
            name=user.username,
            content_model=defaults["content_model"],
            coach_model=defaults["coach_model"],
            knowledge_model=defaults["knowledge_model"],
            image_model=defaults["image_model"],
            auto_generate_covers=defaults["auto_generate_covers"],
        )
        db.add(us)
        db.commit()
        db.refresh(us)
    return us


def _clean(value: Optional[str]) -> str:
    return value.strip() if value and isinstance(value, str) else ""


def resolve_user_ai_config(db: Session, user_id: int) -> Dict[str, Any]:
    """
    Resolves effective AI configuration for a user:
      1. API key: user's saved DB key first -> fallback to .env AVALAI_API_KEY
      2. Image API key: user's saved DB image key -> user's DB main key -> .env AVALAI_API_KEY
      3. Models: user's saved DB model -> default from .env / built-in defaults
    """
    defaults = get_default_settings()
    us = db.query(models.UserSettings).filter(models.UserSettings.user_id == user_id).first()
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    env_key = get_env_api_key()

    user_main_key = _clean(us.gemini_api_key) if us else ""
    user_image_key = _clean(us.image_api_key) if us else ""

    effective_api_key = user_main_key or env_key or None
    effective_image_api_key = user_image_key or user_main_key or env_key or None

    content_model = (_clean(us.content_model) if us else "") or defaults["content_model"]
    coach_model = (_clean(us.coach_model) if us else "") or defaults["coach_model"]
    knowledge_model = (_clean(us.knowledge_model) if us else "") or defaults["knowledge_model"]
    image_model = (_clean(us.image_model) if us else "") or defaults["image_model"]

    user_info = ""
    if us or user_profile:
        name = (us.name if us and us.name else (user_profile.name if user_profile else "")) or "N/A"
        age = (us.age if us and us.age else (user_profile.age if user_profile else "")) or "N/A"
        department = (us.department if us and us.department else (user_profile.department if user_profile else "")) or "N/A"
        education = (us.education if us and us.education else (user_profile.education_level if user_profile else "")) or "N/A"
        experience = (us.background_experience if us and us.background_experience else (user_profile.background_experience if user_profile else "")) or "N/A"
        interests = (user_profile.interests if user_profile and user_profile.interests else "") or "N/A"
        primary_goals = (user_profile.primary_goals if user_profile and user_profile.primary_goals else "") or "N/A"
        additional_info = (us.additional_info if us and us.additional_info else (user_profile.additional_info if user_profile else "")) or "N/A"
        dept_desc = get_department_description(department)
        dept_resp_line = f"Department Responsibilities: {dept_desc}\n" if dept_desc else ""
        user_info = (
            f"Name: {name}\n"
            f"Age: {age}\n"
            f"Department: {department}\n"
            f"{dept_resp_line}"
            f"Education: {education}\n"
            f"Experience: {experience}\n"
            f"Interests: {interests}\n"
            f"Learning Goals: {primary_goals}\n"
            f"Additional Info: {additional_info}"
        )

    return {
        "api_key": effective_api_key,
        "image_api_key": effective_image_api_key,
        "content_model": content_model,
        "coach_model": coach_model,
        "knowledge_model": knowledge_model,
        "image_model": image_model,
        "auto_generate_covers": bool(us.auto_generate_covers) if us and us.auto_generate_covers is not None else defaults["auto_generate_covers"],
        "user_info": user_info,
        "api_key_source": "user" if user_main_key else ("env" if env_key else "none"),
    }


def _safe_json_list(raw: Optional[str]) -> list:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def build_learner_personalization_context(
    db: Session,
    user_id: int,
    course_id: Optional[int] = None,
    item_id: Optional[int] = None,
) -> str:
    """
    Aggregates static bio/department settings, dynamic CognitiveProfile traits,
    KnowledgeNode mastery levels, and recent QuizAttempt weak/strong concepts
    so AI assessments and lessons adapt to the individual learner.
    """
    parts = []
    us = db.query(models.UserSettings).filter(models.UserSettings.user_id == user_id).first()
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()

    name = (us.name if us and us.name else (user_profile.name if user_profile else "")) or "N/A"
    age = (us.age if us and us.age else (user_profile.age if user_profile else "")) or "N/A"
    department = (us.department if us and us.department else (user_profile.department if user_profile else "")) or "N/A"
    education = (us.education if us and us.education else (user_profile.education_level if user_profile else "")) or "N/A"
    experience = (us.background_experience if us and us.background_experience else (user_profile.background_experience if user_profile else "")) or "N/A"
    additional_info = (us.additional_info if us and us.additional_info else (user_profile.additional_info if user_profile else "")) or "N/A"
    primary_goals = (user_profile.primary_goals if user_profile and user_profile.primary_goals else "") or "N/A"

    dept_desc = get_department_description(department)
    dept_resp_line = f"- Department Responsibilities: {dept_desc}\n" if dept_desc else ""

    parts.append(
        f"- Name: {name}\n"
        f"- Age: {age}\n"
        f"- Department / Team: {department}\n"
        f"{dept_resp_line}"
        f"- Education / Job Role: {education}\n"
        f"- Background & Experience: {experience}\n"
        f"- Primary Goals: {primary_goals}\n"
        f"- Additional Preferences / Notes: {additional_info}"
    )

    if user_profile:
        cp = user_profile.cognitive_profile
        if cp:
            cog_data = {}
            try:
                cog_data = json.loads(cp.cognitive_data_json) if cp.cognitive_data_json else {}
            except Exception:
                cog_data = {}
            ls = cog_data.get("learning_style") if isinstance(cog_data, dict) else None
            ls_str = ""
            if isinstance(ls, dict) and ls:
                ls_str = (
                    f"hands_on={ls.get('hands_on', 0)}, visual={ls.get('visual', 0)}, "
                    f"theoretical={ls.get('theoretical', 0)}, self_directed={ls.get('self_directed', 0)}"
                )
            strengths = _safe_json_list(cp.strength_areas_json)
            interests = _safe_json_list(cp.interests_json)
            parts.append(
                f"- Global Learning Velocity: {cp.global_learning_velocity or 1.0}\n"
                f"- Learning Style Ratios: {ls_str or 'N/A'}\n"
                f"- Learning Style Summary: {cp.learning_style_summary or 'N/A'}\n"
                f"- Learner Personality Summary: {cp.personality_summary or 'N/A'}\n"
                f"- Strength Areas: {', '.join(strengths) if strengths else 'N/A'}\n"
                f"- Interests: {', '.join(interests) if interests else 'N/A'}"
            )

        nodes = (
            db.query(models.KnowledgeNode)
            .filter(models.KnowledgeNode.user_id == user_profile.id)
            .order_by(models.KnowledgeNode.mastery_score.desc())
            .all()
        )
        if nodes:
            top_nodes = [f"{n.concept} ({int((n.mastery_score or 0) * 100)}%)" for n in nodes[:8]]
            weak_nodes = [
                f"{n.concept} ({int((n.mastery_score or 0) * 100)}%)"
                for n in reversed(nodes)
                if (n.mastery_score or 0) < 0.6
            ][:6]
            parts.append(f"- Strongest Known Concepts: {', '.join(top_nodes)}")
            if weak_nodes:
                parts.append(f"- Concepts Needing Reinforcement: {', '.join(weak_nodes)}")

    # Include recent quiz performance for this session/course to calibrate difficulty & weak areas
    attempt_query = db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == user_id)
    if course_id is not None:
        attempt_query = attempt_query.filter(models.QuizAttempt.course_id == course_id)
    recent_attempts = attempt_query.order_by(models.QuizAttempt.id.desc()).limit(5).all()
    if recent_attempts:
        avg_score = round(sum(a.score_percent for a in recent_attempts) / len(recent_attempts), 1)
        recent_weak = []
        recent_strong = []
        for a in recent_attempts:
            for c in _safe_json_list(a.weak_concepts_json):
                if c not in recent_weak:
                    recent_weak.append(c)
            for c in _safe_json_list(a.strong_concepts_json):
                if c not in recent_strong:
                    recent_strong.append(c)
        item_attempts = [a for a in recent_attempts if item_id is not None and a.item_id == item_id]
        quiz_line = f"- Recent Course Quiz Average: {avg_score}% (over {len(recent_attempts)} attempts)"
        if item_attempts:
            quiz_line += f" | Latest Score on This Session: {item_attempts[0].score_percent}%"
        if recent_weak:
            quiz_line += f"\n- Recently Missed Concepts in Quizzes: {', '.join(recent_weak[:8])}"
        if recent_strong:
            quiz_line += f"\n- Recently Mastered Concepts in Quizzes: {', '.join(recent_strong[:8])}"
        parts.append(quiz_line)

    return "\n".join(parts)


def get_cognitive_summaries(db: Session, user_id: int) -> Dict[str, str]:
    """Returns compact narrative summaries from the user's CognitiveProfile for session personalization."""
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    if not user_profile or not user_profile.cognitive_profile:
        return {"learning_style_summary": "", "personality_summary": ""}
    cp = user_profile.cognitive_profile
    return {
        "learning_style_summary": (cp.learning_style_summary or "").strip(),
        "personality_summary": (cp.personality_summary or "").strip(),
    }
