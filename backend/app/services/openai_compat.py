"""Script writing with OpenAI-compatible hosts: Groq, Gemini, Together, OpenRouter. Free tiers, then pay per use."""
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


def _host(provider: str) -> tuple[str, str, str, str]:
    """(base_url, api_key, model, json mode) for a provider name."""
    s = get_settings()
    if provider == "groq":
        return s.groq_base_url, s.groq_api_key, s.groq_model, "object"
    if provider == "gemini":
        return s.gemini_base_url, s.gemini_api_key, s.gemini_model, "schema"
    return s.llm_base_url, s.llm_api_key, s.llm_model, "object"


def _inline_schema() -> dict:
    """GeneratedScript's JSON schema with $refs inlined, for hosts that don't follow $defs."""
    schema = GeneratedScript.model_json_schema()
    defs = schema.pop("$defs", {})

    def walk(node):
        if isinstance(node, dict):
            if "$ref" in node:
                return walk(defs[node["$ref"].split("/")[-1]])
            return {k: walk(v) for k, v in node.items() if not (k == "title" and isinstance(v, str))}
        if isinstance(node, list):
            return [walk(x) for x in node]
        return node

    return walk(schema)


def write_script(
    *, provider: str = "openai", name: str, profile, text: str, transcript: str, images: list[tuple[Path, str]], files: list[tuple[str, str]],
    length_min: int, technique: str,
) -> GeneratedScript:
    s = get_settings()
    base_url, api_key, model, json_mode = _host(provider)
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
    if json_mode == "schema":
        response_format = {"type": "json_schema", "json_schema": {"name": "meditation_script", "schema": _inline_schema()}}
    else:
        response_format = {"type": "json_object"}
    # max_retries=1: on a free-tier 429 it is better to move on to the next provider quickly.
    client = OpenAI(api_key=api_key, base_url=base_url, timeout=s.llm_timeout_sec, max_retries=1)
    resp = client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user_text}],
        response_format=response_format,
        temperature=0.7,
    )
    raw = resp.choices[0].message.content or ""
    try:
        script = GeneratedScript.model_validate(json.loads(raw))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"{provider} model {model} returned an unexpected format") from exc
    script = fit_length(script, length_min)
    if not script.segments:
        raise RuntimeError(f"{provider} model {model} returned an empty script")
    return script
