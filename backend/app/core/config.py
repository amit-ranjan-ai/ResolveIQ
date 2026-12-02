from pathlib import Path
from typing import Literal

from pydantic import PositiveInt, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "ResolveIQ"
    APP_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_NAME: str = "resolveiq_db"
    DB_USER: str = "resolveiq_app"
    DB_PASSWORD: str

    JWT_SECRET_KEY: str
    JWT_ALGORITHM: Literal["HS256"] = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: PositiveInt = 30

    UPLOAD_DIRECTORY: Path = Path("uploads")
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024

    # Existing Valkey connection for application features.
    VALKEY_URL: str = "valkey://127.0.0.1:6379/0"

    # Optional dedicated Redis connection for login rate limiting.
    # Falls back to VALKEY_URL when not configured.
    LOGIN_RATE_LIMIT_REDIS_URL: str | None = None

    LOGIN_RATE_LIMIT_REQUESTS: PositiveInt = 20
    LOGIN_RATE_LIMIT_WINDOW_SECONDS: PositiveInt = 60
    LOGIN_FAILURE_LIMIT: PositiveInt = 5
    LOGIN_FAILURE_WINDOW_SECONDS: PositiveInt = 900
    LOGIN_COOLDOWN_SECONDS: PositiveInt = 900

    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2"
    OLLAMA_TIMEOUT_SECONDS: int = 60

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def validate_jwt_secret_key(cls, value: str) -> str:
        """Require a sufficiently long JWT signing secret."""

        if len(value.encode("utf-8")) < 32:
            raise ValueError("JWT_SECRET_KEY must contain at least 32 bytes.")

        return value

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
