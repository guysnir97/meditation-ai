from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Technique = Literal["auto", "breath", "body-scan", "visualization", "loving-kindness", "sleep", "open-awareness"]


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(default="", max_length=120)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    display_name: str


class TokenOut(BaseModel):
    token: str
    user: UserOut


class ProfileIO(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    experience_level: Literal["new", "beginner", "intermediate", "experienced"] = "beginner"
    goals: list[str] = []
    liked_techniques: list[str] = []
    disliked_techniques: list[str] = []
    preferred_voice: str = "calm-female"
    preferred_length_min: int = Field(default=10, ge=2, le=30)
    story: str = Field(default="", max_length=5000)
    onboarded: bool = False
    breathing_guide: bool = True  # show the breathe in / breathe out guide in the player
    use_name: bool = True  # let the narrator address the listener by name


class AssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    kind: str
    filename: str
    mime_type: str
    extracted_text: str


class Segment(BaseModel):
    text: str
    pause_sec: float = 0


class MeditationCreate(BaseModel):
    text: str = Field(default="", max_length=8000)
    transcript: str = Field(default="", max_length=8000)
    asset_ids: list[int] = []
    length_min: int = Field(default=10, ge=2, le=30)
    technique: Technique = "auto"
    voice: str = Field(default="calm-female", max_length=32)
    background: Literal["ambient", "melodic", "nature", "none", "rain", "ocean", "bowls"] = "ambient"


class MeditationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    summary: str
    why_for_you: str
    technique: str
    duration_sec: int
    voice: str
    background: str
    status: str
    error: str
    prompt_text: str
    transcript: str
    script: list[Segment]
    audio_url: str | None = None
    narration: str
    source: str
    is_favorite: bool
    created_at: datetime


class MeditationPatch(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    is_favorite: bool | None = None


class SessionIn(BaseModel):
    meditation_id: int | None = None
    mood_before: int | None = Field(default=None, ge=1, le=5)
    mood_after: int | None = Field(default=None, ge=1, le=5)
    note: str = Field(default="", max_length=2000)
    listened_sec: int = Field(default=0, ge=0)


class InsightsOut(BaseModel):
    streak_days: int
    total_minutes: int
    minutes_this_week: int
    sessions_count: int
    avg_mood_lift: float | None
    week: list[int]  # minutes per day, oldest first, 7 entries


class ConfigOut(BaseModel):
    ai_enabled: bool
    script_provider: str  # template | ollama | groq | gemini | openai | anthropic
    daily_limit: int  # free meditations per user per day, 0 = unlimited
    tts_provider: str
    server_transcription: bool
