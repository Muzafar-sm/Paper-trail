import io
import uuid

from app.security import create_access_token
from app.seed import ALICE_ID, BOB_ID, CAROL_ID


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_missing_auth(client):
    r = client.get("/api/users/me")
    assert r.status_code == 401


def test_invalid_token(client):
    r = client.get("/api/users/me", headers={"Authorization": "Bearer not-a-token"})
    assert r.status_code == 401


def test_unknown_user_token(client):
    token = create_access_token(uuid.uuid4())
    r = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 401


def test_seed_users_and_me(client, alice_headers):
    r = client.get("/api/users", headers=alice_headers)
    assert r.status_code == 200
    emails = {u["email"] for u in r.json()}
    assert "alice@papertrail.demo" in emails
    assert "bob@papertrail.demo" in emails
    assert "carol@papertrail.demo" in emails

    me = client.get("/api/users/me", headers=alice_headers)
    assert me.status_code == 200
    assert me.json()["id"] == str(ALICE_ID)
    assert me.json()["is_demo"] is True


def test_owner_crud(client, alice_headers):
    created = client.post("/api/documents", json={"title": "Notes"}, headers=alice_headers)
    assert created.status_code == 201
    doc_id = created.json()["id"]
    assert created.json()["role"] == "owner"

    got = client.get(f"/api/documents/{doc_id}", headers=alice_headers)
    assert got.status_code == 200
    assert got.json()["title"] == "Notes"

    patched = client.patch(
        f"/api/documents/{doc_id}",
        json={"title": "Updated", "content": {"type": "doc", "content": [{"type": "paragraph"}]}},
        headers=alice_headers,
    )
    assert patched.status_code == 200
    assert patched.json()["title"] == "Updated"

    deleted = client.delete(f"/api/documents/{doc_id}", headers=alice_headers)
    assert deleted.status_code == 204
    assert client.get(f"/api/documents/{doc_id}", headers=alice_headers).status_code == 404


def test_access_matrix(client, alice_headers, bob_headers, carol_headers, sample_doc_id):
    stranger_token = create_access_token(uuid.uuid4())
    stranger = client.get(
        f"/api/documents/{sample_doc_id}",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert stranger.status_code == 401

    private = client.post("/api/documents", json={"title": "Private"}, headers=alice_headers)
    private_id = private.json()["id"]
    assert client.get(f"/api/documents/{private_id}", headers=bob_headers).status_code == 404

    bob_get = client.get(f"/api/documents/{sample_doc_id}", headers=bob_headers)
    assert bob_get.status_code == 200
    assert bob_get.json()["role"] == "edit"

    carol_get = client.get(f"/api/documents/{sample_doc_id}", headers=carol_headers)
    assert carol_get.status_code == 200
    assert carol_get.json()["role"] == "view"

    bob_patch = client.patch(
        f"/api/documents/{sample_doc_id}",
        json={"title": "Edited by Bob"},
        headers=bob_headers,
    )
    assert bob_patch.status_code == 200

    carol_patch = client.patch(
        f"/api/documents/{sample_doc_id}",
        json={"title": "Carol try"},
        headers=carol_headers,
    )
    assert carol_patch.status_code == 403

    assert client.delete(f"/api/documents/{sample_doc_id}", headers=carol_headers).status_code == 403
    assert client.delete(f"/api/documents/{sample_doc_id}", headers=bob_headers).status_code == 403


def test_rename_permissions(client, alice_headers, bob_headers, carol_headers, sample_doc_id):
    renamed = client.patch(
        f"/api/documents/{sample_doc_id}",
        json={"title": "Renamed by Alice"},
        headers=alice_headers,
    )
    assert renamed.status_code == 200
    assert renamed.json()["title"] == "Renamed by Alice"

    bob_rename = client.patch(
        f"/api/documents/{sample_doc_id}",
        json={"title": "Renamed by Bob"},
        headers=bob_headers,
    )
    assert bob_rename.status_code == 200
    assert bob_rename.json()["title"] == "Renamed by Bob"

    empty = client.patch(
        f"/api/documents/{sample_doc_id}",
        json={"title": "   "},
        headers=alice_headers,
    )
    assert empty.status_code == 422

    carol_rename = client.patch(
        f"/api/documents/{sample_doc_id}",
        json={"title": "Carol rename"},
        headers=carol_headers,
    )
    assert carol_rename.status_code == 403


def test_share_rules(client, alice_headers, bob_headers, carol_headers, sample_doc_id):
    assert (
        client.get(f"/api/documents/{sample_doc_id}/shares", headers=bob_headers).status_code == 403
    )

    shares = client.get(f"/api/documents/{sample_doc_id}/shares", headers=alice_headers)
    assert shares.status_code == 200
    assert len(shares.json()) >= 2

    bad = client.post(
        f"/api/documents/{sample_doc_id}/shares",
        json={"user_id": str(ALICE_ID), "permission": "view"},
        headers=alice_headers,
    )
    assert bad.status_code == 400

    upsert = client.post(
        f"/api/documents/{sample_doc_id}/shares",
        json={"user_id": str(BOB_ID), "permission": "view"},
        headers=alice_headers,
    )
    assert upsert.status_code == 201
    assert upsert.json()["permission"] == "view"

    assert client.get(f"/api/documents/{sample_doc_id}", headers=bob_headers).status_code == 200
    assert (
        client.patch(
            f"/api/documents/{sample_doc_id}",
            json={"title": "Nope"},
            headers=bob_headers,
        ).status_code
        == 403
    )

    restore = client.post(
        f"/api/documents/{sample_doc_id}/shares",
        json={"user_id": str(BOB_ID), "permission": "edit"},
        headers=alice_headers,
    )
    assert restore.status_code == 201
    assert restore.json()["permission"] == "edit"

    carol_share = next(s for s in shares.json() if s["user_id"] == str(CAROL_ID))
    deleted = client.delete(
        f"/api/documents/{sample_doc_id}/shares/{carol_share['id']}",
        headers=alice_headers,
    )
    assert deleted.status_code == 204
    assert client.get(f"/api/documents/{sample_doc_id}", headers=carol_headers).status_code == 404


def test_list_includes_roles(client, alice_headers, bob_headers):
    alice_list = client.get("/api/documents", headers=alice_headers)
    assert alice_list.status_code == 200
    assert any(d["role"] == "owner" for d in alice_list.json())

    bob_list = client.get("/api/documents", headers=bob_headers)
    assert bob_list.status_code == 200
    assert any(d["role"] == "edit" for d in bob_list.json())


def test_import_txt_and_md(client, alice_headers):
    txt = client.post(
        "/api/documents/import",
        headers=alice_headers,
        files={"file": ("notes.txt", io.BytesIO(b"Hello\nWorld"), "text/plain")},
    )
    assert txt.status_code == 201
    body = txt.json()
    assert body["title"] == "notes"
    assert body["owner_id"] == str(ALICE_ID)
    assert body["content"]["type"] == "doc"
    assert body["role"] == "owner"

    md = client.post(
        "/api/documents/import",
        headers=alice_headers,
        files={
            "file": (
                "brief.md",
                io.BytesIO(b"# Title\n\n**Bold** and *italic*\n\n- one\n- two\n"),
                "text/markdown",
            )
        },
    )
    assert md.status_code == 201
    content = md.json()["content"]
    assert content["type"] == "doc"
    types = [n["type"] for n in content["content"]]
    assert "heading" in types
    assert "bulletList" in types

    bad = client.post(
        "/api/documents/import",
        headers=alice_headers,
        files={"file": ("pic.png", io.BytesIO(b"abc"), "image/png")},
    )
    assert bad.status_code == 400


def test_list_content_persistence(client, alice_headers):
    content = {
        "type": "doc",
        "content": [
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            {"type": "paragraph", "content": [{"type": "text", "text": "Ship"}]}
                        ],
                    }
                ],
            },
            {
                "type": "orderedList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            {"type": "paragraph", "content": [{"type": "text", "text": "Draft"}]}
                        ],
                    },
                    {
                        "type": "listItem",
                        "content": [
                            {"type": "paragraph", "content": [{"type": "text", "text": "Review"}]}
                        ],
                    },
                ],
            },
        ],
    }
    created = client.post(
        "/api/documents",
        json={"title": "Lists", "content": content},
        headers=alice_headers,
    )
    assert created.status_code == 201
    doc_id = created.json()["id"]
    got = client.get(f"/api/documents/{doc_id}", headers=alice_headers)
    assert got.status_code == 200
    types = [n["type"] for n in got.json()["content"]["content"]]
    assert "bulletList" in types
    assert "orderedList" in types
