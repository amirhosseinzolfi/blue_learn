import json
import datetime
import os
from typing import List
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app import models, database
from app.config import settings as app_settings
from app.logger import logger
from app.schemas import QuizSubmitRequest
from app.services import agent_service
from app.services.profile_service import run_profiling_background_task
from app.services.settings_service import resolve_user_ai_config, build_learner_personalization_context
from app.services.quiz_gate_service import ensure_item_unlocked, QUIZ_PASS_SCORE
from app.api.endpoints.auth import get_current_user

router = APIRouter()


def _sanitize_questions_for_client(questions: List[dict]) -> List[dict]:
    """Strips correct_index and explanation before sending an unanswered quiz to the client."""
    return [
        {
            "id": q.get("id", idx + 1),
            "question": q.get("question", ""),
            "options": q.get("options", []),
            "concept": q.get("concept", ""),
            "difficulty": q.get("difficulty", "متوسط"),
        }
        for idx, q in enumerate(questions)
    ]


def _get_item_quiz_summary(db: Session, user_id: int, item_id: int) -> dict:
    attempts = (
        db.query(models.QuizAttempt)
        .filter(
            models.QuizAttempt.user_id == user_id,
            models.QuizAttempt.item_id == item_id,
        )
        .order_by(models.QuizAttempt.id.desc())
        .all()
    )
    scores = [a.score_percent for a in attempts]
    return {
        "attempts_count": len(attempts),
        "best_score": max(scores) if scores else None,
        "latest_score": scores[0] if scores else None,
        "attempts": attempts,
    }


@router.post("/items/{item_id}/quiz/generate")
def generate_item_quiz(
    item_id: int,
    regenerate: bool = False,
    num_questions: int = 5,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Generates (or returns cached) 5-question multiple-choice quiz for a session.
    Uses the user's DB API key & content_model first, falling back to .env defaults.
    """
    item = db.query(models.OutlineItem).filter(models.OutlineItem.id == item_id).first()
    if not item or not item.course or item.course.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="جلسه مورد نظر یافت نشد.")

    ensure_item_unlocked(db, current_user.id, item)

    if not item.content or not item.content.strip():
        raise HTTPException(
            status_code=400,
            detail="ابتدا باید محتوای این جلسه تولید شود تا امکان ساخت آزمون وجود داشته باشد.",
        )

    num_questions = max(3, min(10, int(num_questions or 5)))

    quiz = None
    if not regenerate:
        candidate = (
            db.query(models.SessionQuiz)
            .filter(
                models.SessionQuiz.user_id == current_user.id,
                models.SessionQuiz.item_id == item.id,
            )
            .order_by(models.SessionQuiz.id.desc())
            .first()
        )
        if candidate:
            # Never allow retaking a quiz that was already submitted; auto-generate fresh questions instead.
            already_attempted = (
                db.query(models.QuizAttempt.id)
                .filter(
                    models.QuizAttempt.user_id == current_user.id,
                    models.QuizAttempt.quiz_id == candidate.id,
                )
                .first()
                is not None
            )
            if not already_attempted:
                quiz = candidate

    if quiz:
        try:
            questions = json.loads(quiz.questions_json)
        except Exception:
            questions = []
        if not questions:
            quiz = None

    if not quiz:
        # Collect previous question texts for this session so the AI avoids repeating them
        previous_questions: List[str] = []
        past_quizzes = (
            db.query(models.SessionQuiz)
            .filter(
                models.SessionQuiz.user_id == current_user.id,
                models.SessionQuiz.item_id == item.id,
            )
            .order_by(models.SessionQuiz.id.desc())
            .limit(3)
            .all()
        )
        for pq in past_quizzes:
            try:
                for q_obj in json.loads(pq.questions_json or "[]"):
                    q_txt = (q_obj.get("question") or "").strip()
                    if q_txt and q_txt not in previous_questions:
                        previous_questions.append(q_txt)
            except Exception:
                pass

        try:
            learning_objectives = json.loads(item.learning_objectives) if item.learning_objectives else []
        except Exception:
            learning_objectives = []
        try:
            key_concepts = json.loads(item.key_concepts) if item.key_concepts else []
        except Exception:
            key_concepts = []

        ai_cfg = resolve_user_ai_config(db, current_user.id)
        user_context = build_learner_personalization_context(
            db,
            current_user.id,
            course_id=item.course_id,
            item_id=item.id,
        )
        quiz_model = (
            os.getenv("AVALAI_QUIZ_MODEL")
            or app_settings.avalai_quiz_model
            or "gemini-flash-lite-latest"
        ).strip()
        try:
            questions = agent_service.generate_session_quiz(
                course_title=item.course.title,
                session_title=item.title,
                session_content=item.content,
                learning_objectives=learning_objectives,
                key_concepts=key_concepts,
                num_questions=num_questions,
                previous_questions=previous_questions,
                user_context=user_context,
                api_key=ai_cfg["api_key"],
                quiz_model=quiz_model,
            )
        except ValueError as ve:
            raise HTTPException(status_code=400, detail=str(ve))
        except Exception as exc:
            logger.log_error(f"Quiz generation failed for item {item_id}: {str(exc)}")
            raise HTTPException(status_code=500, detail=f"خطا در تولید سوالات آزمون: {str(exc)}")

        quiz = models.SessionQuiz(
            user_id=current_user.id,
            course_id=item.course_id,
            item_id=item.id,
            questions_json=json.dumps(questions, ensure_ascii=False),
        )
        db.add(quiz)
        db.commit()
        db.refresh(quiz)

    summary = _get_item_quiz_summary(db, current_user.id, item.id)

    return {
        "quiz_id": quiz.id,
        "item_id": item.id,
        "course_id": item.course_id,
        "course_title": item.course.title,
        "session_title": item.title,
        "questions": _sanitize_questions_for_client(questions),
        "best_score": summary["best_score"],
        "latest_score": summary["latest_score"],
        "attempts_count": summary["attempts_count"],
        "created_at": quiz.created_at.isoformat() if quiz.created_at else None,
    }


@router.post("/items/{item_id}/quiz/submit")
def submit_item_quiz(
    item_id: int,
    payload: QuizSubmitRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Grades the user's quiz submission, stores the attempt in DB, logs a learning event,
    updates concept test timestamps, and triggers the cognitive profiler background task.
    """
    item = db.query(models.OutlineItem).filter(models.OutlineItem.id == item_id).first()
    if not item or not item.course or item.course.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="جلسه مورد نظر یافت نشد.")

    ensure_item_unlocked(db, current_user.id, item)

    quiz = (
        db.query(models.SessionQuiz)
        .filter(
            models.SessionQuiz.id == payload.quiz_id,
            models.SessionQuiz.user_id == current_user.id,
            models.SessionQuiz.item_id == item.id,
        )
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=404, detail="آزمون مورد نظر یافت نشد.")

    duplicate_attempt = (
        db.query(models.QuizAttempt.id)
        .filter(
            models.QuizAttempt.user_id == current_user.id,
            models.QuizAttempt.quiz_id == quiz.id,
        )
        .first()
        is not None
    )
    if duplicate_attempt:
        raise HTTPException(
            status_code=400,
            detail="این آزمون قبلاً ثبت شده است و امکان تکرار روی همان سوالات وجود ندارد. لطفاً ۵ سوال جدید دریافت کنید.",
        )

    try:
        questions = json.loads(quiz.questions_json)
    except Exception:
        raise HTTPException(status_code=500, detail="ساختار سوالات آزمون نامعتبر است.")

    total_questions = len(questions)
    if total_questions == 0:
        raise HTTPException(status_code=400, detail="این آزمون سوالی ندارد.")

    answers = list(payload.answers or [])
    while len(answers) < total_questions:
        answers.append(-1)
    answers = answers[:total_questions]

    correct_count = 0
    strong_concepts: List[str] = []
    weak_concepts: List[str] = []
    detailed_results: List[dict] = []
    missed_summaries: List[str] = []

    for idx, q in enumerate(questions):
        selected = answers[idx]
        correct_idx = q.get("correct_index", 0)
        is_correct = isinstance(selected, int) and selected == correct_idx
        concept = (q.get("concept") or item.title).strip()
        options = q.get("options", [])

        if is_correct:
            correct_count += 1
            if concept and concept not in strong_concepts:
                strong_concepts.append(concept)
        else:
            if concept and concept not in weak_concepts:
                weak_concepts.append(concept)
            correct_text = options[correct_idx] if 0 <= correct_idx < len(options) else ""
            missed_summaries.append(f"'{concept}': {q.get('question', '')} (پاسخ صحیح: {correct_text})")

        detailed_results.append({
            "id": q.get("id", idx + 1),
            "question": q.get("question", ""),
            "options": options,
            "selected_index": selected,
            "correct_index": correct_idx,
            "is_correct": is_correct,
            "explanation": q.get("explanation", ""),
            "concept": concept,
            "difficulty": q.get("difficulty", "متوسط"),
        })

    score_percent = round((correct_count / total_questions) * 100.0, 1)

    attempt = models.QuizAttempt(
        user_id=current_user.id,
        course_id=item.course_id,
        item_id=item.id,
        quiz_id=quiz.id,
        answers_json=json.dumps(answers),
        correct_count=correct_count,
        total_questions=total_questions,
        score_percent=score_percent,
        strong_concepts_json=json.dumps(strong_concepts, ensure_ascii=False),
        weak_concepts_json=json.dumps(weak_concepts, ensure_ascii=False),
    )
    db.add(attempt)

    # Record learning event so the Cognitive Profiler & Knowledge Graph reflect this quiz score
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not user_profile:
        user_profile = models.UserProfile(user_id=current_user.id, name=current_user.username, primary_goals="یادگیری و توسعه فردی")
        db.add(user_profile)
        db.flush()

    now_utc = datetime.datetime.utcnow()
    passed_now = score_percent >= QUIZ_PASS_SCORE

    if passed_now:
        # Update last_tested timestamp on matching concepts only when exam is passed
        tested_concepts = set(strong_concepts + weak_concepts)
        if tested_concepts:
            existing_nodes = db.query(models.KnowledgeNode).filter(models.KnowledgeNode.user_id == user_profile.id).all()
            for node in existing_nodes:
                if node.concept in tested_concepts:
                    node.last_tested = now_utc

        strong_str = "، ".join(strong_concepts) if strong_concepts else "ندارد"
        weak_str = "، ".join(weak_concepts) if weak_concepts else "ندارد"
        missed_detail = " | ".join(missed_summaries[:3]) if missed_summaries else "هیچ پاسخ اشتباهی نداشت."

        event = models.LearningEventLog(
            user_id=user_profile.id,
            event_type="quiz_completed",
            course_title=item.course.title,
            session_title=item.title,
            study_duration_seconds=item.study_time or 0,
            raw_interaction_text=(
                f"کاربر آزمون تستی جلسه '{item.title}' از دوره '{item.course.title}' را با نمره {score_percent}% "
                f"({correct_count} از {total_questions} پاسخ صحیح) با موفقیت قبول شد. "
                f"مفاهیم مسلط (پاسخ درست): [{strong_str}] | "
                f"مفاهیم نیازمند تمرین (پاسخ غلط): [{weak_str}] | "
                f"جزئیات اشتباهات: {missed_detail}"
            ),
            is_profiled=False,
        )
        db.add(event)

        # Mark session as completed only upon passing the quiz (>= 70%)
        if not item.is_completed:
            item.is_completed = True
            item.completed_at = datetime.datetime.now().isoformat()

    db.commit()
    db.refresh(attempt)

    if passed_now:
        # Trigger cognitive profiler only when the user passes the exam
        background_tasks.add_task(run_profiling_background_task, current_user.id)
        logger.log_success(
            f"Quiz passed by user {current_user.id} for item {item.id}: {score_percent}% ({correct_count}/{total_questions}). Session completed & cognitive profiler queued."
        )
    else:
        logger.log_info(
            f"Quiz failed by user {current_user.id} for item {item.id}: {score_percent}% ({correct_count}/{total_questions}). Session NOT completed and profiler NOT queued."
        )

    summary = _get_item_quiz_summary(db, current_user.id, item.id)
    passed_ever = (summary["best_score"] is not None and summary["best_score"] >= QUIZ_PASS_SCORE)

    # Identify next session if this quiz pass unlocked it
    unlocked_next_item_id = None
    unlocked_next_item_title = None
    if passed_ever and item.course:
        ordered_course_items = sorted(item.course.items, key=lambda x: (x.order if x.order is not None else 0, x.id))
        for idx, it in enumerate(ordered_course_items):
            if it.id == item.id and idx + 1 < len(ordered_course_items):
                unlocked_next_item_id = ordered_course_items[idx + 1].id
                unlocked_next_item_title = ordered_course_items[idx + 1].title
                break

    return {
        "attempt_id": attempt.id,
        "quiz_id": quiz.id,
        "item_id": item.id,
        "course_id": item.course_id,
        "correct_count": correct_count,
        "total_questions": total_questions,
        "score_percent": score_percent,
        "passed": passed_now,
        "quiz_passed": passed_ever,
        "is_completed": bool(item.is_completed),
        "pass_threshold": QUIZ_PASS_SCORE,
        "unlocked_next_item_id": unlocked_next_item_id,
        "unlocked_next_item_title": unlocked_next_item_title,
        "strong_concepts": strong_concepts,
        "weak_concepts": weak_concepts,
        "results": detailed_results,
        "best_score": summary["best_score"],
        "attempts_count": summary["attempts_count"],
        "created_at": attempt.created_at.isoformat() if attempt.created_at else None,
    }


@router.get("/items/{item_id}/quiz/history")
def get_item_quiz_history(
    item_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Returns the user's quiz attempt history and best score for a single session."""
    item = db.query(models.OutlineItem).filter(models.OutlineItem.id == item_id).first()
    if not item or not item.course or item.course.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="جلسه مورد نظر یافت نشد.")

    summary = _get_item_quiz_summary(db, current_user.id, item.id)
    has_cached = (
        db.query(models.SessionQuiz.id)
        .filter(
            models.SessionQuiz.user_id == current_user.id,
            models.SessionQuiz.item_id == item.id,
        )
        .first()
        is not None
    )

    attempts_out = []
    for a in summary["attempts"][:10]:
        try:
            strong = json.loads(a.strong_concepts_json) if a.strong_concepts_json else []
        except Exception:
            strong = []
        try:
            weak = json.loads(a.weak_concepts_json) if a.weak_concepts_json else []
        except Exception:
            weak = []
        attempts_out.append({
            "id": a.id,
            "score_percent": a.score_percent,
            "correct_count": a.correct_count,
            "total_questions": a.total_questions,
            "strong_concepts": strong,
            "weak_concepts": weak,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })

    return {
        "item_id": item.id,
        "has_cached_quiz": has_cached,
        "best_score": summary["best_score"],
        "latest_score": summary["latest_score"],
        "attempts_count": summary["attempts_count"],
        "attempts": attempts_out,
    }
