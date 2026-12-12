from __future__ import annotations

import re
import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.models import SharePermission


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    display_name: str
    is_demo: bool = False


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    confirm_password: str

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        name = v.strip()
        if not name:
            raise ValueError("Full name is required")
        return name

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Password must include letters and numbers")
        return v

    @model_validator(mode="after")
    def passwords_match(self) -> SignupRequest:
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class SigninRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class DemoLoginRequest(BaseModel):
    account: Literal["alice", "bob", "carol"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class DocumentCreate(BaseModel):
    title: str | None = "Untitled"
    content: dict[str, Any] | None = None


class DocumentUpdate(BaseModel):
    title: str | None = None
    content: dict[str, Any] | None = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, v: str | None) -> str | None:
        if v is None:
            return v
        title = v.strip()
        if not title:
            raise ValueError("Title cannot be empty")
        return title


class DocumentListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    owner_id: uuid.UUID
    role: Literal["owner", "edit", "view"]
    updated_at: datetime
    created_at: datetime


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    content: dict[str, Any]
    owner_id: uuid.UUID
    role: Literal["owner", "edit", "view"]
    updated_at: datetime
    created_at: datetime


class ShareCreate(BaseModel):
    user_id: uuid.UUID
    permission: SharePermission = SharePermission.view


class ShareUpdate(BaseModel):
    permission: SharePermission


class ShareOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    document_id: uuid.UUID
    user_id: uuid.UUID
    permission: SharePermission
    created_at: datetime
    user: UserOut | None = None


class HealthOut(BaseModel):
    status: str = Field(default="ok")


class CollabAuthorizeOut(BaseModel):
    user_id: uuid.UUID
    display_name: str
    email: str
    role: Literal["owner", "edit", "view"]
    can_edit: bool
    color: str


class CollabStateOut(BaseModel):
    document_id: uuid.UUID
    state_b64: str | None
    content: dict[str, Any]


class CollabStateIn(BaseModel):
    state_b64: str
    content: dict[str, Any] | None = None
    # When true, only insert if no Yjs row exists (idempotent first-open seed).
    if_absent: bool = False


class VersionCreate(BaseModel):
    label: str | None = "Snapshot"
    content: dict[str, Any] | None = None


class VersionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    document_id: uuid.UUID
    author_id: uuid.UUID | None
    content: dict[str, Any]
    label: str
    created_at: datetime


EMPTY_TIPTAP_DOC: dict[str, Any] = {
    "type": "doc",
    "content": [{"type": "paragraph"}],
}

COLLAB_COLORS = [
    "#0f766e",
    "#b45309",
    "#1d4ed8",
    "#be123c",
    "#7c3aed",
    "#047857",
    "#c2410c",
    "#0369a1",
]


def color_for_user(user_id: uuid.UUID) -> str:
    h = 0
    for ch in str(user_id):
        h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    return COLLAB_COLORS[h % len(COLLAB_COLORS)]

