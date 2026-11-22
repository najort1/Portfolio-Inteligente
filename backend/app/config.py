import os
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


INSECURE_DEFAULT_JWT_SECRETS = {
    "",
    "dev-jwt-secret-key-change-in-prod",
    "dev-jwt-secret-key",
    "change-me",
    "change-me-to-a-secure-random-jwt-secret",
    "change-me-to-a-secure-random-secret-token",
    "secret",
    "your_jwt_secret_here",
}

INSECURE_DEFAULT_WORKER_SECRETS = {
    "",
    "dev-worker-secret-key",
    "change-me",
    "change-me-to-a-secure-random-worker-secret",
    "change-me-to-a-secure-random-secret-token",
    "portfolio-internal-worker-secret",
    "secret",
    "your_worker_secret_here",
}


def is_insecure_jwt_secret(secret: Optional[str]) -> bool:
    if not secret:
        return True
    s = secret.strip().lower()
    if s in INSECURE_DEFAULT_JWT_SECRETS:
        return True
    if s.startswith(("change-me", "dev-jwt", "dev-worker", "your_")):
        return True
    return False


def is_insecure_worker_secret(secret: Optional[str]) -> bool:
    if not secret:
        return True
    s = secret.strip().lower()
    if s in INSECURE_DEFAULT_WORKER_SECRETS:
        return True
    if s.startswith(("change-me", "dev-jwt", "dev-worker", "your_")):
        return True
    return False


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    DATABASE_URL: str = "sqlite+aiosqlite:///./portfolio_dev.db"
    DATABASE_URL_SYNC: Optional[str] = None
    ADMIN_TOKEN: str = "dev-admin-secret-token"
    ADMIN_GITHUB_ID: int = 100001
    JWT_SECRET_KEY: str = "dev-jwt-secret-key-change-in-prod"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 168  # 7 days
    WORKER_SECRET: str = "dev-worker-secret-key"
    ALLOW_DEV_AUTH: bool = False

    # AI & GitHub
    AI_PROVIDER: str = "openai_compatible"
    OPENAI_COMPATIBLE_BASE_URL: str = "http://127.0.0.1:8787"
    OPENAI_COMPATIBLE_MODEL: str = "gemini-auto"
    OPENAI_COMPATIBLE_API_KEY: str = "not-needed"
    GEMINI_API_KEY: Optional[str] = None
    GITHUB_USERNAME: str = "octocat"
    GITHUB_TOKEN: Optional[str] = None

    # OAuth Providers
    GITHUB_CLIENT_ID: Optional[str] = None
    GITHUB_CLIENT_SECRET: Optional[str] = None
    LINKEDIN_CLIENT_ID: Optional[str] = None
    LINKEDIN_CLIENT_SECRET: Optional[str] = None
    ENABLE_LINKEDIN_OAUTH: bool = False

    # URLs & Networking
    FRONTEND_URL: str = "http://localhost:3000"
    FRONTEND_INTERNAL_URL: Optional[str] = None
    BACKEND_URL: str = "http://localhost:8000"
    BACKEND_INTERNAL_URL: Optional[str] = None
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
    ]
    TRUSTED_PROXY_IPS: List[str] = []

    # Curation Scheduler
    ENABLE_SCHEDULER: bool = False
    SCHEDULER_INTERVAL_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
