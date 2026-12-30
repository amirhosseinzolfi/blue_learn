from pydantic import BaseModel, Field
from typing import Any, Dict, List, Optional
from app import prompts

# ==========================================
# 1. AI AGENTS & STRUCTURED OUTPUT SCHEMAS
# ==========================================

class OutlineItemSchema(BaseModel):
    """Syllabus session detail."""
    session_id: str = Field(description=prompts.OUTLINE_ITEM_SESSION_ID)
    title: str = Field(description=prompts.OUTLINE_ITEM_TITLE)
    description: str = Field(description=prompts.OUTLINE_ITEM_DESCRIPTION)
    learning_objectives: List[str] = Field(description=prompts.OUTLINE_ITEM_LEARNING_OBJECTIVES)
    key_concepts: List[str] = Field(description=prompts.OUTLINE_ITEM_KEY_CONCEPTS)


class OutlineChapterSchema(BaseModel):
    """Syllabus chapter mapping multiple sessions."""
    chapter_id: str = Field(description=prompts.OUTLINE_CHAPTER_ID)
    title: str = Field(description=prompts.OUTLINE_CHAPTER_TITLE)
    description: str = Field(description=prompts.OUTLINE_CHAPTER_DESCRIPTION)
    sessions: List[OutlineItemSchema] = Field(description=prompts.OUTLINE_CHAPTER_SESSIONS)


class CourseOutlineSchema(BaseModel):
    """Full course chapter mapping."""
    items: List[OutlineChapterSchema]


class CourseGenerationSchema(BaseModel):
    """Full details of a newly generated AI course curriculum."""
    title: str = Field(description=prompts.COURSE_GEN_TITLE)
    short_title: str = Field(description=prompts.COURSE_GEN_SHORT_TITLE)
    level: str = Field(description=prompts.COURSE_GEN_LEVEL)
    total_estimated_hours: int = Field(description=prompts.COURSE_GEN_HOURS)
    target_user_summary: str = Field(description=prompts.COURSE_GEN_USER_SUMMARY)
    course_goal: str = Field(description=prompts.COURSE_GEN_GOAL)
    course_description: str = Field(description=prompts.COURSE_GEN_DESCRIPTION)
    learning_outcomes: List[str] = Field(description=prompts.COURSE_GEN_OUTCOMES)
    prerequisites: List[str] = Field(description=prompts.COURSE_GEN_PREREQS)
    chapters: List[OutlineChapterSchema] = Field(description=prompts.COURSE_GEN_CHAPTERS)


class ChatAgentResponse(BaseModel):
    """Dynamic output determining chat diagnostic loop status."""
    is_complete: bool = Field(description=prompts.CHAT_RESPONSE_COMPLETE)
    chat_response: Optional[str] = Field(description=prompts.CHAT_RESPONSE_TEXT)
    course_data: Optional[CourseGenerationSchema] = Field(description=prompts.CHAT_RESPONSE_COURSE_DATA)
    conversation_summary: Optional[str] = None
    profile: Optional[dict] = None


class KnowledgeNodeUpdateSchema(BaseModel):
    """Representing updates to individual concepts inside user's master graph on full rebuild."""
    concept: str = Field(description=prompts.KNOWLEDGE_NODE_CONCEPT)
    category: str = Field(description=prompts.KNOWLEDGE_NODE_CATEGORY)
    mastery_score_delta: float = Field(description=prompts.KNOWLEDGE_NODE_MASTERY_SCORE)
    prerequisites: Optional[List[str]] = Field(default=[], description=prompts.KNOWLEDGE_NODE_PREREQS)
    difficulty_level: str = Field(default="مقدماتی", description=prompts.KNOWLEDGE_NODE_DIFFICULTY)
    key_terms: List[str] = Field(default=[], description=prompts.KNOWLEDGE_NODE_KEY_TERMS)


class ProfilerUpdateSchema(BaseModel):
    """Detailed structural response returned by the Cognitive Profiler Agent on full rebuild."""
    global_learning_velocity: float = Field(description=prompts.PROFILER_VELOCITY)
    ls_hands_on: float = Field(default=0.0, description=prompts.PROFILER_HANDS_ON)
    ls_visual: float = Field(default=0.0, description=prompts.PROFILER_VISUAL)
    ls_theoretical: float = Field(default=0.0, description=prompts.PROFILER_THEORETICAL)
    ls_self_directed: float = Field(default=0.0, description=prompts.PROFILER_SELF_DIRECTED)
    learning_style_summary: str = Field(default="", description=prompts.PROFILER_STYLE_SUMMARY)
    personality_summary: str = Field(default="", description=prompts.PROFILER_PERSONALITY_SUMMARY)
    strength_areas: List[str] = Field(default=[], description=prompts.PROFILER_STRENGTHS)
    interests: List[str] = Field(default=[], description=prompts.PROFILER_INTERESTS)
    recommended_topics: List[str] = Field(default=[], description=prompts.PROFILER_RECOMMENDATIONS)
    updated_knowledge_nodes: List[KnowledgeNodeUpdateSchema] = Field(description=prompts.PROFILER_NODES)


class IncrementalKnowledgeNodeSchema(BaseModel):
    """Representing an incremental addition or refinement to a concept node on incremental sync."""
    concept: str = Field(description=prompts.INCREMENTAL_NODE_CONCEPT)
    category: str = Field(description=prompts.INCREMENTAL_NODE_CATEGORY)
    action: str = Field(description=prompts.INCREMENTAL_NODE_ACTION)
    mastery_score_delta: float = Field(default=0.0, description=prompts.INCREMENTAL_NODE_MASTERY)
    prerequisites: Optional[List[str]] = Field(default=[], description=prompts.INCREMENTAL_NODE_PREREQS)
    difficulty_level: str = Field(default="مقدماتی", description=prompts.INCREMENTAL_NODE_DIFFICULTY)
    key_terms: List[str] = Field(default=[], description=prompts.INCREMENTAL_NODE_KEY_TERMS)


class IncrementalProfilerUpdateSchema(BaseModel):
    """Sleek, lightweight schema returned by the Incremental Profiler Agent for delta updates on incremental sync."""
    should_update_cognitive_profile: bool = Field(description=prompts.INCREMENTAL_PROFILER_SHOULD_UPDATE)
    global_learning_velocity: Optional[float] = Field(default=None, description=prompts.INCREMENTAL_PROFILER_VELOCITY)
    learning_style_summary_update: Optional[str] = Field(default=None, description=prompts.INCREMENTAL_PROFILER_STYLE_SUMMARY)
    personality_summary_update: Optional[str] = Field(default=None, description=prompts.INCREMENTAL_PROFILER_PERSONALITY_SUMMARY)
    strength_areas: Optional[List[str]] = Field(default=None, description=prompts.INCREMENTAL_PROFILER_STRENGTHS)
    interests: Optional[List[str]] = Field(default=None, description=prompts.INCREMENTAL_PROFILER_INTERESTS)
    recommended_topics: Optional[List[str]] = Field(default=None, description=prompts.INCREMENTAL_PROFILER_RECOMMENDATIONS)
    updated_knowledge_nodes: List[IncrementalKnowledgeNodeSchema] = Field(default=[], description=prompts.INCREMENTAL_PROFILER_NODES)


class QuizQuestionSchema(BaseModel):
    """Single multiple-choice question generated for a lesson."""
    question: str = Field(description=prompts.QUIZ_QUESTION_TEXT)
    options: List[str] = Field(description=prompts.QUIZ_QUESTION_OPTIONS)
    correct_index: int = Field(description=prompts.QUIZ_QUESTION_CORRECT_INDEX)
    explanation: str = Field(description=prompts.QUIZ_QUESTION_EXPLANATION)
    concept: str = Field(default="", description=prompts.QUIZ_QUESTION_CONCEPT)
    difficulty: str = Field(default="متوسط", description=prompts.QUIZ_QUESTION_DIFFICULTY)


class SessionQuizSchema(BaseModel):
    """Structured output for an AI-generated session multiple-choice quiz."""
    questions: List[QuizQuestionSchema] = Field(description=prompts.QUIZ_QUESTIONS_LIST)


class SourceOutlineItemSchema(BaseModel):
    """Syllabus session derived from user-provided source chunks."""
    session_id: str = Field(description=prompts.OUTLINE_ITEM_SESSION_ID)
    title: str = Field(description=prompts.OUTLINE_ITEM_TITLE)
    description: str = Field(description=prompts.OUTLINE_ITEM_DESCRIPTION)
    learning_objectives: List[str] = Field(description=prompts.OUTLINE_ITEM_LEARNING_OBJECTIVES)
    key_concepts: List[str] = Field(description=prompts.OUTLINE_ITEM_KEY_CONCEPTS)
    source_chunk_indices: List[int] = Field(
        default=[],
        description="List of 0-based integer chunk indices (from [CHUNK_i] tags in the source) that this session covers."
    )


class SourceOutlineChapterSchema(BaseModel):
    """Syllabus chapter derived from user-provided source material."""
    chapter_id: str = Field(description=prompts.OUTLINE_CHAPTER_ID)
    title: str = Field(description=prompts.OUTLINE_CHAPTER_TITLE)
    description: str = Field(description=prompts.OUTLINE_CHAPTER_DESCRIPTION)
    sessions: List[SourceOutlineItemSchema] = Field(description=prompts.OUTLINE_CHAPTER_SESSIONS)


class SourceCourseGenerationSchema(BaseModel):
    """Full course curriculum generated strictly from user-provided source material."""
    title: str = Field(description=prompts.COURSE_GEN_TITLE)
    short_title: str = Field(description=prompts.COURSE_GEN_SHORT_TITLE)
    level: str = Field(description=prompts.COURSE_GEN_LEVEL)
    total_estimated_hours: int = Field(description=prompts.COURSE_GEN_HOURS)
    target_user_summary: str = Field(description=prompts.COURSE_GEN_USER_SUMMARY)
    course_goal: str = Field(description=prompts.COURSE_GEN_GOAL)
    course_description: str = Field(description=prompts.COURSE_GEN_DESCRIPTION)
    learning_outcomes: List[str] = Field(description=prompts.COURSE_GEN_OUTCOMES)
    prerequisites: List[str] = Field(description=prompts.COURSE_GEN_PREREQS)
    chapters: List[SourceOutlineChapterSchema] = Field(description=prompts.COURSE_GEN_CHAPTERS)


# ==========================================
# 2. HTTP ENDPOINTS INPUTS / OUTPUTS
# ==========================================

class SettingsSchema(BaseModel):
    """API payload for updating local client settings."""
    # API keys
    google_api_key: Optional[str] = None
    image_api_key: Optional[str] = None
    # Per-user model names
    content_model: Optional[str] = None
    coach_model: Optional[str] = None
    knowledge_model: Optional[str] = None
    image_model: Optional[str] = None
    # Feature flags
    auto_generate_covers: Optional[bool] = None
    # Profile fields
    name: Optional[str] = None
    age: Optional[str] = None
    education: Optional[str] = None
    department: Optional[str] = None
    background_experience: Optional[str] = None
    primary_goals: Optional[str] = None
    interests: Optional[str] = None
    additional_info: Optional[str] = None
    avatar_url: Optional[str] = None
    admin_id: Optional[int] = None
    admin_username: Optional[str] = None


class SessionMediaCreate(BaseModel):
    """Media item payload attached to a session during course creation/editing."""
    media_type: str = "image"  # image | video | embed
    title: Optional[str] = None
    caption: Optional[str] = None
    url: str
    original_url: Optional[str] = None
    position: str = "top"  # top | bottom


class SessionMediaOut(BaseModel):
    """API serialization schema for SessionMedia."""
    id: int
    course_id: int
    item_id: int
    media_type: str
    title: Optional[str] = None
    caption: Optional[str] = None
    url: str
    original_url: Optional[str] = None
    position: str = "top"
    order: int = 0

    class Config:
        from_attributes = True


class SessionMediaLinkRequest(BaseModel):
    """API payload for attaching an image/video/embed URL to a session."""
    url: str
    title: Optional[str] = None
    caption: Optional[str] = None
    position: str = "top"


class SessionMediaUpdateRequest(BaseModel):
    """API payload for updating media title, caption, or display position."""
    title: Optional[str] = None
    caption: Optional[str] = None
    position: Optional[str] = None


class OutlineItemCreate(BaseModel):
    """Syllabus item creation schema."""
    session_id: str
    title: str
    description: str
    learning_objectives: List[str]
    key_concepts: List[str]
    media: List[SessionMediaCreate] = []


class OutlineChapterCreate(BaseModel):
    """Syllabus chapter creation schema."""
    chapter_id: str
    title: str
    description: str
    sessions: List[OutlineItemCreate]


class CourseCreate(BaseModel):
    """API payload for manually inserting a dynamic course."""
    title: str
    short_title: str
    level: str
    total_estimated_hours: int
    target_user_summary: str
    course_goal: str
    course_description: str
    learning_outcomes: List[str]
    prerequisites: List[str]
    chapters: List[OutlineChapterCreate]
    color: Optional[str] = None
    generate_cover: Optional[bool] = False
    is_published: Optional[bool] = False


class ChatMessage(BaseModel):
    """Single chat message format."""
    role: str
    content: Optional[str] = None
    images: Optional[List[str]] = None
    audio: Optional[List[str]] = None


class ChatRequest(BaseModel):
    """API payload for requesting a diagnostic course generation dialogue turn."""
    messages: List[ChatMessage]
    level: Optional[str] = None
    duration_sessions: Optional[int] = None
    learning_style: Optional[str] = None
    conversation_summary: Optional[str] = None
    profile: Optional[dict] = None


class CoachChatRequest(BaseModel):
    """API payload for posting coach session questions."""
    message: Optional[str] = None
    messages: Optional[List[ChatMessage]] = None
    course_id: int
    item_id: int
    action: Optional[str] = None
    images: Optional[List[str]] = None
    audio: Optional[List[str]] = None


class ChatHistoryResponse(BaseModel):
    """API payload returning single chat history message."""
    role: str
    content: str


class OutlineItemOut(BaseModel):
    """API serialization schema for OutlineItem."""
    id: int
    session_id: Optional[str] = None
    title: str
    chapter: Optional[str] = None
    chapter_id: Optional[str] = None
    description: Optional[str] = None
    learning_objectives: Optional[List[str]] = None
    key_concepts: Optional[List[str]] = None
    is_completed: bool
    content: Optional[str] = None
    study_time: int = 0
    source_chunk_ids: Optional[List[int]] = None
    is_locked: bool = False
    quiz_passed: bool = False
    best_quiz_score: Optional[float] = None
    media: List[SessionMediaOut] = []

    class Config:
        from_attributes = True


class CourseOut(BaseModel):
    """API serialization schema for Course details."""
    id: int
    title: str
    short_title: Optional[str] = None
    description: Optional[str] = None
    course_description: Optional[str] = None
    level: Optional[str] = None
    hours: Optional[int] = None
    total_estimated_hours: Optional[int] = None
    sessions: Optional[int] = None
    target_user_summary: Optional[str] = None
    course_goal: Optional[str] = None
    learning_outcomes: Optional[List[str]] = None
    prerequisites: Optional[List[str]] = None
    progress: float
    color: Optional[str] = "purple"
    cover_image: Optional[str] = None
    is_published: bool = False
    published_at: Optional[str] = None
    source_course_id: Optional[int] = None
    source_mode: Optional[str] = "ai"
    assigned_by_admin_id: Optional[int] = None
    has_department_exercises: bool = False
    items: List[OutlineItemOut]

    class Config:
        from_attributes = True


class GlobalCourseOut(BaseModel):
    """Lightweight card data for the shared Global Courses catalog."""
    id: int
    title: str
    short_title: Optional[str] = None
    description: Optional[str] = None
    course_description: Optional[str] = None
    level: Optional[str] = None
    sessions: Optional[int] = None
    total_estimated_hours: Optional[int] = None
    target_user_summary: Optional[str] = None
    course_goal: Optional[str] = None
    learning_outcomes: Optional[List[str]] = None
    prerequisites: Optional[List[str]] = None
    color: Optional[str] = "purple"
    cover_image: Optional[str] = None
    author_name: Optional[str] = None
    published_at: Optional[str] = None
    enrollment_count: int = 0
    is_enrolled: bool = False
    avg_rating: float = 0.0
    rating_count: int = 0
    my_rating: Optional[int] = None
    items: Optional[List['GlobalOutlineItemOut']] = None


class GlobalOutlineItemOut(BaseModel):
    """Read-only outline item shown in the global course detail page."""
    id: int
    session_id: Optional[str] = None
    title: str
    chapter: Optional[str] = None
    chapter_id: Optional[str] = None
    description: Optional[str] = None
    order: int
    media: List[SessionMediaOut] = []


class CourseRatingRequest(BaseModel):
    """API payload for submitting a 1–5 star rating on a global course."""
    rating: int


class StudyTimeUpdate(BaseModel):
    """API payload containing elapsed focus time additions."""
    seconds: int


class CourseUpdate(BaseModel):
    """API payload containing course patch changes."""
    title: Optional[str] = None
    short_title: Optional[str] = None
    course_description: Optional[str] = None
    level: Optional[str] = None
    total_estimated_hours: Optional[int] = None
    target_user_summary: Optional[str] = None
    course_goal: Optional[str] = None
    learning_outcomes: Optional[List[str]] = None
    prerequisites: Optional[List[str]] = None
    color: Optional[str] = None
    is_published: Optional[bool] = None


class OutlineItemEdit(BaseModel):
    """Syllabus item edit schema. `id` identifies an existing session to preserve its progress/content; omit for a new session."""
    id: Optional[int] = None
    session_id: Optional[str] = None
    title: str
    description: Optional[str] = ""
    learning_objectives: List[str] = []
    key_concepts: List[str] = []
    media: Optional[List[SessionMediaCreate]] = None


class OutlineChapterEdit(BaseModel):
    """Syllabus chapter edit schema."""
    chapter_id: Optional[str] = None
    title: str
    description: Optional[str] = ""
    sessions: List[OutlineItemEdit]


class CourseOutlineUpdate(BaseModel):
    """API payload for hand-editing a course's full chapter/session outline."""
    chapters: List[OutlineChapterEdit]


class QuizSubmitRequest(BaseModel):
    """API payload for submitting user answers to a session quiz."""
    quiz_id: int
    answers: List[int]


class SourceFilePayload(BaseModel):
    """Metadata and cleaned text of a single user-provided source."""
    filename: str
    source_type: str = "text"
    raw_text: str
    char_count: int = 0


class SourceChunkPayload(BaseModel):
    """A single numbered chunk extracted from user sources."""
    chunk_index: int
    source_name: str = ""
    heading: Optional[str] = None
    content: str
    char_count: int = 0


class SourceCourseSessionConfirm(BaseModel):
    """Reviewed session item when confirming a source-based course."""
    session_id: Optional[str] = None
    title: str
    description: Optional[str] = ""
    learning_objectives: List[str] = []
    key_concepts: List[str] = []
    source_chunk_indices: List[int] = []
    media: List[SessionMediaCreate] = []


class SourceCourseChapterConfirm(BaseModel):
    """Reviewed chapter when confirming a source-based course."""
    chapter_id: Optional[str] = None
    title: str
    description: Optional[str] = ""
    sessions: List[SourceCourseSessionConfirm]


class SourceCourseConfirmRequest(BaseModel):
    """API payload for persisting a reviewed source-grounded course."""
    title: str
    short_title: Optional[str] = None
    level: Optional[str] = "متوسط"
    total_estimated_hours: int = 2
    target_user_summary: Optional[str] = ""
    course_goal: Optional[str] = ""
    course_description: Optional[str] = ""
    learning_outcomes: List[str] = []
    prerequisites: List[str] = []
    chapters: List[SourceCourseChapterConfirm]
    source_mode: str = "strict_source"  # strict_source | enriched_source
    sources: List[SourceFilePayload]
    chunks: List[SourceChunkPayload]
    color: Optional[str] = "purple"
    generate_cover: Optional[bool] = False
    is_published: Optional[bool] = False


class ExerciseGradingSchema(BaseModel):
    """Structured AI grading output for a department practical exercise submission."""
    score_percent: int = Field(..., ge=0, le=100, description="Overall score from 0 to 100 based on prompt quality, completeness, and accuracy.")
    weakness_keywords: List[str] = Field(
        default_factory=list,
        description="3 to 6 concise Persian keyword tags identifying specific weaknesses (each 2-4 words max, e.g. 'تفکیک نرخ ارز')."
    )
    strength_keywords: List[str] = Field(
        default_factory=list,
        description="2 to 4 concise Persian keyword tags highlighting what the learner did well."
    )
    summary_feedback: str = Field(..., description="Concise 2-3 sentence constructive feedback in fluent Persian.")


class ExerciseSubmitRequest(BaseModel):
    """Payload submitted by the learner from the course exercise page."""
    step_prompts: Dict[str, str] = Field(default_factory=dict)
    own_prompt: Optional[str] = ""
    ai_outputs_or_notes: Optional[str] = ""
    imported_report_text: Optional[str] = ""
    self_check_summary: Optional[Dict[str, Any]] = Field(default_factory=dict)
    manual_minutes: Optional[int] = None
    spent_seconds: Optional[int] = 0


class ExerciseStepDraftSaveRequest(BaseModel):
    """Persists per-step prompt drafts written by the learner."""
    step_prompts: Dict[str, str] = Field(default_factory=dict)


class ExerciseStepCheckRequest(BaseModel):
    """Runs the learner's prompt on step documents and compares with ground truth."""
    prompt_text: str = Field(..., min_length=1)


class ExerciseStepCheckGradingSchema(BaseModel):
    """Structured multi-component evaluation of prompt engineering + ground-truth output match."""
    task_clarity_score: int = Field(..., ge=0, le=100, description="0-100: Did the prompt clearly specify the exact analytical task, inputs, and calculations needed?")
    output_format_score: int = Field(..., ge=0, le=100, description="0-100: Did the prompt specify exact output structure (table columns, letter length, format, etc.)?")
    constraints_edge_cases_score: int = Field(..., ge=0, le=100, description="0-100: Did the prompt enforce rules, edge cases (expired quotes, duplicates, unknowns, allergies/caps, etc.)?")
    verification_role_score: int = Field(..., ge=0, le=100, description="0-100: Did the prompt define role/audience, step-by-step calculation, or verification against guessing?")
    output_accuracy_score: int = Field(..., ge=0, le=100, description="0-100: How accurately did the AI output match the official workbook answer and checks?")
    match_score: int = Field(..., ge=0, le=100, description="Overall combined score 0..100 considering both prompt quality and output accuracy.")
    verdict: str = Field(..., description="One of: تطابق کامل, تطابق نسبی, نیاز به اصلاح")
    comparison_summary: str = Field(..., description="2-3 concise sentences in Persian comparing both the learner's prompt quality and AI output against the official answer.")
    matched_points: List[str] = Field(default_factory=list, description="0-5 concise Persian bullet items achieved accurately.")
    missing_or_wrong_points: List[str] = Field(default_factory=list, description="1-5 concise Persian items missing in the prompt or wrong/missing in AI output compared to real answer.")
    prompt_improvement_tip: str = Field(..., description="1-2 actionable Persian hints explaining what prompt components (format, rules, edge cases, verification) to add next.")