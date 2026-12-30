import os
import base64
import json
import hmac
import hashlib
import time
from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app import models, database
from app.database import get_db, verify_password, hash_password

router = APIRouter()

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "blue-learn-super-secret-key-139875418247")

def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('utf-8')

def base64url_decode(data: str) -> bytes:
    padding = '=' * (4 - (len(data) % 4))
    return base64.urlsafe_b64decode(data + padding)

def create_jwt(payload: dict, expires_in: int = 86400 * 30) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload_copy = payload.copy()
    payload_copy["exp"] = int(time.time()) + expires_in
    
    header_b64 = base64url_encode(json.dumps(header).encode('utf-8'))
    payload_b64 = base64url_encode(json.dumps(payload_copy).encode('utf-8'))
    
    signature_input = f"{header_b64}.{payload_b64}".encode('utf-8')
    sig = hmac.new(SECRET_KEY.encode('utf-8'), signature_input, hashlib.sha256).digest()
    sig_b64 = base64url_encode(sig)
    
    return f"{header_b64}.{payload_b64}.{sig_b64}"

def decode_jwt(token: str) -> dict:
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        header_b64, payload_b64, sig_b64 = parts[0], parts[1], parts[2]
        
        signature_input = f"{header_b64}.{payload_b64}".encode('utf-8')
        expected_sig = hmac.new(SECRET_KEY.encode('utf-8'), signature_input, hashlib.sha256).digest()
        expected_sig_b64 = base64url_encode(expected_sig)
        
        if not hmac.compare_digest(sig_b64, expected_sig_b64):
            return None
            
        payload = json.loads(base64url_decode(payload_b64).decode('utf-8'))
        if payload.get("exp", 0) < time.time():
            return None
            
        return payload
    except Exception:
        return None

def get_current_user(authorization: str = Header(None), db: Session = Depends(get_db)) -> models.User:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization header"
        )
    try:
        token_type, token = authorization.split(' ')
        if token_type.lower() != 'bearer':
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization format"
        )
        
    payload = decode_jwt(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
        
    username = payload.get("sub")
    if not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload"
        )
        
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    return user


def get_current_admin(current_user: models.User = Depends(get_current_user)) -> models.User:
    if (current_user.role or "user") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return current_user


def is_amir_user(user: models.User) -> bool:
    return bool(user and (user.username or "").strip() == "amir")


def require_amir_user(current_user: models.User = Depends(get_current_user)) -> models.User:
    if not is_amir_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="این بخش در حال حاضر غیرفعال است و به‌زودی در دسترس قرار می‌گیرد."
        )
    return current_user


def _serialize_auth_user(user: models.User, db: Session) -> dict:
    org_name = user.organization_name
    if not org_name and user.admin_id:
        admin_obj = db.query(models.User).filter(models.User.id == user.admin_id).first()
        if admin_obj:
            org_name = admin_obj.organization_name or admin_obj.username
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user.id).first()
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role or "user",
        "admin_id": user.admin_id,
        "organization_name": org_name,
        "avatar_url": (profile.avatar_url if profile else "") or "",
        "full_name": (profile.name if profile else "") or user.username,
    }


def init_user_records(
    db: Session,
    user: models.User,
    full_name: str = "",
    age: str = "",
    job_education: str = "",
    department: str = "",
):
    """Creates default UserSettings, UserProfile, and CognitiveProfile for a newly created user."""
    full_name_clean = full_name.strip() if full_name else user.username
    age_clean = age.strip() if age else ""
    job_edu_clean = job_education.strip() if job_education else ""
    department_clean = department.strip() if department else ""

    from app.services.settings_service import get_default_settings
    defaults = get_default_settings()

    settings_obj = models.UserSettings(
        user_id=user.id,
        name=full_name_clean,
        age=age_clean,
        education=job_edu_clean,
        department=department_clean,
        content_model=defaults["content_model"],
        coach_model=defaults["coach_model"],
        knowledge_model=defaults["knowledge_model"],
        image_model=defaults["image_model"],
        auto_generate_covers=defaults["auto_generate_covers"],
    )
    db.add(settings_obj)

    profile_obj = models.UserProfile(
        user_id=user.id,
        name=full_name_clean,
        age=age_clean,
        education_level=job_edu_clean,
        department=department_clean,
        primary_goals="یادگیری و توسعه فردی",
        background_experience="در حال یادگیری و ارتقای مهارت‌های تخصصی در سازمان."
    )
    db.add(profile_obj)
    db.commit()
    db.refresh(profile_obj)

    cog_profile = models.CognitiveProfile(
        user_id=profile_obj.id,
        cognitive_data_json="{}",
        interests_json="[]",
        recommended_topics_json="[]",
        strength_areas_json="[]"
    )
    db.add(cog_profile)
    db.commit()


class AuthRequest(BaseModel):
    username: str
    password: str


class RegisterRequest(BaseModel):
    username: str
    password: str
    full_name: str
    age: str = ""
    job_education: str = ""
    department: str = ""
    role: str = "user"  # "user" | "admin"
    organization_name: str = ""
    admin_username: str = ""


@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    username = req.username.strip()
    if not username:
        raise HTTPException(status_code=400, detail="Username cannot be empty")
    if len(username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters")
    if len(req.password) < 4:
        raise HTTPException(status_code=400, detail="Password must be at least 4 characters")

    existing_user = db.query(models.User).filter(models.User.username == username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username is already taken")

    role_clean = "admin" if req.role == "admin" else "user"
    org_clean = req.organization_name.strip() if req.organization_name else None
    linked_admin_id = None

    if role_clean == "user" and req.admin_username and req.admin_username.strip():
        admin_user = db.query(models.User).filter(
            models.User.username == req.admin_username.strip(),
            models.User.role == "admin"
        ).first()
        if not admin_user:
            raise HTTPException(status_code=400, detail="شناسه سازمان/ادمین وارد شده یافت نشد")
        linked_admin_id = admin_user.id

    hashed = hash_password(req.password)
    user = models.User(
        username=username,
        password_hash=hashed,
        role=role_clean,
        admin_id=linked_admin_id,
        organization_name=org_clean if role_clean == "admin" else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    init_user_records(db, user, req.full_name, req.age, req.job_education, req.department)

    token = create_jwt({"sub": user.username, "id": user.id, "role": user.role})
    return {"token": token, **_serialize_auth_user(user, db)}


@router.post("/login")
def login(req: AuthRequest, db: Session = Depends(get_db)):
    username = req.username.strip()
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid username or password")

    # Ensure profile/settings exist for seeded accounts like admin
    if not db.query(models.UserProfile).filter(models.UserProfile.user_id == user.id).first():
        init_user_records(db, user, user.organization_name or user.username)

    token = create_jwt({"sub": user.username, "id": user.id, "role": user.role or "user"})
    return {"token": token, **_serialize_auth_user(user, db)}


@router.get("/me")
def get_me(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_auth_user(current_user, db)
