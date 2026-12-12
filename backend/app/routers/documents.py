from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_document_access, resolve_document_role
from app.import_utils import file_to_tiptap
from app.models import Document, DocumentShare, User
from app.schemas import (
    EMPTY_TIPTAP_DOC,
    DocumentCreate,
    DocumentListItem,
    DocumentOut,
    DocumentUpdate,
)

router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("", response_model=list[DocumentListItem])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[DocumentListItem]:
    shared_ids = select(DocumentShare.document_id).where(DocumentShare.user_id == current_user.id)
    docs = db.scalars(
        select(Document)
        .where(or_(Document.owner_id == current_user.id, Document.id.in_(shared_ids)))
        .order_by(Document.updated_at.desc())
    ).all()

    items: list[DocumentListItem] = []
    for doc in docs:
        role = resolve_document_role(db, doc, current_user)
        assert role is not None
        items.append(
            DocumentListItem(
                id=doc.id,
                title=doc.title,
                owner_id=doc.owner_id,
                role=role,
                updated_at=doc.updated_at,
                created_at=doc.created_at,
            )
        )
    return items


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def create_document(
    body: DocumentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentOut:
    doc = Document(
        title=(body.title or "Untitled").strip() or "Untitled",
        content=body.content or EMPTY_TIPTAP_DOC,
        owner_id=current_user.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return DocumentOut(
        id=doc.id,
        title=doc.title,
        content=doc.content,
        owner_id=doc.owner_id,
        role="owner",
        updated_at=doc.updated_at,
        created_at=doc.created_at,
    )


@router.post("/import", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def import_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentOut:
    filename = file.filename or "import.txt"
    raw = await file.read()
    try:
        title, content = file_to_tiptap(filename, raw)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    doc = Document(title=title, content=content, owner_id=current_user.id)
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return DocumentOut(
        id=doc.id,
        title=doc.title,
        content=doc.content,
        owner_id=doc.owner_id,
        role="owner",
        updated_at=doc.updated_at,
        created_at=doc.created_at,
    )


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentOut:
    doc, role = require_document_access(db, document_id, current_user, "view")
    return DocumentOut(
        id=doc.id,
        title=doc.title,
        content=doc.content,
        owner_id=doc.owner_id,
        role=role,
        updated_at=doc.updated_at,
        created_at=doc.created_at,
    )


@router.patch("/{document_id}", response_model=DocumentOut)
def update_document(
    document_id: uuid.UUID,
    body: DocumentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentOut:
    doc, role = require_document_access(db, document_id, current_user, "edit")
    if body.title is not None:
        doc.title = body.title
    if body.content is not None:
        doc.content = body.content
    doc.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(doc)
    return DocumentOut(
        id=doc.id,
        title=doc.title,
        content=doc.content,
        owner_id=doc.owner_id,
        role=role,
        updated_at=doc.updated_at,
        created_at=doc.created_at,
    )


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    doc, _ = require_document_access(db, document_id, current_user, "owner")
    db.delete(doc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
