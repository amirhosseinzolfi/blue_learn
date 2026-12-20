import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app import models, database
from app.logger import logger
from app.schemas import ChatRequest, ChatHistoryResponse, CoachChatRequest
from app.services import agent_service, vector_service
from app.api.endpoints.auth import get_current_user

router = APIRouter()

@router.post("/chat/course-generator")
def chat_course_generator_endpoint(
    request: ChatRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Receives chat requirements diagnostic turns and returns structured outlining guidelines."""
    logger.log_info("API Endpoint: /chat/course-generator hit")
    
    user_settings = db.query(models.UserSettings).filter(models.UserSettings.user_id == current_user.id).first()
    user_info = ""
    user_api_key = None
    user_content_model = None
    user_coach_model = None
    user_knowledge_model = None
    user_image_model = None
    user_image_api_key = None
    user_auto_covers = False
    if user_settings:
        user_info = f"Name: {user_settings.name or 'N/A'}\nAge: {user_settings.age or 'N/A'}\nEducation: {user_settings.education or 'N/A'}\nExperience: {user_settings.background_experience or 'N/A'}\nAdditional Info: {user_settings.additional_info or 'N/A'}"
        user_api_key = user_settings.gemini_api_key
        user_content_model = user_settings.content_model
        user_coach_model = user_settings.coach_model
        user_knowledge_model = user_settings.knowledge_model
        user_image_model = user_settings.image_model
        user_image_api_key = user_settings.image_api_key
        user_auto_covers = bool(user_settings.auto_generate_covers)
        
    messages = [
        {
            "role": msg.role,
            "content": msg.content,
            "images": msg.images,
            "audio": msg.audio
        }
        for msg in request.messages
    ]
    result = agent_service.chat_course_generator(
        messages=messages,
        user_info=user_info,
        level=request.level,
        duration_sessions=request.duration_sessions,
        learning_style=request.learning_style,
        conversation_summary=request.conversation_summary,
        profile=request.profile,
        api_key=user_api_key,
        content_model=user_content_model,
        coach_model=user_coach_model
    )
    return result

@router.get("/courses/{course_id}/chat-history", response_model=List[ChatHistoryResponse])
def get_course_chat_history(
    course_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Retrieves all chat transcripts logged for a specific course."""
    course = db.query(models.Course).filter(
        models.Course.id == course_id,
        models.Course.user_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    history = db.query(models.CourseChatMessage).filter(models.CourseChatMessage.course_id == course_id).order_by(models.CourseChatMessage.id).all()
    return [{"role": msg.role, "content": msg.content} for msg in history]

def run_post_stream_db_sync(
    course_id: int,
    assistant_content: str,
    captured_api_key: Optional[str],
    captured_coach_model: Optional[str]
):
    """Saves the assistant's response to the DB and handles progressive background history summarization."""
    db_session = database.SessionLocal()
    try:
        course_db = db_session.query(models.Course).filter(models.Course.id == course_id).first()
        if not course_db:
            return
            
        assistant_msg = models.CourseChatMessage(
            course_id=course_db.id,
            role="assistant",
            content=assistant_content
        )
        db_session.add(assistant_msg)
        db_session.commit()

        # Check if we need to summarize older messages
        unsummarized_msgs = db_session.query(models.CourseChatMessage).filter(
            models.CourseChatMessage.course_id == course_db.id,
            models.CourseChatMessage.is_summarized == False
        ).order_by(models.CourseChatMessage.id).all()
        
        if len(unsummarized_msgs) > 10:
            msgs_to_summarize = unsummarized_msgs[:-6]
            messages_dict_to_summarize = [{"role": msg.role, "content": msg.content} for msg in msgs_to_summarize]
            
            logger.log_info(f"Triggering background summarization for {len(msgs_to_summarize)} old messages...")
            new_summary = agent_service.generate_history_summary(
                messages_dict_to_summarize,
                course_db.chat_summary,
                api_key=captured_api_key,
                coach_model=captured_coach_model
            )
            course_db.chat_summary = new_summary
            
            for msg in msgs_to_summarize:
                msg.is_summarized = True
                
            db_session.commit()
            logger.log_success(f"History summarization complete. New summary saved for course {course_db.id}")
    except Exception as ex:
        logger.log_error(f"Error during background database sync: {str(ex)}")
    finally:
        db_session.close()

@router.post("/chat/coach")
def chat_coach_endpoint(
    request: CoachChatRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Connects to the AI streaming coach.
    1. Saves user inputs to the database.
    2. Performs semantic retrieval across past event logs using Fallback Embeddings.
    3. Streams response chunks to client continuously.
    4. Triggers background tasks to save AI replies and summarize old history once stream concludes.
    """
    logger.log_info(f"API Endpoint: /chat/coach hit for course {request.course_id}, item {request.item_id}")
    course = db.query(models.Course).filter(
        models.Course.id == request.course_id,
        models.Course.user_id == current_user.id
    ).first()
    item = db.query(models.OutlineItem).filter(models.OutlineItem.id == request.item_id).first()
    
    if not course or not item or item.course_id != course.id:
        raise HTTPException(status_code=404, detail="Course or Item not found")
        
    user_input = (request.message or "").strip()
    if not user_input and request.messages:
        user_input = (request.messages[-1].content or "").strip()

    if not user_input:
        media_labels = []
        if request.images:
            media_labels.append("تصویر")
        if request.audio:
            media_labels.append("پیام صوتی")
        user_input = f"[{' و '.join(media_labels)} ارسال شد]" if media_labels else ""
        
    # Save user message to database
    user_msg = models.CourseChatMessage(course_id=course.id, role="user", content=user_input or "")
    db.add(user_msg)
    
    # Log Learning Event
    user_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if user_profile:
        event_type = f"smart_coach_{request.action}" if request.action else "smart_coach_interaction"
        event = models.LearningEventLog(
            user_id=user_profile.id,
            event_type=event_type,
            course_title=course.title,
            session_title=item.title,
            raw_interaction_text=f"User asked ({request.action or 'chat'}): {user_input}"
        )
        db.add(event)
        
    db.commit()

    # Aggregate sliding window of history for LLM context (fetch only last 12 unsummarized messages)
    history_msgs = db.query(models.CourseChatMessage).filter(
        models.CourseChatMessage.course_id == course.id,
        models.CourseChatMessage.is_summarized == False
    ).order_by(models.CourseChatMessage.id.desc()).limit(12).all()
    history_msgs.reverse()
    messages_dict = [{"role": msg.role, "content": msg.content} for msg in history_msgs]

    outline_titles = [i.title for i in sorted(course.items, key=lambda x: x.order)]
    
    user_settings = db.query(models.UserSettings).filter(models.UserSettings.user_id == current_user.id).first()
    user_info = ""
    user_api_key = None
    user_content_model = None
    user_coach_model = None
    user_knowledge_model = None
    user_image_model = None
    user_image_api_key = None
    user_auto_covers = False
    if user_settings:
        user_info = f"Name: {user_settings.name or 'N/A'}\nAge: {user_settings.age or 'N/A'}\nEducation: {user_settings.education or 'N/A'}\nExperience: {user_settings.background_experience or 'N/A'}\nAdditional Info: {user_settings.additional_info or 'N/A'}"
        user_api_key = user_settings.gemini_api_key
        user_content_model = user_settings.content_model
        user_coach_model = user_settings.coach_model
        user_knowledge_model = user_settings.knowledge_model
        user_image_model = user_settings.image_model
        user_image_api_key = user_settings.image_api_key
        user_auto_covers = bool(user_settings.auto_generate_covers)
        
    # Build semantic memory vectors dynamically, scoped to current user profile
    semantic_memory_context = ""
    if user_profile and user_input:
        logs = db.query(models.LearningEventLog).filter(
            models.LearningEventLog.user_id == user_profile.id,
            models.LearningEventLog.vector_embedding_json != None
        ).all()
        logs_with_vectors = []
        for log in logs:
            try:
                logs_with_vectors.append({
                    "title": f"{log.course_title} - {log.session_title}",
                    "text": f"Event: {log.event_type} | Data: {log.raw_interaction_text or f'Studied for {log.study_duration_seconds}s'}",
                    "vector": json.loads(log.vector_embedding_json)
                })
            except Exception:
                pass
                
        if logs_with_vectors:
            semantic_memory_context = vector_service.semantic_search_logs(user_input, logs_with_vectors, google_api_key=user_api_key)

    # Compile course details and summarized outline context for coach
    try:
        learning_outcomes = json.loads(course.learning_outcomes) if course.learning_outcomes else []
    except Exception:
        learning_outcomes = []
        
    try:
        prerequisites = json.loads(course.prerequisites) if course.prerequisites else []
    except Exception:
        prerequisites = []

    detailed_outline = [
        {
            "chapter": i.chapter,
            "title": i.title,
            "order": i.order
        }
        for i in course.items
    ]

    # Build rich full-user profile context only when personalization action is requested
    personalization_context = None
    if request.action == "personalization":
        parts = []
        if user_settings:
            parts.append(
                f"- Name: {user_settings.name or current_user.username}\n"
                f"- Age: {user_settings.age or 'N/A'}\n"
                f"- Education/Job: {user_settings.education or 'N/A'}\n"
                f"- Background & Experience: {user_settings.background_experience or 'N/A'}\n"
                f"- Additional Notes: {user_settings.additional_info or 'N/A'}"
            )
        if user_profile:
            if user_profile.primary_goals:
                parts.append(f"- Primary Goals: {user_profile.primary_goals}")
            cp = user_profile.cognitive_profile
            if cp:
                def _safe_list(raw):
                    try:
                        return json.loads(raw) if raw else []
                    except Exception:
                        return []
                strengths = _safe_list(cp.strength_areas_json)
                interests = _safe_list(cp.interests_json)
                parts.append(
                    f"- Learning Style: {cp.learning_style_summary or 'N/A'}\n"
                    f"- Learner Personality: {cp.personality_summary or 'N/A'}\n"
                    f"- Strength Areas: {', '.join(strengths) if strengths else 'N/A'}\n"
                    f"- Interests: {', '.join(interests) if interests else 'N/A'}"
                )
            top_nodes = (
                db.query(models.KnowledgeNode)
                .filter(models.KnowledgeNode.user_id == user_profile.id)
                .order_by(models.KnowledgeNode.mastery_score.desc())
                .limit(12)
                .all()
            )
            if top_nodes:
                nodes_str = ", ".join([f"{n.concept} ({int((n.mastery_score or 0) * 100)}%)" for n in top_nodes])
                parts.append(f"- Known Concepts (Knowledge Graph): {nodes_str}")
        personalization_context = "\n".join(parts) if parts else user_info

    # Initiate conversational generator stream
    generator = agent_service.chat_coach_stream(
        messages=messages_dict,
        course_title=course.title,
        course_description=course.description or "",
        outline_titles=outline_titles,
        current_session_title=item.title,
        current_session_content=item.content or "",
        chat_summary=course.chat_summary,
        user_info=user_info,
        semantic_memory_context=semantic_memory_context,
        detailed_outline=detailed_outline,
        course_level=course.level,
        course_goal=course.course_goal,
        learning_outcomes=learning_outcomes,
        prerequisites=prerequisites,
        target_user=course.target_user_summary,
        api_key=user_api_key,
        coach_model=user_coach_model,
        action=request.action,
        personalization_context=personalization_context,
        images=request.images,
        audio=request.audio
    )
    
    def stream_wrapper(captured_api_key=user_api_key, captured_coach_model=user_coach_model):
        full_response = ""
        for chunk in generator:
            if chunk:
                full_response += chunk
                yield chunk
            
        # Stream has fully finished. Queue the DB save and summarization to run in the background.
        background_tasks.add_task(
            run_post_stream_db_sync,
            course_id=course.id,
            assistant_content=full_response,
            captured_api_key=captured_api_key,
            captured_coach_model=captured_coach_model
        )

    return StreamingResponse(stream_wrapper(), media_type="text/plain")
