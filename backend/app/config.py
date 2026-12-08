from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    database_url: str = f"sqlite:///{BASE_DIR / 'data' / 'meditation.db'}"
    media_dir: Path = BASE_DIR / "data" / "media"
    jwt_secret: str = "dev-only-secret-change-me-in-production-please"
    jwt_expire_days: int = 30
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # AI providers. Leave keys empty to run with the free local fallbacks.
    anthropic_api_key: str = ""
    claude_model: str = "claude-opus-5-5"
    claude_effort: str = "medium"

    # Narration: "openai", "elevenlabs" or "device" (browser speech, no key needed)
    tts_provider: str = "device"
    openai_api_key: str = ""
    openai_tts_model: str = "gpt-4o-mini-tts"
    openai_transcribe_model: str = "gpt-4o-mini-transcribe"
    elevenlabs_api_key: str = ""

    @property
    def ai_enabled(self) -> bool:
        return bool(self.anthropic_api_key)


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.media_dir.mkdir(parents=True, exist_ok=True)
    return s
