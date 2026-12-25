import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, database
from app.config import get_env_api_key
from app.schemas import SettingsSchema
from app.api.endpoints.auth import get_current_user, is_amir_user
from app.services.settings_service import (
    AVAILABLE_MODELS,
    get_default_settings,
    get_or_create_user_settings,
)

router = APIRouter()


def _serialize_settings(us: models.UserSettings, is_amir: bool = False) -> dict:
    defaults = get_default_settings()
    user_api_key = (us.gemini_api_key or "").strip()
    user_image_key = (us.image_api_key or "").strip()
    env_key = get_env_api_key()

    active_source = "user" if user_api_key else ("env" if env_key else "none")

    return {
        "google_api_key":        user_api_key if is_amir else "",
        "image_api_key":         user_image_key if is_amir else "",
        "content_model":         (us.content_model or "").strip() or defaults["content_model"],
        "coach_model":           (us.coach_model or "").strip() or defaults["coach_model"],
        "knowledge_model":       (us.knowledge_model or "").strip() or defaults["knowledge_model"],
        "image_model":           (us.image_model or "").strip() or defaults["image_model"],
        "auto_generate_covers":  us.auto_generate_covers if us.auto_generate_covers is not None else defaults["auto_generate_covers"],
        "name":                  us.name or "",
        "age":                   us.age or "",
        "education":             us.education or "",
        "department":            us.department or "",
        "background_experience": us.background_experience or "",
        "additional_info":       us.additional_info or "",
        # Metadata for UI status badges & model dropdowns
        "has_user_api_key":      bool(user_api_key) if is_amir else False,
        "has_env_api_key":       bool(env_key),
        "active_api_key_source": active_source,
        "can_edit_ai_settings":  is_amir,
        "defaults":              defaults,
        "available_models":      AVAILABLE_MODELS,
    }


@router.get("/settings/api-key-status")
def api_key_status(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Returns whether the current user has an API key configured (per-user DB key first, then .env AVALAI_API_KEY)."""
    us = db.query(models.UserSettings).filter(models.UserSettings.user_id == current_user.id).first()
    user_key = (us.gemini_api_key or "").strip() if us else ""
    env_key = get_env_api_key()
    source = "user" if user_key else ("env" if env_key else "none")
    return {
        "has_api_key": bool(user_key or env_key),
        "has_user_api_key": bool(user_key),
        "has_env_api_key": bool(env_key),
        "source": source,
    }


@router.get("/settings")
def get_settings(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Returns all per-user settings from DB along with defaults and API key source metadata."""
    us = get_or_create_user_settings(db, current_user)
    return _serialize_settings(us, is_amir=is_amir_user(current_user))


@router.post("/settings")
def update_settings(
    settings_data: SettingsSchema,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Saves all settings per-user in DB. Nothing is written to .env."""
    is_amir = is_amir_user(current_user)
    if not is_amir and any(
        v is not None
        for v in (
            settings_data.google_api_key,
            settings_data.image_api_key,
            settings_data.content_model,
            settings_data.coach_model,
            settings_data.knowledge_model,
            settings_data.image_model,
            settings_data.auto_generate_covers,
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="تغییر تنظیمات مدل‌ها و هوش مصنوعی در حال حاضر غیرفعال است و به‌زودی در دسترس قرار می‌گیرد.",
        )

    us = get_or_create_user_settings(db, current_user)
    defaults = get_default_settings()

    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not user_profile:
        user_profile = models.UserProfile(user_id=current_user.id)
        db.add(user_profile)
        db.commit()
        db.refresh(user_profile)
        db.add(models.CognitiveProfile(user_id=user_profile.id))

    if is_amir:
        if settings_data.google_api_key is not None:
            cleaned_key = settings_data.google_api_key.strip()
            us.gemini_api_key = cleaned_key or None
        if settings_data.image_api_key is not None:
            cleaned_img_key = settings_data.image_api_key.strip()
            us.image_api_key = cleaned_img_key or None
        if settings_data.content_model is not None:
            us.content_model = settings_data.content_model.strip() or defaults["content_model"]
        if settings_data.coach_model is not None:
            us.coach_model = settings_data.coach_model.strip() or defaults["coach_model"]
        if settings_data.knowledge_model is not None:
            us.knowledge_model = settings_data.knowledge_model.strip() or defaults["knowledge_model"]
        if settings_data.image_model is not None:
            us.image_model = settings_data.image_model.strip() or defaults["image_model"]
        if settings_data.auto_generate_covers is not None:
            us.auto_generate_covers = settings_data.auto_generate_covers
    if settings_data.name is not None:
        us.name = settings_data.name
        user_profile.name = settings_data.name
    if settings_data.age is not None:
        us.age = settings_data.age
        user_profile.age = settings_data.age
    if settings_data.education is not None:
        us.education = settings_data.education
        user_profile.education_level = settings_data.education
    if settings_data.department is not None:
        us.department = settings_data.department.strip()
        user_profile.department = settings_data.department.strip()
    if settings_data.background_experience is not None:
        us.background_experience = settings_data.background_experience
        user_profile.background_experience = settings_data.background_experience
    if settings_data.additional_info is not None:
        us.additional_info = settings_data.additional_info
        user_profile.additional_info = settings_data.additional_info

    db.commit()
    db.refresh(us)
    return {"status": "success", "settings": _serialize_settings(us, is_amir=is_amir)}
