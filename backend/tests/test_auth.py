import time

from app.config import get_settings
from app.security import create_access_token
from app.seed import ALICE_ID, BOB_ID, CAROL_ID, DEMO_PASSWORD


def test_signup_success(client):
    r = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Dana Writer",
            "email": "dana@example.com",
            "password": "secret123",
            "confirm_password": "secret123",
        },
    )
    assert r.status_code == 201
    body = r.json()
    assert "access_token" in body
    assert body["user"]["email"] == "dana@example.com"
    assert body["user"]["display_name"] == "Dana Writer"
    assert body["user"]["is_demo"] is False

    me = client.get("/api/users/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "dana@example.com"


def test_signup_duplicate_email(client):
    payload = {
        "full_name": "Dup",
        "email": "dup@example.com",
        "password": "secret123",
        "confirm_password": "secret123",
    }
    assert client.post("/api/auth/signup", json=payload).status_code == 201
    again = client.post("/api/auth/signup", json=payload)
    assert again.status_code == 409


def test_signup_password_validation(client):
    weak = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Weak",
            "email": "weak@example.com",
            "password": "short",
            "confirm_password": "short",
        },
    )
    assert weak.status_code == 422

    mismatch = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Mismatch",
            "email": "mismatch@example.com",
            "password": "secret123",
            "confirm_password": "secret124",
        },
    )
    assert mismatch.status_code == 422


def test_signin_success_and_wrong_password(client):
    client.post(
        "/api/auth/signup",
        json={
            "full_name": "Eve",
            "email": "eve@example.com",
            "password": "secret123",
            "confirm_password": "secret123",
        },
    )
    ok = client.post(
        "/api/auth/signin",
        json={"email": "eve@example.com", "password": "secret123"},
    )
    assert ok.status_code == 200
    assert "access_token" in ok.json()

    bad = client.post(
        "/api/auth/signin",
        json={"email": "eve@example.com", "password": "wrongpass1"},
    )
    assert bad.status_code == 401
    assert "Incorrect" in bad.json()["detail"]


def test_protected_endpoint_requires_token(client):
    assert client.get("/api/documents").status_code == 401


def test_expired_token_rejected(client):
    token = create_access_token(ALICE_ID, expires_minutes=-1)
    # tiny sleep to ensure exp is in the past across clock resolution
    time.sleep(0.05)
    r = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 401


def test_demo_logins(client):
    for account, user_id in (
        ("alice", ALICE_ID),
        ("bob", BOB_ID),
        ("carol", CAROL_ID),
    ):
        r = client.post("/api/auth/demo", json={"account": account})
        assert r.status_code == 200, account
        body = r.json()
        assert body["user"]["id"] == str(user_id)
        assert body["user"]["is_demo"] is True
        me = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {body['access_token']}"},
        )
        assert me.status_code == 200
        assert me.json()["id"] == str(user_id)


def test_demo_password_signin_still_works(client):
    r = client.post(
        "/api/auth/signin",
        json={"email": "alice@papertrail.demo", "password": DEMO_PASSWORD},
    )
    assert r.status_code == 200
    assert r.json()["user"]["id"] == str(ALICE_ID)


def test_jwt_secret_configured():
    assert get_settings().jwt_secret
