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

    # Script writer: "auto", "template", "ollama", "openai" (any OpenAI-compatible host) or "anthropic".
    # auto = Claude when ANTHROPIC_API_KEY is set, otherwise the free template writer.
    llm_provider: str = "auto"

    # Ollama: a free local model, no API key. Install from https://ollama.com, then `ollama pull <model>`.
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"
    ollama_vision: bool = False  # true only for vision models (e.g. qwen2.5vl, gemma3, llava): sends photos
    ollama_timeout_sec: float = 600
    ollama_num_ctx: int = 8192

    # Any OpenAI-compatible host, pay per use (Groq, Together, OpenRouter, OpenAI ...).
    llm_base_url: str = "https://api.groq.com/openai/v1"
    llm_api_key: str = ""
    llm_model: str = ""
    llm_timeout_sec: float = 120

    # AI providers. Leave keys empty to run with the free local fallbacks.
    anthropic_api_key: str = ""
    claude_model: str = "claude-haiku-5-5"  # cheapest; claude-opus-5-5 writes best
    claude_effort: str = "medium"

    # Narration: "openai", "elevenlabs" or "device" (browser speech, no key needed)
    tts_provider: str = "device"
    openai_api_key: str = ""
    openai_tts_model: str = "gpt-4o-mini-tts"
    openai_transcribe_model: str = "gpt-4o-mini-transcribe"
    elevenlabs_api_key: str = ""

    @property
    def script_provider(self) -> str:
        p = self.llm_provider.strip().lower()
        if p in ("anthropic", "claude"):
            return "anthropic" if self.anthropic_api_key else "template"
        if p == "ollama":
            return "ollama"
        if p in ("openai", "openai-compatible", "groq", "together"):
            return "openai" if self.llm_api_key and self.llm_model else "template"
        if p == "template":
            return "template"
        return "anthropic" if self.anthropic_api_key else "template"

    @property
    def ai_enabled(self) -> bool:
        return self.script_provider != "template"


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.media_dir.mkdir(parents=True, exist_ok=True)
    return s
