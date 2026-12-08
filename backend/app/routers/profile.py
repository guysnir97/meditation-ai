from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Profile, User
from ..schemas import ProfileIO
from ..security import current_user

router = APIRouter(prefix="/api/profile", tags=["profile"])


def _ensure(user: User, db: Session) -> Profile:
    if user.profile is None:
        user.profile = Profile()
        db.commit()
    return user.profile


@router.get("", response_model=ProfileIO)
def get_profile(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _ensure(user, db)


@router.put("", response_model=ProfileIO)
def put_profile(body: ProfileIO, user: User = Depends(current_user), db: Session = Depends(get_db)):
    p = _ensure(user, db)
    for k, v in body.model_dump().items():
        setattr(p, k, v)
    db.commit()
    return p
