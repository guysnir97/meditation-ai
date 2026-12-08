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
