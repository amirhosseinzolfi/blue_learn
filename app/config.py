import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

load_dotenv(override=True)

class Settings(BaseSettings):
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./backend/learning_app.db")
    avalai_api_key: str = os.getenv("AVALAI_API_KEY", "")
    avalai_base_url: str = os.getenv("AVALAI_BASE_URL", "https://api.avalai.ir/v1")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
