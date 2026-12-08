import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import MediaAsset, User
from ..schemas import AssetOut
from ..security import current_user
from ..services import tts
from ..services.extract import extract_text

router = APIRouter(prefix="/api", tags=["uploads"])

MAX_BYTES = 15 * 1024 * 1024
IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
FILE_TYPES = {"application/pdf", "text/plain", "text/markdown"}


def _kind(mime: str, name: str) -> str | None:
    if mime in IMAGE_TYPES:
        return "image"
    if mime.startswith("audio/") or mime == "video/webm":
        return "audio"
    if mime in FILE_TYPES or Path(name).suffix.lower() in {".pdf", ".txt", ".md"}:
        return "file"
    return None


async def _save(upload: UploadFile, user: User, db: Session) -> MediaAsset:
    mime = (upload.content_type or "").split(";")[0]
    name = Path(upload.filename or "upload").name
    kind = _kind(mime, name)
    if kind is None:
        raise HTTPException(415, "Use a photo (JPG, PNG, WebP), a voice note, or a PDF, TXT or MD file")
    data = await upload.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Files can be up to 15 MB")
    folder = get_settings().media_dir / str(user.id) / "uploads"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{uuid.uuid4().hex}{Path(name).suffix.lower()}"
    path.write_bytes(data)
    asset = MediaAsset(user_id=user.id, kind=kind, filename=name, mime_type=mime or "application/octet-stream", path=str(path))
    if kind == "file":
        asset.extracted_text = await run_in_threadpool(extract_text, path, mime)
    db.add(asset)
    db.commit()
    return asset


@router.post("/uploads", response_model=AssetOut)
async def upload(file: UploadFile = File(...), user: User = Depends(current_user), db: Session = Depends(get_db)):
    return await _save(file, user, db)


@router.post("/transcribe", response_model=AssetOut)
async def transcribe(file: UploadFile = File(...), user: User = Depends(current_user), db: Session = Depends(get_db)):
    asset = await _save(file, user, db)
    if asset.kind != "audio":
        raise HTTPException(415, "Send an audio recording")
    try:
        asset.extracted_text = await run_in_threadpool(tts.transcribe, Path(asset.path), asset.mime_type)
        db.commit()
    except RuntimeError:
        pass  # no server transcription; the recording is still kept
    return asset
