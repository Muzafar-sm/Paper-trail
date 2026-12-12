"""Notify the Hocuspocus admin endpoint when access is revoked."""

from __future__ import annotations

import logging
import uuid

import httpx

from app.config import get_settings

logger = logging.getLogger("papertrail.collab")


def notify_disconnect(document_id: uuid.UUID, user_id: uuid.UUID) -> None:
    settings = get_settings()
    url = f"{settings.collab_admin_url.rstrip('/')}/admin/disconnect"
    try:
        with httpx.Client(timeout=2.0) as client:
            res = client.post(
                url,
                json={"document_id": str(document_id), "user_id": str(user_id)},
                headers={"X-Internal-Secret": settings.collab_internal_secret},
            )
            if res.status_code >= 400:
                logger.warning("collab disconnect notify failed: %s %s", res.status_code, res.text[:200])
    except Exception as exc:  # noqa: BLE001 — best-effort notify
        logger.warning("collab disconnect notify error: %s", exc)
