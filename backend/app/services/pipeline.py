"""Background generation: understand, write, narrate, mix."""
import logging
from functools import partial
from pathlib import Path

from ..config import get_settings
from ..db import SessionLocal
from ..models import Meditation, MediaAsset, User
from . import audio, ollama, openai_compat, tts
from .ai import write_script as write_claude_script
from .fallback_script import write_fallback_script
from .script_types import GeneratedScript

log = logging.getLogger(__name__)


def _set(db, med: Meditation, **kw) -> None:
    for k, v in kw.items():
        setattr(med, k, v)
    db.commit()


def run_generation(meditation_id: int, length_min: int) -> None:
    s = get_settings()
    db = SessionLocal()
    med = db.get(Meditation, meditation_id)
    if med is None:
        db.close()
        return
    try:
        user = db.get(User, med.user_id)
        profile = user.profile
        name = user.display_name if (profile is None or profile.use_name) else ""
        assets = db.query(MediaAsset).filter(MediaAsset.meditation_id == med.id).all()
        _set(db, med, status="understanding")
        images = [(Path(a.path), a.mime_type) for a in assets if a.kind == "image"]
        files = [(a.filename, a.extracted_text) for a in assets if a.kind == "file" and a.extracted_text]
        transcript = med.transcript + "".join(
            f"\n{a.extracted_text}" for a in assets if a.kind == "audio" and a.extracted_text
        )

        _set(db, med, status="writing")
        writers = {
            "anthropic": (write_claude_script, "claude"),
            "ollama": (ollama.write_script, "ollama"),
            "groq": (partial(openai_compat.write_script, provider="groq"), "groq"),
            "gemini": (partial(openai_compat.write_script, provider="gemini"), "gemini"),
            "openai": (partial(openai_compat.write_script, provider="openai"), "openai"),
        }
        script: GeneratedScript | None = None
        source = "template"
        for provider in s.script_providers:
            writer, label = writers[provider]
            try:
                script = writer(
                    name=name, profile=profile, text=med.prompt_text, transcript=transcript.strip(),
                    images=images, files=files, length_min=length_min, technique=med.technique,
                )
                source = label
                break
            except Exception:
                # A provider that is down, rate limited or misbehaving should not cost the user their session:
                # try the next one, and the template writer last.
                log.exception("%s script failed, trying the next writer", provider)
        if script is None:
            combined = "\n".join([med.prompt_text, transcript, *(t for _, t in files)])
            if images and not combined.strip():
                combined = "I shared a photo of a place that calms me."
            script = write_fallback_script(
                combined, med.technique, length_min, name,
                profile.liked_techniques if profile else [], profile.disliked_techniques if profile else [],
            )
        segments = [seg.model_dump() for seg in script.segments if seg.text.strip()]
        est = int(sum(len(x["text"].split()) / 2.2 + x["pause_sec"] for x in segments))
        _set(db, med, title=script.title[:200], summary=script.summary, why_for_you=script.why_for_you,
             technique=script.technique, script=segments, duration_sec=est, source=source)

        if tts.provider() != "device":
            _set(db, med, status="narrating")
            clips = [(tts.synthesize(x["text"], med.voice), x["pause_sec"]) for x in segments]
            _set(db, med, status="mixing")
            out = s.media_dir / str(med.user_id) / f"meditation-{med.id}.mp3"
            total = audio.mix(clips, out)
            _set(db, med, audio_path=str(out), duration_sec=int(total), narration=tts.provider())
        else:
            _set(db, med, narration="device")
        _set(db, med, status="ready")
    except Exception as exc:  # surface any failure to the user
        log.exception("generation failed")
        db.rollback()
        _set(db, med, status="failed", error=str(exc)[:500] or "Something went wrong")
    finally:
        db.close()
