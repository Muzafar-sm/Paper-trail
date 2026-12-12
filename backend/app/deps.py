from __future__ import annotations

import uuid
from typing import Literal

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Document, DocumentShare, SharePermission, User
from app.security import decode_access_token

Role = Literal["owner", "edit", "view"]

PERMISSION_RANK = {
    "view": 1,
    "edit": 2,
    "owner": 3,
}

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        user_id = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unknown user",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def resolve_document_role(db: Session, document: Document, user: User) -> Role | None:
    if document.owner_id == user.id:
        return "owner"
    share = db.scalar(
        select(DocumentShare).where(
            DocumentShare.document_id == document.id,
            DocumentShare.user_id == user.id,
        )
    )
    if share is None:
        return None
    return share.permission.value  # type: ignore[return-value]


def require_document_access(
    db: Session,
    document_id: uuid.UUID,
    user: User,
    min_permission: Literal["view", "edit", "owner"] = "view",
    *,
    not_found_for_denied: bool = True,
) -> tuple[Document, Role]:
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    role = resolve_document_role(db, document, user)
    if role is None:
        if not_found_for_denied:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    if PERMISSION_RANK[role] < PERMISSION_RANK[min_permission]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permission")

    return document, role


def permission_allows_edit(permission: SharePermission | str) -> bool:
    value = permission.value if isinstance(permission, SharePermission) else permission
    return value == SharePermission.edit.value
