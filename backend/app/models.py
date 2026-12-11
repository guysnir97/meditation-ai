from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    profile: Mapped["Profile"] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")


class Profile(Base):
    __tablename__ = "profiles"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    experience_level: Mapped[str] = mapped_column(String(32), default="beginner")
    goals: Mapped[list] = mapped_column(JSON, default=list)
    liked_techniques: Mapped[list] = mapped_column(JSON, default=list)
    disliked_techniques: Mapped[list] = mapped_column(JSON, default=list)
    preferred_voice: Mapped[str] = mapped_column(String(32), default="calm-female")
    preferred_length_min: Mapped[int] = mapped_column(Integer, default=10)
    story: Mapped[str] = mapped_column(Text, default="")
    onboarded: Mapped[bool] = mapped_column(Boolean, default=False)
    breathing_guide: Mapped[bool] = mapped_column(Boolean, default=True)
    use_name: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)

    user: Mapped[User] = relationship(back_populates="profile")


class Meditation(Base):
    __tablename__ = "meditations"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200), default="Your meditation")
    summary: Mapped[str] = mapped_column(Text, default="")
    why_for_you: Mapped[str] = mapped_column(Text, default="")
    technique: Mapped[str] = mapped_column(String(40), default="auto")
    duration_sec: Mapped[int] = mapped_column(Integer, default=600)
    voice: Mapped[str] = mapped_column(String(32), default="calm-female")
    background: Mapped[str] = mapped_column(String(32), default="ambient")
    status: Mapped[str] = mapped_column(String(20), default="queued")
    error: Mapped[str] = mapped_column(Text, default="")
    prompt_text: Mapped[str] = mapped_column(Text, default="")
    transcript: Mapped[str] = mapped_column(Text, default="")
    script: Mapped[list] = mapped_column(JSON, default=list)
    audio_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    narration: Mapped[str] = mapped_column(String(20), default="device")
    source: Mapped[str] = mapped_column(String(20), default="template")
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)

    assets: Mapped[list["MediaAsset"]] = relationship(back_populates="meditation")


class MediaAsset(Base):
    __tablename__ = "media_assets"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    meditation_id: Mapped[int | None] = mapped_column(ForeignKey("meditations.id", ondelete="SET NULL"), nullable=True)
    kind: Mapped[str] = mapped_column(String(16))  # image | audio | file
    filename: Mapped[str] = mapped_column(String(255))
    mime_type: Mapped[str] = mapped_column(String(120))
    path: Mapped[str] = mapped_column(String(500))
    extracted_text: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    meditation: Mapped[Meditation | None] = relationship(back_populates="assets")


class SessionLog(Base):
    __tablename__ = "sessions_log"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    meditation_id: Mapped[int | None] = mapped_column(ForeignKey("meditations.id", ondelete="SET NULL"), nullable=True)
    mood_before: Mapped[int | None] = mapped_column(Integer, nullable=True)
    mood_after: Mapped[int | None] = mapped_column(Integer, nullable=True)
    note: Mapped[str] = mapped_column(Text, default="")
    listened_sec: Mapped[int] = mapped_column(Integer, default=0)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)
