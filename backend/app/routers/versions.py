from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_document_access
from app.models import Document, DocumentVersion, User
from app.schemas import VersionCreate, VersionOut

router = APIRouter(prefix="/documents/{document_id}/versions", tags=["versions"])


@router.get("", response_model=list[VersionOut])
def list_versions(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[DocumentVersion]:
    require_document_access(db, document_id, current_user, "view")
    return list(
        db.scalars(
            select(DocumentVersion)
            .where(DocumentVersion.document_id == document_id)
            .order_by(DocumentVersion.created_at.desc())
        ).all()
    )


@router.post("", response_model=VersionOut, status_code=status.HTTP_201_CREATED)
def create_version(
    document_id: uuid.UUID,
    body: VersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentVersion:
    doc, _ = require_document_access(db, document_id, current_user, "edit")
    content = body.content if body.content is not None else doc.content
    version = DocumentVersion(
        document_id=document_id,
        author_id=current_user.id,
        content=content,
        label=(body.label or "Snapshot").strip() or "Snapshot",
    )
    db.add(version)
    db.commit()
    db.refresh(version)
    return version


@router.get("/{version_id}", response_model=VersionOut)
def get_version(
    document_id: uuid.UUID,
    version_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentVersion:
    require_document_access(db, document_id, current_user, "view")
    version = db.get(DocumentVersion, version_id)
    if version is None or version.document_id != document_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Version not found")
    return version


@router.post("/{version_id}/restore", response_model=VersionOut)
def restore_version(
    document_id: uuid.UUID,
    version_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentVersion:
    doc, _ = require_document_access(db, document_id, current_user, "owner")
    version = db.get(DocumentVersion, version_id)
    if version is None or version.document_id != document_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Version not found")

    # Apply restored content to document mirror; collab clients should reload / re-seed
    doc.content = version.content
    doc.updated_at = datetime.now(timezone.utc)

    # Drop Yjs state so next connect re-seeds from restored JSON (idempotent migration)
    from app.models import DocumentCollabState

    state = db.get(DocumentCollabState, document_id)
    if state is not None:
        db.delete(state)

    restore_record = DocumentVersion(
        document_id=document_id,
        author_id=current_user.id,
        content=version.content,
        label=f"Restored: {version.label}",
    )
    db.add(restore_record)
    db.commit()
    db.refresh(restore_record)
    return restore_record
