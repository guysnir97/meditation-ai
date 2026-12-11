"""Script writing with a local model served by Ollama (free, no API key)."""
import base64
import json
import logging
from pathlib import Path

import httpx
from pydantic import ValidationError

from ..config import get_settings
from .ai import SYSTEM, build_user_text
from .script_types import GeneratedScript, fit_length

log = logging.getLogger(__name__)

# Small local models follow a compact, explicit brief better than a long one.
OPEN_MODEL_RULES = """

Output rules:
- Reply with one JSON object only, matching the given schema. No text outside the JSON.
- technique is exactly one of: breath, body-scan, visualization, loving-kindness, sleep, open-awareness.
- Write at least {min_segments} segments. pause_sec is a number of seconds."""


def write_script(
    *, name: str, profile, text: str, transcript: str, images: list[tuple[Path, str]], files: list[tuple[str, str]],
    length_min: int, technique: str,
) -> GeneratedScript:
    s = get_settings()
    use_images = images[:4] if s.ollama_vision else []
    user_text = build_user_text(
        name=name, profile=profile, text=text, transcript=transcript, n_images=len(use_images), files=files,
        length_min=length_min, technique=technique,
    )
    if images and not use_images:
        user_text += "\n\nThe listener also shared a photo of a place or image that matters to them."
    message: dict = {"role": "user", "content": user_text}
    if use_images:
        message["images"] = [base64.standard_b64encode(p.read_bytes()).decode() for p, _ in use_images]

    body = {
        "model": s.ollama_model,
        "messages": [
            {"role": "system", "content": SYSTEM + OPEN_MODEL_RULES.format(min_segments=max(8, length_min * 3))},
            message,
        ],
        "format": GeneratedScript.model_json_schema(),
        "stream": False,
        "think": False,
        "options": {"temperature": 0.7, "num_ctx": s.ollama_num_ctx},
    }
    url = s.ollama_base_url.rstrip("/") + "/api/chat"
    try:
        r = httpx.post(url, json=body, timeout=s.ollama_timeout_sec)
    except httpx.HTTPError as exc:
        raise RuntimeError(f"Could not reach Ollama at {s.ollama_base_url}: {exc}") from exc
    if r.status_code == 400 and "think" in r.text:
        # Older Ollama versions or models without a thinking switch: retry without it.
        body.pop("think")
        r = httpx.post(url, json=body, timeout=s.ollama_timeout_sec)
    if r.status_code >= 400:
        raise RuntimeError(f"Ollama error {r.status_code}: {r.text[:300]}")

    raw = r.json().get("message", {}).get("content", "")
    try:
        script = GeneratedScript.model_validate(json.loads(raw))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"Ollama model {s.ollama_model} returned an unexpected format") from exc
    script = fit_length(script, length_min)
    if not script.segments:
        raise RuntimeError(f"Ollama model {s.ollama_model} returned an empty script")
    return script
