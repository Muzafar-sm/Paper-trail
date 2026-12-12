"""Seed clearly identified demo accounts and sample shared documents.

Demo accounts are idempotent: fixed UUIDs, never duplicated on restart.
They receive password hashes so they can also sign in normally if needed.
One-click demo login goes through POST /api/auth/demo and issues a JWT.
"""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Document, DocumentShare, SharePermission, User
from app.schemas import EMPTY_TIPTAP_DOC
from app.security import hash_password

ALICE_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
BOB_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")
CAROL_ID = uuid.UUID("33333333-3333-3333-3333-333333333333")

# Known demo passwords (assessment only — also available via one-click demo login)
DEMO_PASSWORD = "demo-pass-123"

DEMO_USERS = [
    {
        "id": ALICE_ID,
        "email": "alice@papertrail.demo",
        "display_name": "Alice Writer",
        "key": "alice",
    },
    {
        "id": BOB_ID,
        "email": "bob@papertrail.demo",
        "display_name": "Bob Editor",
        "key": "bob",
    },
    {
        "id": CAROL_ID,
        "email": "carol@papertrail.demo",
        "display_name": "Carol Viewer",
        "key": "carol",
    },
]

DEMO_ACCOUNT_IDS = {
    "alice": ALICE_ID,
    "bob": BOB_ID,
    "carol": CAROL_ID,
}

SAMPLE_DOC_ID = uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")


def seed_demo_data(db: Session) -> None:
    demo_hash = hash_password(DEMO_PASSWORD)
    for data in DEMO_USERS:
        existing = db.get(User, data["id"])
        if existing is None:
            db.add(
                User(
                    id=data["id"],
                    email=data["email"],
                    display_name=data["display_name"],
                    password_hash=demo_hash,
                    is_demo=True,
                )
            )
        else:
            existing.is_demo = True
            if not existing.password_hash:
                existing.password_hash = demo_hash
            # Preserve email/display_name/id — do not create duplicates
    db.commit()

    sample = db.get(Document, SAMPLE_DOC_ID)
    if sample is None:
        sample = Document(
            id=SAMPLE_DOC_ID,
            title="Welcome to Papertrail",
            content={
                "type": "doc",
                "content": [
                    {
                        "type": "heading",
                        "attrs": {"level": 1},
                        "content": [{"type": "text", "text": "Welcome to Papertrail"}],
                    },
                    {
                        "type": "paragraph",
                        "content": [
                            {
                                "type": "text",
                                "text": "This demo document is owned by Alice. Bob has edit access; Carol has view access.",
                            }
                        ],
                    },
                    {
                        "type": "paragraph",
                        "content": [
                            {
                                "type": "text",
                                "text": "Use Continue as Alice / Bob / Carol on the sign-in page to explore sharing.",
                            }
                        ],
                    },
                ],
            },
            owner_id=ALICE_ID,
        )
        db.add(sample)
        db.commit()

    # Ensure shares exist even if sample doc already existed without them
    for user_id, permission in (
        (BOB_ID, SharePermission.edit),
        (CAROL_ID, SharePermission.view),
    ):
        share = db.scalar(
            select(DocumentShare).where(
                DocumentShare.document_id == SAMPLE_DOC_ID,
                DocumentShare.user_id == user_id,
            )
        )
        if share is None and db.get(Document, SAMPLE_DOC_ID) is not None:
            db.add(
                DocumentShare(
                    document_id=SAMPLE_DOC_ID,
                    user_id=user_id,
                    permission=permission,
                )
            )
    db.commit()

    assert EMPTY_TIPTAP_DOC["type"] == "doc"
