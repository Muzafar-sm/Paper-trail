import base64

from app.seed import ALICE_ID, BOB_ID, CAROL_ID, SAMPLE_DOC_ID


def test_collab_authorize_roles(client, alice_headers, bob_headers, carol_headers, sample_doc_id):
    alice = client.get(f"/api/collab/authorize/{sample_doc_id}", headers=alice_headers)
    assert alice.status_code == 200
    assert alice.json()["role"] == "owner"
    assert alice.json()["can_edit"] is True
    assert alice.json()["color"]

    bob = client.get(f"/api/collab/authorize/{sample_doc_id}", headers=bob_headers)
    assert bob.status_code == 200
    assert bob.json()["role"] == "edit"
    assert bob.json()["can_edit"] is True

    carol = client.get(f"/api/collab/authorize/{sample_doc_id}", headers=carol_headers)
    assert carol.status_code == 200
    assert carol.json()["role"] == "view"
    assert carol.json()["can_edit"] is False


def test_collab_authorize_rejects_unauthorized(client, bob_headers):
    # Bob creates a private doc — Alice shouldn't authorize without share... use stranger via bob private
    created = client.post("/api/documents", json={"title": "Secret"}, headers=bob_headers)
    doc_id = created.json()["id"]
    from app.security import create_access_token
    from app.seed import ALICE_ID

    alice_token = {"Authorization": f"Bearer {create_access_token(ALICE_ID)}"}
    r = client.get(f"/api/collab/authorize/{doc_id}", headers=alice_token)
    assert r.status_code == 404


def test_internal_collab_state_roundtrip(client, sample_doc_id):
    secret = {"X-Internal-Secret": "papertrail-collab-internal"}
    # default settings use papertrail-collab-internal
    got = client.get(f"/api/internal/collab/{sample_doc_id}/state", headers=secret)
    assert got.status_code == 200
    assert got.json()["content"]["type"] == "doc"
    assert got.json()["state_b64"] is None

    payload = {
        "state_b64": base64.b64encode(b"\x00\x01fake-yjs").decode("ascii"),
        "content": {"type": "doc", "content": [{"type": "paragraph"}]},
    }
    put = client.put(f"/api/internal/collab/{sample_doc_id}/state", json=payload, headers=secret)
    assert put.status_code == 200
    assert put.json()["state_b64"] == payload["state_b64"]

    again = client.get(f"/api/internal/collab/{sample_doc_id}/state", headers=secret)
    assert again.json()["state_b64"] == payload["state_b64"]


def test_internal_secret_required(client, sample_doc_id):
    assert client.get(f"/api/internal/collab/{sample_doc_id}/state").status_code == 401


def test_internal_collab_if_absent_does_not_overwrite(client, sample_doc_id):
    secret = {"X-Internal-Secret": "papertrail-collab-internal"}
    first = {
        "state_b64": base64.b64encode(b"\x01winner").decode("ascii"),
        "content": {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "first"}]}]},
        "if_absent": True,
    }
    assert client.put(f"/api/internal/collab/{sample_doc_id}/state", json=first, headers=secret).status_code == 200

    second = {
        "state_b64": base64.b64encode(b"\x02loser").decode("ascii"),
        "content": {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "second"}]}]},
        "if_absent": True,
    }
    again = client.put(f"/api/internal/collab/{sample_doc_id}/state", json=second, headers=secret)
    assert again.status_code == 200
    assert again.json()["state_b64"] == first["state_b64"]
    assert again.json()["content"]["content"][0]["content"][0]["text"] == "first"


def test_versions_create_list_restore(client, alice_headers, bob_headers, carol_headers, sample_doc_id):
    created = client.post(
        f"/api/documents/{sample_doc_id}/versions",
        json={"label": "v1", "content": {"type": "doc", "content": [{"type": "paragraph"}]}},
        headers=alice_headers,
    )
    assert created.status_code == 201
    vid = created.json()["id"]

    listed = client.get(f"/api/documents/{sample_doc_id}/versions", headers=bob_headers)
    assert listed.status_code == 200
    assert any(v["id"] == vid for v in listed.json())

    # Carol can list (view)
    assert client.get(f"/api/documents/{sample_doc_id}/versions", headers=carol_headers).status_code == 200

    # Carol cannot restore
    assert (
        client.post(
            f"/api/documents/{sample_doc_id}/versions/{vid}/restore",
            headers=carol_headers,
        ).status_code
        == 403
    )

    restored = client.post(
        f"/api/documents/{sample_doc_id}/versions/{vid}/restore",
        headers=alice_headers,
    )
    assert restored.status_code == 200
    assert "Restored" in restored.json()["label"]
