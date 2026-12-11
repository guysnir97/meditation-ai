from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import SessionLog, User
from ..schemas import ConfigOut, InsightsOut, SessionIn
from ..security import current_user
from ..services import tts

router = APIRouter(prefix="/api", tags=["sessions"])


@router.get("/config", response_model=ConfigOut)
def config():
    s = get_settings()
    return ConfigOut(
        ai_enabled=s.ai_enabled, script_provider=s.script_provider, daily_limit=s.daily_meditation_limit,
        tts_provider=tts.provider(), server_transcription=bool(s.openai_api_key),
    )


@router.post("/sessions", status_code=201)
def log_session(body: SessionIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = SessionLog(user_id=user.id, **body.model_dump())
    db.add(row)
    db.commit()
    return {"id": row.id}


@router.get("/insights", response_model=InsightsOut)
def insights(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(SessionLog).filter(SessionLog.user_id == user.id).all()
    today = datetime.now(timezone.utc).date()

    def day(r):
        d = r.completed_at
        return (d if d.tzinfo else d.replace(tzinfo=timezone.utc)).date()

    days = {day(r) for r in rows if r.listened_sec >= 60}
    streak, cursor = 0, today
    if cursor not in days:
        cursor -= timedelta(days=1)
    while cursor in days:
        streak += 1
        cursor -= timedelta(days=1)
    week = [0] * 7
    for r in rows:
        delta = (today - day(r)).days
        if 0 <= delta < 7:
            week[6 - delta] += r.listened_sec
    lifts = [r.mood_after - r.mood_before for r in rows if r.mood_after and r.mood_before]
    return InsightsOut(
        streak_days=streak,
        total_minutes=round(sum(r.listened_sec for r in rows) / 60),
        minutes_this_week=round(sum(week) / 60),
        sessions_count=len(rows),
        avg_mood_lift=round(sum(lifts) / len(lifts), 1) if lifts else None,
        week=[round(x / 60) for x in week],
    )
