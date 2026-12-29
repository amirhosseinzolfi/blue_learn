import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

load_dotenv(override=True)

_PLACEHOLDER_KEYS = {
    "",
    "your_avalai_api_key_here",
    "your_api_key_here",
    "paste_your_api_key_here",
}


class Settings(BaseSettings):
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./backend/learning_app.db")
    avalai_api_key: str = os.getenv("AVALAI_API_KEY", "")
    avalai_base_url: str = os.getenv("AVALAI_BASE_URL", "https://api.avalai.ir/v1")
    avalai_content_model: str = os.getenv("AVALAI_CONTENT_MODEL", "gemini-flash-lite-latest")
    avalai_quiz_model: str = os.getenv("AVALAI_QUIZ_MODEL", "gemini-flash-lite-latest")
    avalai_coach_model: str = os.getenv("AVALAI_COACH_MODEL", "gemini-flash-lite-latest")
    avalai_knowledge_model: str = os.getenv("AVALAI_KNOWLEDGE_MODEL", "gemini-flash-lite-latest")
    avalai_exercise_grading_model: str = os.getenv("AVALAI_EXERCISE_GRADING_MODEL", "gemini-flash-latest")
    avalai_image_model: str = os.getenv("AVALAI_IMAGE_MODEL", "gemini-flash-lite-latest")
    avalai_embedding_model: str = os.getenv("AVALAI_EMBEDDING_MODEL", "text-embedding-3-small")

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()


def get_env_api_key() -> str:
    """Returns the server-level AvalAI API key from .env/environment, or empty string if unset/placeholder."""
    raw = (os.getenv("AVALAI_API_KEY") or settings.avalai_api_key or "").strip()
    if raw.lower() in _PLACEHOLDER_KEYS:
        return ""
    return raw


def get_env_base_url() -> str:
    """Returns the configured AvalAI OpenAI-compatible base URL."""
    return (os.getenv("AVALAI_BASE_URL") or settings.avalai_base_url or "https://api.avalai.ir/v1").strip()

