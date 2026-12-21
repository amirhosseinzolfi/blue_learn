from typing import Dict, List, Optional
from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models

QUIZ_PASS_SCORE = 70.0


def get_course_quiz_gate_map(
    db: Session,
    user_id: int,
    course_items: List[models.OutlineItem],
) -> Dict[int, dict]:
    """
    Computes sequential quiz-pass lock status for every OutlineItem in a course
    using a single aggregated query (no N+1 queries).

    Rules:
    - Session 0 (lowest order) is ALWAYS unlocked.
    - Session i (i > 0) is unlocked ONLY IF every preceding session 0..i-1 has
      at least one QuizAttempt by `user_id` with score_percent >= QUIZ_PASS_SCORE (70%).
    """
    if not course_items:
        return {}

    sorted_items = sorted(course_items, key=lambda x: (x.order if x.order is not None else 0, x.id))
    item_ids = [it.id for it in sorted_items]

    rows = (
        db.query(
            models.QuizAttempt.item_id,
            func.max(models.QuizAttempt.score_percent),
            func.count(models.QuizAttempt.id),
        )
        .filter(
            models.QuizAttempt.user_id == user_id,
            models.QuizAttempt.item_id.in_(item_ids),
        )
        .group_by(models.QuizAttempt.item_id)
        .all()
    )
    score_map = {
        row[0]: (float(row[1]) if row[1] is not None else None, int(row[2] or 0))
        for row in rows
    }

    gate_map: Dict[int, dict] = {}
    all_previous_passed = True
    blocking_item_id: Optional[int] = None
    blocking_item_title: Optional[str] = None

    for idx, it in enumerate(sorted_items):
        best_score, attempts_count = score_map.get(it.id, (None, 0))
        quiz_passed = best_score is not None and best_score >= QUIZ_PASS_SCORE
        is_locked = False if idx == 0 else (not all_previous_passed)

        gate_map[it.id] = {
            "best_quiz_score": round(best_score, 1) if best_score is not None else None,
            "quiz_attempts_count": attempts_count,
            "quiz_passed": quiz_passed,
            "is_locked": is_locked,
            "blocking_item_id": blocking_item_id if is_locked else None,
            "blocking_item_title": blocking_item_title if is_locked else None,
        }

        if all_previous_passed and not quiz_passed:
            all_previous_passed = False
            blocking_item_id = it.id
            blocking_item_title = it.title

    return gate_map


def ensure_item_unlocked(db: Session, user_id: int, item: models.OutlineItem) -> dict:
    """
    Verifies that `item` is unlocked for `user_id`.
    Raises HTTP 403 with a clear Persian message if a prior session's quiz has not been passed (>= 70%).
    """
    if not item or not item.course:
        raise HTTPException(status_code=404, detail="جلسه مورد نظر یافت نشد.")

    gate_map = get_course_quiz_gate_map(db, user_id, list(item.course.items))
    info = gate_map.get(item.id)
    if info and info["is_locked"]:
        blocker_title = info.get("blocking_item_title") or "جلسه قبلی"
        raise HTTPException(
            status_code=403,
            detail=(
                f"این جلسه قفل است. برای باز شدن آن، ابتدا باید در آزمون تستی جلسه «{blocker_title}» "
                f"حداقل نمره قبولی ({int(QUIZ_PASS_SCORE)}٪) کسب کنید."
            ),
        )
    return info or {
        "best_quiz_score": None,
        "quiz_attempts_count": 0,
        "quiz_passed": False,
        "is_locked": False,
    }
