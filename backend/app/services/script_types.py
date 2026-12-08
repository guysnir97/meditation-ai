from pydantic import BaseModel, Field


class ScriptSegment(BaseModel):
    text: str = Field(description="One or two sentences the narrator says aloud")
    pause_sec: float = Field(description="Seconds of silence after this line")


class GeneratedScript(BaseModel):
    title: str = Field(description="Short evocative title, max 6 words")
    summary: str = Field(description="One sentence describing the session")
    why_for_you: str = Field(description="One sentence, addressed to the user, on how this reflects what they shared")
    technique: str = Field(description="breath, body-scan, visualization, loving-kindness, sleep or open-awareness")
    segments: list[ScriptSegment]


WORDS_PER_SEC = 2.2


def fit_length(script: GeneratedScript, length_min: int) -> GeneratedScript:
    """Open models are loose with timing: stretch or shrink the pauses so the session hits its length."""
    script.segments = [seg for seg in script.segments if seg.text.strip()]
    if not script.segments:
        return script
    speech = sum(len(seg.text.split()) / WORDS_PER_SEC for seg in script.segments)
    pauses = sum(max(seg.pause_sec, 0) for seg in script.segments)
    room = max(length_min * 60 - speech, 0)
    if pauses <= 0:
        for seg in script.segments:
            seg.pause_sec = round(room / len(script.segments), 1)
    else:
        for seg in script.segments:
            seg.pause_sec = round(min(max(seg.pause_sec, 0) * room / pauses, 120), 1)
    return script
