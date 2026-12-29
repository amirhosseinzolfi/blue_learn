import json
import datetime
from datetime import date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app import models, database
from app.database import hash_password
from app.logger import logger
from app.api.endpoints.auth import get_current_admin, init_user_records
from app.services.ranking_service import build_leaderboard, compute_user_score_summary
from app.services.exercise_service import get_user_exercise_stats

router = APIRouter(prefix="/admin", tags=["admin"])


# ─── Request Schemas ────────────────────────────────────────────────────────

class AdminAddUserRequest(BaseModel):
    mode: str = "create"  # "create" | "attach"
    username: str
    password: Optional[str] = None
    full_name: Optional[str] = ""
    age: Optional[str] = ""
    job_education: Optional[str] = ""
    department: Optional[str] = ""


class AdminUpdateUserRequest(BaseModel):
    full_name: Optional[str] = None
    age: Optional[str] = None
    job_education: Optional[str] = None
    department: Optional[str] = None
    primary_goals: Optional[str] = None
    password: Optional[str] = None


class AdminAssignCourseRequest(BaseModel):
    course_id: int
    user_ids: List[int] = []
    assign_to_all: bool = False


class AdminOrgUpdateRequest(BaseModel):
    organization_name: str


# ─── Helpers ────────────────────────────────────────────────────────────────

def _get_managed_user_or_404(db: Session, admin_id: int, user_id: int) -> models.User:
    user = db.query(models.User).filter(
        models.User.id == user_id,
        models.User.admin_id == admin_id,
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر مورد نظر در لیست کاربران شما یافت نشد")
    return user


def _clone_course_for_user(db: Session, source: models.Course, target_user_id: int, admin_id: int) -> models.Course:
    """Clones an admin's course as an assigned special course for a managed user."""
    cloned = models.Course(
        user_id=target_user_id,
        title=source.title,
        short_title=source.short_title,
        description=source.description,
        course_description=source.course_description,
        level=source.level,
        hours=source.hours,
        total_estimated_hours=source.total_estimated_hours,
        sessions=source.sessions,
        target_user_summary=source.target_user_summary,
        course_goal=source.course_goal,
        learning_outcomes=source.learning_outcomes,
        prerequisites=source.prerequisites,
        chat_summary=None,
        color=source.color or "purple",
        cover_image=source.cover_image,
        is_published=False,
        published_at=None,
        source_course_id=source.id,
        source_mode=source.source_mode or "ai",
        assigned_by_admin_id=admin_id,
    )
    db.add(cloned)
    db.flush()

    source_id_map = {}
    for src_doc in source.sources:
        cloned_doc = models.CourseSource(
            course_id=cloned.id,
            filename=src_doc.filename,
            source_type=src_doc.source_type,
            raw_text=src_doc.raw_text,
            char_count=src_doc.char_count,
        )
        db.add(cloned_doc)
        db.flush()
        source_id_map[src_doc.id] = cloned_doc.id

    for src_chunk in source.source_chunks:
        db.add(models.CourseSourceChunk(
            course_id=cloned.id,
            source_id=source_id_map.get(src_chunk.source_id),
            chunk_index=src_chunk.chunk_index,
            source_name=src_chunk.source_name,
            heading=src_chunk.heading,
            content=src_chunk.content,
            char_count=src_chunk.char_count,
        ))

    for order, item in enumerate(sorted(source.items, key=lambda x: x.order)):
        cloned_item = models.OutlineItem(
            course_id=cloned.id,
            session_id=item.session_id,
            chapter=item.chapter,
            chapter_id=item.chapter_id,
            title=item.title,
            description=item.description,
            learning_objectives=item.learning_objectives,
            key_concepts=item.key_concepts,
            order=order,
            is_completed=False,
            content=item.content,
            study_time=0,
            completed_at=None,
            source_chunk_ids=item.source_chunk_ids,
        )
        db.add(cloned_item)
        db.flush()

        for m_idx, src_media in enumerate(sorted(item.media or [], key=lambda m: (m.order or 0, m.id))):
            db.add(models.SessionMedia(
                course_id=cloned.id,
                item_id=cloned_item.id,
                media_type=src_media.media_type,
                title=src_media.title,
                caption=src_media.caption,
                url=src_media.url,
                original_url=src_media.original_url,
                position=src_media.position or "top",
                order=m_idx,
            ))

    return cloned


# ─── Endpoints ──────────────────────────────────────────────────────────────

@router.get("/overview")
def get_admin_overview(
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """High-level KPIs and cohort health for the admin dashboard."""
    managed_users = db.query(models.User).filter(models.User.admin_id == current_admin.id).all()
    board = build_leaderboard(db, managed_users)

    total_users = len(board)
    active_users_7d = sum(1 for u in board if u["metrics"]["weekly_minutes"] > 0)
    total_completed_sessions = sum(u["metrics"]["completed_sessions"] for u in board)
    total_study_minutes = sum(u["metrics"]["study_minutes"] for u in board)
    quiz_scores = [u["metrics"]["avg_quiz_score"] for u in board if u["metrics"]["avg_quiz_score"] is not None]
    avg_quiz_score = round(sum(quiz_scores) / len(quiz_scores), 1) if quiz_scores else None
    avg_xp = round(sum(u["total_xp"] for u in board) / total_users, 0) if total_users else 0

    departments = {}
    for u in board:
        dept = u.get("department") or "تعیین نشده"
        departments[dept] = departments.get(dept, 0) + 1

    assigned_courses_count = db.query(models.Course).filter(
        models.Course.assigned_by_admin_id == current_admin.id
    ).count()

    return {
        "organization_name": current_admin.organization_name or current_admin.username,
        "admin_username": current_admin.username,
        "total_users": total_users,
        "active_users_7d": active_users_7d,
        "total_completed_sessions": total_completed_sessions,
        "total_study_hours": round(total_study_minutes / 60.0, 1),
        "avg_quiz_score": avg_quiz_score,
        "avg_xp": int(avg_xp),
        "assigned_courses_count": assigned_courses_count,
        "departments": departments,
    }


@router.patch("/organization")
def update_organization(
    req: AdminOrgUpdateRequest,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    name = req.organization_name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="نام سازمان یا آموزشگاه نمی‌تواند خالی باشد")
    current_admin.organization_name = name
    db.commit()
    return {"organization_name": current_admin.organization_name}


@router.get("/users")
def list_admin_users(
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Returns minimal modern card data for all users managed by this admin."""
    managed_users = db.query(models.User).filter(models.User.admin_id == current_admin.id).all()
    return build_leaderboard(db, managed_users)


@router.post("/users")
def add_admin_user(
    req: AdminAddUserRequest,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Creates a new learner account under this admin OR attaches an existing user by username."""
    username = req.username.strip()
    if len(username) < 3:
        raise HTTPException(status_code=400, detail="نام کاربری باید حداقل ۳ کاراکتر باشد")

    if req.mode == "attach":
        target = db.query(models.User).filter(models.User.username == username).first()
        if not target:
            raise HTTPException(status_code=404, detail="کاربری با این نام کاربری یافت نشد")
        if (target.role or "user") == "admin":
            raise HTTPException(status_code=400, detail="نمی‌توان یک حساب ادمین را به عنوان کاربر عادی اضافه کرد")
        if target.admin_id == current_admin.id:
            raise HTTPException(status_code=400, detail="این کاربر هم‌اکنون در لیست شما قرار دارد")
        if target.admin_id is not None and target.admin_id != current_admin.id:
            raise HTTPException(status_code=400, detail="این کاربر به سازمان یا ادمین دیگری متصل است")
        target.admin_id = current_admin.id
        db.commit()
        db.refresh(target)
        return compute_user_score_summary(db, target)

    # Default mode: "create"
    if not req.password or len(req.password) < 4:
        raise HTTPException(status_code=400, detail="رمز عبور باید حداقل ۴ کاراکتر باشد")
    existing = db.query(models.User).filter(models.User.username == username).first()
    if existing:
        raise HTTPException(status_code=400, detail="این نام کاربری قبلاً ثبت شده است")

    new_user = models.User(
        username=username,
        password_hash=hash_password(req.password),
        role="user",
        admin_id=current_admin.id,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    init_user_records(
        db,
        new_user,
        full_name=req.full_name or username,
        age=req.age or "",
        job_education=req.job_education or "",
        department=req.department or "",
    )
    logger.log_success(f"Admin {current_admin.username} created managed user '{username}'")
    return compute_user_score_summary(db, new_user)


@router.patch("/users/{user_id}")
def update_admin_user(
    user_id: int,
    req: AdminUpdateUserRequest,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Updates profile metadata or password of a managed user."""
    user = _get_managed_user_or_404(db, current_admin.id, user_id)

    if req.password and req.password.strip():
        if len(req.password.strip()) < 4:
            raise HTTPException(status_code=400, detail="رمز عبور باید حداقل ۴ کاراکتر باشد")
        user.password_hash = hash_password(req.password.strip())

    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user.id).first()
    settings_obj = db.query(models.UserSettings).filter(models.UserSettings.user_id == user.id).first()

    if profile:
        if req.full_name is not None:
            profile.name = req.full_name.strip()
        if req.age is not None:
            profile.age = req.age.strip()
        if req.job_education is not None:
            profile.education_level = req.job_education.strip()
        if req.department is not None:
            profile.department = req.department.strip()
        if req.primary_goals is not None:
            profile.primary_goals = req.primary_goals.strip()

    if settings_obj:
        if req.full_name is not None:
            settings_obj.name = req.full_name.strip()
        if req.age is not None:
            settings_obj.age = req.age.strip()
        if req.job_education is not None:
            settings_obj.education = req.job_education.strip()
        if req.department is not None:
            settings_obj.department = req.department.strip()

    db.commit()
    return compute_user_score_summary(db, user)


@router.delete("/users/{user_id}")
def remove_admin_user(
    user_id: int,
    permanent: bool = Query(False, description="If true, permanently deletes the user account; otherwise unlinks from admin."),
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Unlinks a user from this admin or permanently deletes their account."""
    user = _get_managed_user_or_404(db, current_admin.id, user_id)
    if permanent:
        db.query(models.QuizAttempt).filter(models.QuizAttempt.user_id == user.id).delete()
        db.query(models.SessionQuiz).filter(models.SessionQuiz.user_id == user.id).delete()
        db.query(models.CourseEnrollment).filter(models.CourseEnrollment.user_id == user.id).delete()
        db.query(models.CourseRating).filter(models.CourseRating.user_id == user.id).delete()
        db.delete(user)
        db.commit()
        return {"status": "deleted", "user_id": user_id}

    user.admin_id = None
    db.commit()
    return {"status": "unlinked", "user_id": user_id}


@router.get("/users/{user_id}/detail")
def get_admin_user_detail(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """
    Deep-dive analytics for a managed user:
    profile, personality & cognitive analysis, activity & growth curve,
    courses progress, quiz history, knowledge mastery, and insights.
    """
    user = _get_managed_user_or_404(db, current_admin.id, user_id)

    managed_users = db.query(models.User).filter(models.User.admin_id == current_admin.id).all()
    board = build_leaderboard(db, managed_users)
    summary = next((e for e in board if e["user_id"] == user.id), compute_user_score_summary(db, user))

    # Bio & cognitive profile
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user.id).first()
    profile_data = None
    cognitive_profile = None
    knowledge_nodes = []

    if profile:
        profile_data = {
            "name": profile.name or user.username,
            "age": profile.age,
            "education_level": profile.education_level,
            "department": profile.department,
            "background_experience": profile.background_experience,
            "primary_goals": profile.primary_goals,
            "additional_info": profile.additional_info,
            "created_at": profile.created_at.isoformat() if profile.created_at else None,
        }
        if profile.cognitive_profile:
            cp = profile.cognitive_profile
            def _load_json(raw, fallback):
                try:
                    return json.loads(raw) if raw else fallback
                except Exception:
                    return fallback

            cognitive_profile = {
                "global_learning_velocity": cp.global_learning_velocity,
                "cognitive_data": _load_json(cp.cognitive_data_json, {}),
                "learning_style_summary": cp.learning_style_summary or "",
                "personality_summary": cp.personality_summary or "",
                "strength_areas": _load_json(cp.strength_areas_json, []),
                "interests": _load_json(cp.interests_json, []),
                "recommended_topics": _load_json(cp.recommended_topics_json, []),
                "updated_at": cp.updated_at.isoformat() if cp.updated_at else None,
            }

        nodes = (
            db.query(models.KnowledgeNode)
            .filter(models.KnowledgeNode.user_id == profile.id)
            .order_by(models.KnowledgeNode.mastery_score.desc())
            .limit(30)
            .all()
        )
        for n in nodes:
            diff = "مقدماتی"
            try:
                dep = json.loads(n.dependencies_json) if n.dependencies_json else {}
                if isinstance(dep, dict):
                    diff = dep.get("difficulty_level", "مقدماتی")
            except Exception:
                pass
            knowledge_nodes.append({
                "concept": n.concept,
                "category": n.category,
                "mastery_score": round(float(n.mastery_score or 0.0), 2),
                "difficulty_level": diff,
            })

    # Courses progress
    user_courses = db.query(models.Course).filter(models.Course.user_id == user.id).all()
    course_title_map = {c.id: c.title for c in user_courses}
    item_title_map = {}
    courses_list = []
    for c in user_courses:
        items = c.items or []
        done = sum(1 for it in items if it.is_completed)
        total = len(items)
        study_min = sum(int(it.study_time or 0) for it in items) // 60
        for it in items:
            item_title_map[it.id] = it.title
        courses_list.append({
            "id": c.id,
            "title": c.title,
            "short_title": c.short_title,
            "level": c.level,
            "color": c.color or "purple",
            "completed_sessions": done,
            "total_sessions": total,
            "progress": round((done / total * 100), 1) if total else 0.0,
            "study_minutes": study_min,
            "is_assigned": c.assigned_by_admin_id == current_admin.id,
        })

    # 30-day activity curve for growth visualization
    start_30 = (date.today() - timedelta(days=29)).isoformat()
    daily_rows = db.query(models.DailyActivity).filter(
        models.DailyActivity.user_id == user.id,
        models.DailyActivity.date >= start_30,
    ).all()
    daily_map = {d.date: int(d.study_time or 0) // 60 for d in daily_rows}
    activity_30d = []
    for i in range(29, -1, -1):
        d_iso = (date.today() - timedelta(days=i)).isoformat()
        activity_30d.append({"date": d_iso, "minutes": daily_map.get(d_iso, 0)})

    # Recent quiz attempts
    attempts = (
        db.query(models.QuizAttempt)
        .filter(models.QuizAttempt.user_id == user.id)
        .order_by(models.QuizAttempt.id.desc())
        .limit(15)
        .all()
    )
    recent_quizzes = []
    for a in attempts:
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
            "course_title": course_title_map.get(a.course_id, "دوره"),
            "session_title": item_title_map.get(a.item_id, "جلسه"),
            "score_percent": a.score_percent,
            "correct_count": a.correct_count,
            "total_questions": a.total_questions,
            "passed": a.score_percent >= 70.0,
            "strong_concepts": strong,
            "weak_concepts": weak,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })

    # Recent insights
    insights = (
        db.query(models.KnowledgeInsight)
        .filter(models.KnowledgeInsight.user_id == user.id)
        .order_by(models.KnowledgeInsight.id.desc())
        .limit(5)
        .all()
    )
    insights_list = [
        {"id": ins.id, "content": ins.content, "created_at": ins.created_at}
        for ins in insights
    ]

    return {
        "summary": summary,
        "cohort_size": len(board),
        "profile": profile_data,
        "cognitive_profile": cognitive_profile,
        "knowledge_nodes": knowledge_nodes,
        "courses": courses_list,
        "activity_30d": activity_30d,
        "recent_quizzes": recent_quizzes,
        "insights": insights_list,
        "exercise_stats": get_user_exercise_stats(db, user.id),
    }


@router.get("/leaderboard")
def get_admin_leaderboard(
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Returns the ranked leaderboard of all users managed by this admin."""
    managed_users = db.query(models.User).filter(models.User.admin_id == current_admin.id).all()
    return {
        "organization_name": current_admin.organization_name or current_admin.username,
        "leaderboard": build_leaderboard(db, managed_users),
    }


@router.get("/courses")
def list_admin_courses(
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Lists all courses created by this admin along with assignment stats across managed users."""
    admin_courses = db.query(models.Course).filter(models.Course.user_id == current_admin.id).all()
    managed_ids = {
        u.id for u in db.query(models.User).filter(models.User.admin_id == current_admin.id).all()
    }

    assigned_rows = db.query(models.Course).filter(
        models.Course.assigned_by_admin_id == current_admin.id
    ).all()
    assigned_map = {}
    for row in assigned_rows:
        if row.source_course_id and row.user_id in managed_ids:
            assigned_map.setdefault(row.source_course_id, set()).add(row.user_id)

    result = []
    for c in admin_courses:
        assigned_uids = list(assigned_map.get(c.id, set()))
        result.append({
            "id": c.id,
            "title": c.title,
            "short_title": c.short_title,
            "description": c.course_description or c.description,
            "level": c.level,
            "sessions": len(c.items or []),
            "total_estimated_hours": c.total_estimated_hours or c.hours,
            "color": c.color or "purple",
            "cover_image": c.cover_image,
            "source_course_id": c.source_course_id,
            "assigned_user_ids": assigned_uids,
            "assigned_count": len(assigned_uids),
        })
    return result


@router.post("/courses/import-global/{course_id}")
def import_global_course_for_admin(
    course_id: int,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Imports a globally-published course into the admin's own special courses library
    so it can be assigned to any or all managed users."""
    source = db.query(models.Course).filter(
        models.Course.id == course_id,
        models.Course.is_published == True,
    ).first()
    if not source:
        raise HTTPException(status_code=404, detail="دوره عمومی مورد نظر یافت نشد")

    # Already owned by this admin
    if source.user_id == current_admin.id:
        return {"id": source.id, "title": source.title, "already_imported": True}

    # Check if already imported into this admin's library
    existing = db.query(models.Course).filter(
        models.Course.user_id == current_admin.id,
        models.Course.source_course_id == source.id,
    ).first()
    if existing:
        return {"id": existing.id, "title": existing.title, "already_imported": True}

    cloned = _clone_course_for_user(db, source, current_admin.id, current_admin.id)
    cloned.assigned_by_admin_id = None  # Owned by admin as a template, not an assignment to self
    db.commit()
    db.refresh(cloned)
    logger.log_success(f"Admin {current_admin.username} imported global course {source.id} as course {cloned.id}")
    return {"id": cloned.id, "title": cloned.title, "already_imported": False}


@router.post("/courses/assign")
def assign_course_to_users(
    req: AdminAssignCourseRequest,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
):
    """Assigns one of the admin's courses (or a globally-published course) to selected managed users."""
    source = db.query(models.Course).filter(
        models.Course.id == req.course_id,
        (models.Course.user_id == current_admin.id) | (models.Course.is_published == True),
    ).first()
    if not source:
        raise HTTPException(status_code=404, detail="دوره مورد نظر یافت نشد")

    managed_query = db.query(models.User).filter(models.User.admin_id == current_admin.id)
    if req.assign_to_all:
        targets = managed_query.all()
    else:
        if not req.user_ids:
            raise HTTPException(status_code=400, detail="حداقل یک کاربر را انتخاب کنید")
        targets = managed_query.filter(models.User.id.in_(req.user_ids)).all()

    if not targets:
        raise HTTPException(status_code=400, detail="کاربر معتبری برای تخصیص دوره یافت نشد")

    assigned_user_ids = []
    skipped_count = 0

    for target in targets:
        already = db.query(models.Course).filter(
            models.Course.user_id == target.id,
            models.Course.source_course_id == source.id,
            models.Course.assigned_by_admin_id == current_admin.id,
        ).first()
        if already:
            skipped_count += 1
            continue
        _clone_course_for_user(db, source, target.id, current_admin.id)
        assigned_user_ids.append(target.id)

    db.commit()
    logger.log_success(
        f"Admin {current_admin.username} assigned course {source.id} to {len(assigned_user_ids)} users (skipped {skipped_count})"
    )
    return {
        "assigned_count": len(assigned_user_ids),
        "skipped_count": skipped_count,
        "assigned_user_ids": assigned_user_ids,
    }
