"""Script writing with any OpenAI-compatible host (Groq, Together, OpenRouter, OpenAI): cheap, pay per use."""
import json
import logging
from pathlib import Path

from openai import OpenAI
from pydantic import ValidationError

from ..config import get_settings
from .ai import SYSTEM, build_user_text
from .ollama import OPEN_MODEL_RULES
from .script_types import GeneratedScript, fit_length

log = logging.getLogger(__name__)


def write_script(
    *, name: str, profile, text: str, transcript: str, images: list[tuple[Path, str]], files: list[tuple[str, str]],
    length_min: int, technique: str,
) -> GeneratedScript:
    s = get_settings()
    user_text = build_user_text(
        name=name, profile=profile, text=text, transcript=transcript, n_images=0, files=files,
        length_min=length_min, technique=technique,
    )
    if images:
        user_text += "\n\nThe listener also shared a photo of a place or image that matters to them."
    schema = json.dumps(GeneratedScript.model_json_schema())
    system = (
        SYSTEM + OPEN_MODEL_RULES.format(min_segments=max(8, length_min * 3))
        + f"\n\nJSON schema for your reply:\n{schema}"
    )
    client = OpenAI(api_key=s.llm_api_key, base_url=s.llm_base_url, timeout=s.llm_timeout_sec, max_retries=2)
    resp = client.chat.completions.create(
        model=s.llm_model,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user_text}],
        response_format={"type": "json_object"},
        temperature=0.7,
    )
    raw = resp.choices[0].message.content or ""
    try:
        script = GeneratedScript.model_validate(json.loads(raw))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"Model {s.llm_model} returned an unexpected format") from exc
    script = fit_length(script, length_min)
    if not script.segments:
        raise RuntimeError(f"Model {s.llm_model} returned an empty script")
    return script
