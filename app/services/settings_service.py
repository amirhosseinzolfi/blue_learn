import os
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from app import models
from app.config import settings as app_settings, get_env_api_key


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
    if us:
        user_info = (
            f"Name: {us.name or 'N/A'}\n"
            f"Age: {us.age or 'N/A'}\n"
            f"Department: {us.department or 'N/A'}\n"
            f"Education: {us.education or 'N/A'}\n"
            f"Experience: {us.background_experience or 'N/A'}\n"
            f"Additional Info: {us.additional_info or 'N/A'}"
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
