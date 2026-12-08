"""Join narrated clips and silences into one MP3 with ffmpeg."""
import subprocess
import tempfile
import wave
from pathlib import Path

RATE = 24000


def _to_wav(mp3: bytes, out: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(RATE), "-sample_fmt", "s16", str(out)],
        input=mp3, check=True,
    )


def mix(clips: list[tuple[bytes, float]], out_mp3: Path) -> float:
    """clips: (mp3 bytes, pause seconds after). Returns total duration in seconds."""
    with tempfile.TemporaryDirectory() as tmp:
        tmpdir = Path(tmp)
        joined = tmpdir / "joined.wav"
        frames = 0
        with wave.open(str(joined), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            lead = int(RATE * 1.5)
            w.writeframes(b"\x00\x00" * lead)
            frames += lead
            for i, (mp3, pause) in enumerate(clips):
                part = tmpdir / f"{i}.wav"
                _to_wav(mp3, part)
                with wave.open(str(part), "rb") as r:
                    data = r.readframes(r.getnframes())
                    w.writeframes(data)
                    frames += r.getnframes()
                silence = int(RATE * max(pause, 0.4))
                w.writeframes(b"\x00\x00" * silence)
                frames += silence
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(joined), "-codec:a", "libmp3lame", "-b:a", "96k", str(out_mp3)],
            check=True,
        )
    return frames / RATE
