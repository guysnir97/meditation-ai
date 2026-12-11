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

    # Script writer, or a comma-separated chain tried in order, e.g. "groq,gemini".
    # Each of: "groq", "gemini", "openai" (any OpenAI-compatible host), "ollama", "anthropic", "template".
    # auto = Claude when ANTHROPIC_API_KEY is set, otherwise the free template writer.
    # Whatever happens, the template writer is the last resort, so a meditation is always made.
    llm_provider: str = "auto"

    # Free meditations a user can create per day (UTC). 0 = unlimited.
    daily_meditation_limit: int = 3

    # Ollama: a free local model, no API key. Install from https://ollama.com, then `ollama pull <model>`.
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"
    ollama_vision: bool = False  # true only for vision models (e.g. qwen2.5vl, gemma3, llava): sends photos
    ollama_timeout_sec: float = 600
    ollama_num_ctx: int = 8192

    # Groq: free tier, then pay per use. Key from https://console.groq.com/keys
    groq_api_key: str = ""
    groq_model: str = "llama-3.1-8b-instant"
    groq_base_url: str = "https://api.groq.com/openai/v1"

    # Google Gemini: free tier, then pay per use. Key from https://aistudio.google.com/apikey
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai/"

    # Any other OpenAI-compatible host, pay per use (Groq, Together, OpenRouter, OpenAI ...).
    llm_base_url: str = "https://api.together.xyz/v1"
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

    def _ready(self, name: str) -> bool:
        return {
            "anthropic": bool(self.anthropic_api_key),
            "ollama": True,
            "groq": bool(self.groq_api_key),
            "gemini": bool(self.gemini_api_key),
            "openai": bool(self.llm_api_key and self.llm_model),
        }.get(name, False)

    @property
    def script_providers(self) -> list[str]:
        """Configured writers that have what they need, in the order to try them."""
        aliases = {"claude": "anthropic", "openai-compatible": "openai", "together": "openai"}
        names = [aliases.get(n.strip().lower(), n.strip().lower()) for n in self.llm_provider.split(",") if n.strip()]
        if not names or names == ["auto"]:
            names = ["anthropic"]
        out: list[str] = []
        for n in names:
            if n != "template" and self._ready(n) and n not in out:
                out.append(n)
        return out

    @property
    def script_provider(self) -> str:
        chain = self.script_providers
        return chain[0] if chain else "template"

    @property
    def ai_enabled(self) -> bool:
        return self.script_provider != "template"


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.media_dir.mkdir(parents=True, exist_ok=True)
    return s
