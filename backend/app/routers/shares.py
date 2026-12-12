from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user, require_document_access
from app.models import DocumentShare, User
from app.schemas import ShareCreate, ShareOut, ShareUpdate

router = APIRouter(prefix="/documents/{document_id}/shares", tags=["shares"])


@router.get("", response_model=list[ShareOut])
def list_shares(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[DocumentShare]:
    require_document_access(db, document_id, current_user, "owner", not_found_for_denied=False)
    shares = db.scalars(
        select(DocumentShare)
        .options(joinedload(DocumentShare.user))
        .where(DocumentShare.document_id == document_id)
        .order_by(DocumentShare.created_at)
    ).unique().all()
    return list(shares)


@router.post("", response_model=ShareOut, status_code=status.HTTP_201_CREATED)
def create_share(
    document_id: uuid.UUID,
    body: ShareCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentShare:
    doc, _ = require_document_access(db, document_id, current_user, "owner", not_found_for_denied=False)

    if body.user_id == current_user.id or body.user_id == doc.owner_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot share with the owner")

    target = db.get(User, body.user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    existing = db.scalar(
        select(DocumentShare).where(
            DocumentShare.document_id == document_id,
            DocumentShare.user_id == body.user_id,
        )
    )
    if existing:
        existing.permission = body.permission
        db.commit()
        db.refresh(existing)
        _ = existing.user
        return existing

    share = DocumentShare(
        document_id=document_id,
        user_id=body.user_id,
        permission=body.permission,
    )
    db.add(share)
    db.commit()
    db.refresh(share)
    _ = share.user
    return share


@router.patch("/{share_id}", response_model=ShareOut)
def update_share(
    document_id: uuid.UUID,
    share_id: uuid.UUID,
    body: ShareUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentShare:
    require_document_access(db, document_id, current_user, "owner", not_found_for_denied=False)
    share = db.get(DocumentShare, share_id)
    if share is None or share.document_id != document_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share not found")
    share.permission = body.permission
    db.commit()
    db.refresh(share)
    _ = share.user
    return share


@router.delete("/{share_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_share(
    document_id: uuid.UUID,
    share_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    require_document_access(db, document_id, current_user, "owner", not_found_for_denied=False)
    share = db.get(DocumentShare, share_id)
    if share is None or share.document_id != document_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share not found")
    revoked_user_id = share.user_id
    db.delete(share)
    db.commit()
    from app.collab_notify import notify_disconnect

    notify_disconnect(document_id, revoked_user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
