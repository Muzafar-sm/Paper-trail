from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.schemas import DemoLoginRequest, SigninRequest, SignupRequest, TokenResponse, UserOut
from app.security import create_access_token, hash_password, verify_password
from app.seed import DEMO_ACCOUNT_IDS

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_for(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(user.id),
        user=UserOut.model_validate(user),
    )


@router.post("/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def signup(body: SignupRequest, db: Session = Depends(get_db)) -> TokenResponse:
    email = body.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        email=email,
        display_name=body.full_name,
        password_hash=hash_password(body.password),
        is_demo=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _token_for(user)


@router.post("/signin", response_model=TokenResponse)
def signin(body: SigninRequest, db: Session = Depends(get_db)) -> TokenResponse:
    email = body.email.lower().strip()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    return _token_for(user)


@router.post("/demo", response_model=TokenResponse)
def demo_login(body: DemoLoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    user_id = DEMO_ACCOUNT_IDS[body.account]
    user = db.get(User, user_id)
    if user is None or not user.is_demo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo account not found")
    return _token_for(user)


@router.get("/me", response_model=UserOut)
def auth_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
