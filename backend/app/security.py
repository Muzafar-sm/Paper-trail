from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import jwt
from passlib.context import CryptContext

from app.config import get_settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    # bcrypt truncates at 72 bytes; validate length in schemas before hashing
    return pwd_context.hash(password)


def verify_password(plain: str, password_hash: str | None) -> bool:
    if not password_hash:
        return False
    return pwd_context.verify(plain, password_hash)


def create_access_token(user_id: uuid.UUID, *, expires_minutes: int | None = None) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes if expires_minutes is not None else settings.access_token_expire_minutes
    )
    payload = {"sub": str(user_id), "exp": expire, "iat": datetime.now(timezone.utc)}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> uuid.UUID:
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        sub = payload.get("sub")
        if not sub:
            raise jwt.InvalidTokenError("Missing subject")
        return uuid.UUID(str(sub))
    except (jwt.PyJWTError, ValueError) as exc:
        raise ValueError("Invalid or expired token") from exc
