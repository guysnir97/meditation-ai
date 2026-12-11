from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import MediaAsset, Meditation, User
from ..schemas import MeditationCreate, MeditationOut, MeditationPatch
from ..security import current_user
from ..services.pipeline import run_generation

router = APIRouter(prefix="/api/meditations", tags=["meditations"])


def out(m: Meditation) -> MeditationOut:
    o = MeditationOut.model_validate(m)
    o.audio_url = f"/api/meditations/{m.id}/audio" if m.audio_path else None
    return o


def used_today(user: User, db: Session) -> int:
    """Meditations this user started today (UTC). Failed ones don't count."""
    start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    return (
        db.query(Meditation)
        .filter(Meditation.user_id == user.id, Meditation.created_at >= start, Meditation.status != "failed")
        .count()
    )


def _own(mid: int, user: User, db: Session) -> Meditation:
    m = db.get(Meditation, mid)
    if m is None or m.user_id != user.id:
        raise HTTPException(404, "Meditation not found")
    return m


@router.post("", response_model=MeditationOut, status_code=201)
def create(body: MeditationCreate, bg: BackgroundTasks, user: User = Depends(current_user), db: Session = Depends(get_db)):
    limit = get_settings().daily_meditation_limit
    if limit > 0 and used_today(user, db) >= limit:
        raise HTTPException(
            429, f"You've made your {limit} free meditations for today. Replay any of them from your library, "
            "or come back tomorrow for new ones.",
        )
    assets = db.query(MediaAsset).filter(MediaAsset.id.in_(body.asset_ids), MediaAsset.user_id == user.id).all() if body.asset_ids else []
    if not (body.text.strip() or body.transcript.strip() or assets):
        raise HTTPException(422, "Tell me a little about what you need: write, speak, or add a photo or file")
    m = Meditation(
        user_id=user.id, prompt_text=body.text.strip(), transcript=body.transcript.strip(), technique=body.technique,
        voice=body.voice, background=body.background, duration_sec=body.length_min * 60,
    )
    db.add(m)
    db.flush()
    for a in assets:
        a.meditation_id = m.id
    db.commit()
    bg.add_task(run_generation, m.id, body.length_min)
    return out(m)


@router.get("", response_model=list[MeditationOut])
def list_all(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(Meditation).filter(Meditation.user_id == user.id).order_by(Meditation.created_at.desc()).all()
    return [out(m) for m in rows]


@router.get("/{mid}", response_model=MeditationOut)
def get_one(mid: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return out(_own(mid, user, db))


@router.patch("/{mid}", response_model=MeditationOut)
def patch(mid: int, body: MeditationPatch, user: User = Depends(current_user), db: Session = Depends(get_db)):
    m = _own(mid, user, db)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(m, k, v)
    db.commit()
    return out(m)


@router.delete("/{mid}", status_code=204)
def delete(mid: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    m = _own(mid, user, db)
    if m.audio_path:
        Path(m.audio_path).unlink(missing_ok=True)
    db.delete(m)
    db.commit()


@router.get("/{mid}/audio")
def audio(mid: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    m = _own(mid, user, db)
    if not m.audio_path or not Path(m.audio_path).exists():
        raise HTTPException(404, "No audio for this meditation")
    return FileResponse(m.audio_path, media_type="audio/mpeg", filename=f"{m.title}.mp3")
