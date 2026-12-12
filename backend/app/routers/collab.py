from __future__ import annotations

import base64
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user, require_document_access
from app.models import Document, DocumentCollabState, User
from app.schemas import CollabAuthorizeOut, CollabStateIn, CollabStateOut, color_for_user

router = APIRouter(tags=["collab"])


def require_internal_secret(x_internal_secret: str | None = Header(default=None, alias="X-Internal-Secret")) -> None:
    settings = get_settings()
    if not x_internal_secret or x_internal_secret != settings.collab_internal_secret:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid internal secret")


@router.get("/collab/authorize/{document_id}", response_model=CollabAuthorizeOut)
def authorize_collab(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CollabAuthorizeOut:
    _, role = require_document_access(db, document_id, current_user, "view")
    return CollabAuthorizeOut(
        user_id=current_user.id,
        display_name=current_user.display_name,
        email=current_user.email,
        role=role,
        can_edit=role in ("owner", "edit"),
        color=color_for_user(current_user.id),
    )


@router.get("/internal/collab/{document_id}/state", response_model=CollabStateOut)
def get_collab_state(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: None = Depends(require_internal_secret),
) -> CollabStateOut:
    doc = db.get(Document, document_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    row = db.get(DocumentCollabState, document_id)
    return CollabStateOut(
        document_id=document_id,
        state_b64=base64.b64encode(row.state).decode("ascii") if row else None,
        content=doc.content,
    )


@router.put("/internal/collab/{document_id}/state", response_model=CollabStateOut)
def put_collab_state(
    document_id: uuid.UUID,
    body: CollabStateIn,
    db: Session = Depends(get_db),
    _: None = Depends(require_internal_secret),
) -> CollabStateOut:
    doc = db.get(Document, document_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    try:
        raw = base64.b64decode(body.state_b64)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid state_b64") from exc

    row = db.get(DocumentCollabState, document_id)
    now = datetime.now(timezone.utc)

    if row is not None and body.if_absent:
        # Concurrent first-open seed — keep the row that won.
        return CollabStateOut(
            document_id=document_id,
            state_b64=base64.b64encode(row.state).decode("ascii"),
            content=doc.content,
        )

    if row is None:
        row = DocumentCollabState(document_id=document_id, state=raw, updated_at=now)
        db.add(row)
        if body.content is not None:
            doc.content = body.content
            doc.updated_at = now
        try:
            db.commit()
        except Exception:
            db.rollback()
            existing = db.get(DocumentCollabState, document_id)
            if existing is None:
                raise
            return CollabStateOut(
                document_id=document_id,
                state_b64=base64.b64encode(existing.state).decode("ascii"),
                content=doc.content,
            )
    else:
        row.state = raw
        row.updated_at = now
        if body.content is not None:
            doc.content = body.content
            doc.updated_at = now
        db.commit()

    db.refresh(doc)
    db.refresh(row)
    return CollabStateOut(
        document_id=document_id,
        state_b64=base64.b64encode(row.state).decode("ascii"),
        content=doc.content,
    )
