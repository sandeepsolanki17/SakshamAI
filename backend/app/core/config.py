import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "SakshamAI Backend"
    API_V1_STR: str = "/api"
    # SECURITY: this default is a local-dev fallback ONLY. Production must set
    # a real SECRET_KEY via environment variable (see backend/.env.example).
    # If SECRET_KEY is still this default value at startup in production, the
    # app should be considered insecure — auth tokens can be forged.
    SECRET_KEY: str = "saksham_ai_secret_key_change_in_production_2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Database
    # Default to local SQLite async DB for fast out-of-the-box local dev if Postgres isn't running
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "sqlite+aiosqlite:///./sakshamai.db"
    )

    # External APIs
    EIA_API_KEY: str = os.getenv("EIA_API_KEY", "")
    AISSTREAM_API_KEY: str = os.getenv("AISSTREAM_API_KEY", "")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # CORS Origins
    # SECURITY: never include "*" here — this app uses allow_credentials=True,
    # and a wildcard origin combined with credentials defeats CORS protection
    # entirely (any website could call this API using a logged-in user's
    # cookies/tokens). Set the real list via the CORS_ORIGINS env var in
    # production (e.g. your Netlify domain), see backend/.env.example.
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
