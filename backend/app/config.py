"""Application configuration loaded from environment variables."""

import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Central settings object. Secrets remain strictly server-side."""

    app_name: str = "WHAT IF? Simulation API"
    app_version: str = "2.0.0"
    engine_version: str = "1.2.0"
    app_env: str = os.getenv("APP_ENV", "development")

    # PostgreSQL recommended in production; defaults to local SQLite for zero-friction dev runs.
    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'whatif.db').as_posix()}")

    # Optional Redis & Celery for distributed caching and background execution.
    redis_url: str = os.getenv("REDIS_URL", "").strip()
    celery_broker_url: str = os.getenv("CELERY_BROKER_URL", "").strip()
    celery_result_backend: str = os.getenv("CELERY_RESULT_BACKEND", "").strip()

    # Security / JWT (always override JWT_SECRET_KEY in production!)
    jwt_secret_key: str = os.getenv("JWT_SECRET_KEY", "dev-insecure-change-me-in-production-whatif-key")
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))
    rate_limit_per_min: int = int(os.getenv("RATE_LIMIT_PER_MIN", "180"))
    max_request_bytes: int = int(os.getenv("MAX_REQUEST_BYTES", str(1 * 1024 * 1024)))  # 1 MB
    max_monte_carlo_iterations: int = int(os.getenv("MAX_MONTE_CARLO_ITERATIONS", "50000"))

    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if origin.strip()
    ]

    # Modular AI configuration (optional; falls back cleanly to deterministic demo parser)
    ai_provider: str = os.getenv("AI_PROVIDER", "none").strip().lower()
    ai_api_key: str = os.getenv("AI_API_KEY", "").strip()
    ai_model: str = os.getenv("AI_MODEL", "").strip()

    @property
    def is_live_ai_enabled(self) -> bool:
        return self.ai_provider in {"openai", "gemini"} and bool(self.ai_api_key)

    @property
    def is_celery_enabled(self) -> bool:
        return bool(self.celery_broker_url)


@lru_cache
def get_settings() -> Settings:
    return Settings()
