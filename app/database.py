import os
import hashlib
import secrets
from sqlalchemy import create_engine, text, event
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings
from app.logger import logger

def hash_password(password: str) -> str:
    """Securely hash a password using standard PBKDF2-HMAC-SHA256 with 100,000 iterations."""
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt.encode('utf-8'),
        100000
    )
    return f"{salt}${key.hex()}"

def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hashed value securely."""
    try:
        parts = hashed.split('$')
        if len(parts) != 2:
            return False
        salt, key_hex = parts[0], parts[1]
        key = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            salt.encode('utf-8'),
            100000
        )
        return secrets.compare_digest(key.hex(), key_hex)
    except Exception:
        return False

# SQLite Connection Configuration
# Allow multi-threaded access + 30s lock timeout and WAL mode for concurrent users.
_is_sqlite = settings.database_url.startswith("sqlite")
engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False, "timeout": 30} if _is_sqlite else {},
)

if _is_sqlite:
    @event.listens_for(engine, "connect")
    def _configure_sqlite_pragmas(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA synchronous=NORMAL;")
        cursor.execute("PRAGMA busy_timeout=30000;")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    """FastAPI Dependency yield database sessions securely, cleaning up connections upon completion."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def run_migrations():
    """
    Executes raw schema upgrades and ensures newer columns exist in the SQLite database.
    This acts as a lightweight, robust migration manager since Alembic is not used.
    """
    logger.log_info("Running database migrations...")
    try:
        with engine.connect() as conn:
            # 1. Create tables if they do not exist
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username VARCHAR UNIQUE,
                    password_hash VARCHAR
                )
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS user_profiles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name VARCHAR,
                    age VARCHAR,
                    education_level VARCHAR,
                    background_experience TEXT,
                    primary_goals TEXT,
                    additional_info TEXT,
                    created_at VARCHAR
                )
            """))
            
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS cognitive_profiles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    global_learning_velocity FLOAT DEFAULT 1.0,
                    attention_span_minutes INTEGER DEFAULT 25,
                    retention_index FLOAT DEFAULT 0.8,
                    cognitive_data_json TEXT,
                    interests_json TEXT,
                    FOREIGN KEY(user_id) REFERENCES user_profiles(id)
                )
            """))
            
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS knowledge_nodes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    concept VARCHAR,
                    category VARCHAR,
                    mastery_score FLOAT DEFAULT 0.0,
                    confidence_level FLOAT DEFAULT 0.0,
                    last_tested_at VARCHAR,
                    FOREIGN KEY(user_id) REFERENCES user_profiles(id)
                )
            """))
            
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS learning_event_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    timestamp VARCHAR,
                    event_type VARCHAR,
                    course_title VARCHAR,
                    session_title VARCHAR,
                    study_duration_seconds INTEGER,
                    raw_interaction_text TEXT,
                    vector_embedding_json TEXT,
                    is_profiled BOOLEAN DEFAULT 0,
                    FOREIGN KEY(user_id) REFERENCES user_profiles(id)
                )
            """))
            
            # 2. Add dynamic columns if tables were created with older versions
            # Learning Event Logs Columns
            try:
                conn.execute(text("ALTER TABLE learning_event_logs ADD COLUMN is_profiled BOOLEAN DEFAULT 0"))
                conn.commit()
            except Exception:
                pass

            # User Profiles Columns
            for col in ["name", "age", "education_level", "department", "background_experience", "primary_goals", "interests", "additional_info", "avatar_url", "created_at"]:
                try:
                    conn.execute(text(f"ALTER TABLE user_profiles ADD COLUMN {col} VARCHAR"))
                    conn.commit()
                except Exception:
                    pass

            # Cognitive Profile Columns
            for col_name, col_def in [
                ("recommended_topics_json", "TEXT DEFAULT '[]'"),
                ("learning_style_summary", "TEXT"),
                ("strength_areas_json", "TEXT DEFAULT '[]'"),
                ("personality_summary", "TEXT"),
                ("updated_at", "DATETIME"),
            ]:
                try:
                    conn.execute(text(f"ALTER TABLE cognitive_profiles ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                except Exception:
                    pass

            # Knowledge Nodes Columns
            for col_name, col_def in [
                ("dependencies_json", "TEXT DEFAULT '{}'"),
                ("first_encountered", "DATETIME"),
                ("last_tested", "DATETIME"),
            ]:
                try:
                    conn.execute(text(f"ALTER TABLE knowledge_nodes ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                except Exception:
                    pass

            # Course Columns
            course_columns = [
                ("short_title", "VARCHAR"),
                ("description", "VARCHAR"),
                ("course_description", "TEXT"),
                ("level", "VARCHAR"),
                ("hours", "INTEGER"),
                ("total_estimated_hours", "INTEGER"),
                ("sessions", "INTEGER"),
                ("target_user_summary", "TEXT"),
                ("course_goal", "TEXT"),
                ("learning_outcomes", "TEXT"),
                ("prerequisites", "TEXT"),
                ("chat_summary", "TEXT"),
                ("color", "VARCHAR"),
                ("cover_image", "VARCHAR"),
                ("is_published", "BOOLEAN DEFAULT 0"),
                ("published_at", "DATETIME"),
                ("source_course_id", "INTEGER"),
                ("source_mode", "VARCHAR DEFAULT 'ai'"),
                ("assigned_by_admin_id", "INTEGER")
            ]
            for col_name, col_type in course_columns:
                try:
                    conn.execute(text(f"ALTER TABLE courses ADD COLUMN {col_name} {col_type}"))
                    conn.commit()
                    logger.log_success(f"Added {col_name} column to courses table")
                except Exception:
                    pass

            # Create course_enrollments table if not exists — tracks global enrollments
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS course_enrollments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    source_course_id INTEGER,
                    cloned_course_id INTEGER,
                    enrolled_at VARCHAR
                )
            """))
            try:
                conn.execute(text("CREATE INDEX ix_course_enrollments_user_id ON course_enrollments (user_id)"))
                conn.execute(text("CREATE INDEX ix_course_enrollments_source_course_id ON course_enrollments (source_course_id)"))
                conn.commit()
            except Exception:
                pass

            # Create course_ratings table if not exists — user star ratings on global courses
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS course_ratings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    course_id INTEGER,
                    rating INTEGER,
                    created_at VARCHAR
                )
            """))
            try:
                conn.execute(text("CREATE INDEX ix_course_ratings_user_id ON course_ratings (user_id)"))
                conn.execute(text("CREATE INDEX ix_course_ratings_course_id ON course_ratings (course_id)"))
                conn.commit()
            except Exception:
                pass

            # Outline Items Columns
            outline_columns = [
                ("study_time", "INTEGER DEFAULT 0"),
                ("chapter", "VARCHAR"),
                ("completed_at", "VARCHAR"),
                ("source_chunk_ids", "TEXT")
            ]
            for col_name, col_type in outline_columns:
                try:
                    conn.execute(text(f"ALTER TABLE outline_items ADD COLUMN {col_name} {col_type}"))
                    conn.commit()
                    logger.log_success(f"Added {col_name} column to outline_items table")
                except Exception:
                    pass

            # Create daily_activity table if not exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS daily_activity (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date VARCHAR(255),
                    study_time INTEGER DEFAULT 0
                )
            """))
            try:
                conn.execute(text("CREATE INDEX ix_daily_activity_date ON daily_activity (date)"))
                conn.commit()
            except Exception:
                pass

            # Create knowledge_insights table if not exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS knowledge_insights (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    content TEXT,
                    created_at VARCHAR(255)
                )
            """))

            # Create user_settings table if not exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS user_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name VARCHAR(255),
                    age VARCHAR(50),
                    education VARCHAR(255),
                    background_experience TEXT,
                    additional_info TEXT,
                    gemini_api_key VARCHAR(255),
                    image_api_key VARCHAR(255),
                    content_model VARCHAR(255),
                    coach_model VARCHAR(255),
                    knowledge_model VARCHAR(255),
                    image_model VARCHAR(255),
                    auto_generate_covers BOOLEAN DEFAULT 0
                )
            """))

            # Add new per-user model columns to existing user_settings rows
            for col_name, col_def in [
                ("department",           "VARCHAR(255)"),
                ("image_api_key",        "VARCHAR(255)"),
                ("content_model",        "VARCHAR(255)"),
                ("coach_model",          "VARCHAR(255)"),
                ("knowledge_model",      "VARCHAR(255)"),
                ("image_model",          "VARCHAR(255)"),
                ("auto_generate_covers", "BOOLEAN DEFAULT 0"),
            ]:
                try:
                    conn.execute(text(f"ALTER TABLE user_settings ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                except Exception:
                    pass

            # Add user_id column dynamically to user-specific tables if they do not exist
            for table in ["user_profiles", "user_settings", "courses", "daily_activity", "knowledge_insights"]:
                try:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN user_id INTEGER"))
                    conn.commit()
                except Exception:
                    pass

            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_user_settings_user_id ON user_settings (user_id)"))
                conn.commit()
            except Exception:
                pass

            # Create session_quizzes table if not exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS session_quizzes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    course_id INTEGER NOT NULL,
                    item_id INTEGER NOT NULL,
                    questions_json TEXT NOT NULL,
                    created_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_session_quizzes_user_id ON session_quizzes (user_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_session_quizzes_item_id ON session_quizzes (item_id)"))
                conn.commit()
            except Exception:
                pass

            # Create quiz_attempts table if not exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS quiz_attempts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    course_id INTEGER NOT NULL,
                    item_id INTEGER NOT NULL,
                    quiz_id INTEGER,
                    answers_json TEXT NOT NULL,
                    correct_count INTEGER NOT NULL DEFAULT 0,
                    total_questions INTEGER NOT NULL DEFAULT 0,
                    score_percent FLOAT NOT NULL DEFAULT 0.0,
                    strong_concepts_json TEXT DEFAULT '[]',
                    weak_concepts_json TEXT DEFAULT '[]',
                    created_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_quiz_attempts_user_id ON quiz_attempts (user_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_quiz_attempts_item_id ON quiz_attempts (item_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_quiz_attempts_course_id ON quiz_attempts (course_id)"))
                conn.commit()
            except Exception:
                pass

            # Create course_sources table if not exists — stores user-uploaded content for source-grounded courses
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS course_sources (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    course_id INTEGER NOT NULL,
                    filename VARCHAR NOT NULL,
                    source_type VARCHAR NOT NULL DEFAULT 'text',
                    raw_text TEXT NOT NULL,
                    char_count INTEGER DEFAULT 0,
                    created_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_course_sources_course_id ON course_sources (course_id)"))
                conn.commit()
            except Exception:
                pass

            # Create course_source_chunks table if not exists — stores numbered chunks mapped to OutlineItems
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS course_source_chunks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    course_id INTEGER NOT NULL,
                    source_id INTEGER,
                    chunk_index INTEGER NOT NULL,
                    source_name VARCHAR,
                    heading VARCHAR,
                    content TEXT NOT NULL,
                    char_count INTEGER DEFAULT 0
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_course_source_chunks_course_id ON course_source_chunks (course_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_course_source_chunks_chunk_index ON course_source_chunks (chunk_index)"))
                conn.commit()
            except Exception:
                pass

            # Create session_media table if not exists — stores images/videos/embeds attached to sessions
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS session_media (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    course_id INTEGER NOT NULL,
                    item_id INTEGER NOT NULL,
                    media_type VARCHAR NOT NULL DEFAULT 'image',
                    title VARCHAR,
                    caption TEXT,
                    url VARCHAR NOT NULL,
                    original_url VARCHAR,
                    position VARCHAR NOT NULL DEFAULT 'top',
                    "order" INTEGER DEFAULT 0,
                    created_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_session_media_course_id ON session_media (course_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_session_media_item_id ON session_media (item_id)"))
                conn.commit()
            except Exception:
                pass

            # User role & admin/organization linkage columns
            for col_name, col_def in [
                ("role", "VARCHAR DEFAULT 'user'"),
                ("admin_id", "INTEGER"),
                ("organization_name", "VARCHAR"),
                ("created_at", "DATETIME"),
            ]:
                try:
                    conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                except Exception:
                    pass
            try:
                conn.execute(text("UPDATE users SET role = 'user' WHERE role IS NULL"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_users_admin_id ON users (admin_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_users_role ON users (role)"))
                conn.commit()
            except Exception:
                pass

            # Seed default admin accounts if not exist
            seeded_admins = [
                ("admin", "admin", "سازمان کرانسا"),
                ("karansa", "karansaAI", "کرانسا"),
            ]
            for a_user, a_pass, a_org in seeded_admins:
                admin_res = conn.execute(
                    text("SELECT id FROM users WHERE username = :u"),
                    {"u": a_user}
                ).fetchone()
                if not admin_res:
                    conn.execute(
                        text("INSERT INTO users (username, password_hash, role, organization_name) VALUES (:u, :pwd, 'admin', :org)"),
                        {"u": a_user, "pwd": hash_password(a_pass), "org": a_org}
                    )
                    conn.commit()
                    logger.log_success(f"Created default admin user '{a_user}' ({a_org})")

            # Exercise Submissions table (Department practical exercises for Enterprise AI course)
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS exercise_submissions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    course_id INTEGER NOT NULL,
                    exercise_id VARCHAR NOT NULL,
                    exercise_title VARCHAR NOT NULL,
                    department VARCHAR,
                    answers_json TEXT NOT NULL,
                    status VARCHAR NOT NULL DEFAULT 'pending',
                    score_percent FLOAT,
                    weakness_keywords_json TEXT DEFAULT '[]',
                    strength_keywords_json TEXT DEFAULT '[]',
                    feedback_summary TEXT,
                    error_message TEXT,
                    submitted_at DATETIME,
                    graded_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_submissions_user_id ON exercise_submissions (user_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_submissions_course_id ON exercise_submissions (course_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_submissions_exercise_id ON exercise_submissions (exercise_id)"))
                conn.commit()
            except Exception:
                pass

            # Per-step persisted prompt drafts
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS exercise_step_drafts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    course_id INTEGER NOT NULL,
                    exercise_id VARCHAR NOT NULL,
                    step_number INTEGER NOT NULL,
                    prompt_text TEXT NOT NULL DEFAULT '',
                    updated_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_step_drafts_user_id ON exercise_step_drafts (user_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_step_drafts_course_id ON exercise_step_drafts (course_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_step_drafts_exercise_id ON exercise_step_drafts (exercise_id)"))
                conn.commit()
            except Exception:
                pass

            # Per-step AI prompt check & ground-truth comparison (max 2 per step)
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS exercise_step_checks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    course_id INTEGER NOT NULL,
                    exercise_id VARCHAR NOT NULL,
                    step_number INTEGER NOT NULL,
                    attempt_number INTEGER NOT NULL DEFAULT 1,
                    prompt_text TEXT NOT NULL,
                    ai_output TEXT NOT NULL,
                    match_score INTEGER NOT NULL DEFAULT 0,
                    verdict VARCHAR NOT NULL DEFAULT 'تطابق نسبی',
                    evaluation_json TEXT NOT NULL DEFAULT '{}',
                    model_used VARCHAR NOT NULL DEFAULT 'gemini-flash-latest',
                    created_at DATETIME
                )
            """))
            try:
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_step_checks_user_id ON exercise_step_checks (user_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_step_checks_course_id ON exercise_step_checks (course_id)"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_exercise_step_checks_exercise_id ON exercise_step_checks (exercise_id)"))
                conn.commit()
            except Exception:
                pass

            # Seed default user amir and assign existing orphaned records to him
            res = conn.execute(text("SELECT id FROM users WHERE username = 'amir'")).fetchone()
            if not res:
                hashed = hash_password("amir")
                # Try to insert amir with ID 1 so he maps to existing profiles
                id_check = conn.execute(text("SELECT id FROM users WHERE id = 1")).fetchone()
                if not id_check:
                    conn.execute(text("INSERT INTO users (id, username, password_hash) VALUES (1, 'amir', :pwd)"), {"pwd": hashed})
                else:
                    conn.execute(text("INSERT INTO users (username, password_hash) VALUES ('amir', :pwd)"), {"pwd": hashed})
                conn.commit()
                logger.log_success("Created default user amir (pass: amir)")
                
                # Assign all existing records (where user_id is null) to amir
                for table in ["user_profiles", "user_settings", "courses", "daily_activity", "knowledge_insights"]:
                    try:
                        conn.execute(text(f"UPDATE {table} SET user_id = 1 WHERE user_id IS NULL"))
                        conn.commit()
                        logger.log_success(f"Assigned existing records in {table} to user amir (ID 1)")
                    except Exception as err:
                        logger.log_error(f"Failed to assign records in {table}: {str(err)}")

            conn.commit()
        logger.log_success("Database migrations complete")
    except Exception as e:
        logger.log_error(f"Migration processing error: {str(e)}")
