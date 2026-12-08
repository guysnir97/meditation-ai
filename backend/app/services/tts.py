"""Text to speech adapters. Each returns MP3 bytes for one line."""
import httpx

from ..config import get_settings

OPENAI_VOICES = {"calm-female": "shimmer", "calm-male": "onyx", "warm-female": "nova", "warm-male": "ash"}
ELEVEN_VOICES = {  # ElevenLabs premade voice ids
    "calm-female": "21m00Tcm4TlvDq8ikWAM",
    "calm-male": "pNInz6obpgDQGcFmaJgB",
    "warm-female": "EXAVITQu4vr4xnSDxMaL",
    "warm-male": "ErXwobaYiN019PkySvjV",
}
INSTRUCTIONS = "Speak slowly, softly and warmly, like a calm meditation teacher. Leave gentle space between phrases."


def provider() -> str:
    s = get_settings()
    if s.tts_provider == "openai" and s.openai_api_key:
        return "openai"
    if s.tts_provider == "elevenlabs" and s.elevenlabs_api_key:
        return "elevenlabs"
    return "device"


def synthesize(text: str, voice: str) -> bytes:
    s = get_settings()
    p = provider()
    if p == "openai":
        from openai import OpenAI

        client = OpenAI(api_key=s.openai_api_key)
        resp = client.audio.speech.create(
            model=s.openai_tts_model,
            voice=OPENAI_VOICES.get(voice, "shimmer"),
            input=text,
            instructions=INSTRUCTIONS,
            response_format="mp3",
        )
        return resp.read()
    if p == "elevenlabs":
        vid = ELEVEN_VOICES.get(voice, ELEVEN_VOICES["calm-female"])
        r = httpx.post(
            f"https://api.elevenlabs.io/v1/text-to-speech/{vid}",
            headers={"xi-api-key": s.elevenlabs_api_key},
            json={"text": text, "model_id": "eleven_multilingual_v2",
                  "voice_settings": {"stability": 0.7, "similarity_boost": 0.7, "speed": 0.85}},
            timeout=60,
        )
        r.raise_for_status()
        return r.content
    raise RuntimeError("No server narration provider configured")


def transcribe(path, mime: str) -> str:
    s = get_settings()
    if not s.openai_api_key:
        raise RuntimeError("Server transcription is not configured")
    from openai import OpenAI

    client = OpenAI(api_key=s.openai_api_key)
    with open(path, "rb") as f:
        result = client.audio.transcriptions.create(model=s.openai_transcribe_model, file=f)
    return result.text
