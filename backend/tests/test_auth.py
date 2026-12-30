from urllib.parse import parse_qs, urlparse


def _extract_token(action_url: str) -> str:
    parsed = urlparse(action_url)
    return parse_qs(parsed.query)["token"][0]


def test_health_endpoint_connects_to_mongodb(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.get_json()
    assert body["status"] == "ok"
    assert body["database"]["connected"] is True
    assert body["database"]["name"] == "NFC_card_test"


def test_register_verify_email_and_duplicate_rejection(client):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Marie Kouam",
            "email": "Marie@Example.com",
            "password": "Password123",
            "preferred_language": "fr",
        },
    )
    assert res.status_code == 201
    data = res.get_json()
    assert data["user"]["email"] == "marie@example.com"
    assert data["user"]["preferred_language"] == "fr"
    assert data["user"]["is_email_verified"] is False
    assert data["access_token"]
    action_url = data["email_delivery"]["dev_action_url"]

    # Duplicate registration fails with 409
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Marie Again",
            "email": "marie@example.com",
            "password": "Password123",
        },
    )
    assert dup.status_code == 409

    # Verify email with issued token
    verify_token = _extract_token(action_url)
    ver = client.post("/api/auth/verify-email", json={"token": verify_token})
    assert ver.status_code == 200
    assert ver.get_json()["user"]["is_email_verified"] is True

    # Reusing the same token must fail
    ver_again = client.post("/api/auth/verify-email", json={"token": verify_token})
    assert ver_again.status_code == 400


def test_login_refresh_rotation_and_logout(client):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Paul Mbarga",
            "email": "paul@example.com",
            "password": "Password123",
        },
    )

    # Wrong password rejected
    bad = client.post(
        "/api/auth/login",
        json={"email": "paul@example.com", "password": "WrongPassword1"},
    )
    assert bad.status_code == 401

    # Valid login sets HttpOnly refresh cookie
    login = client.post(
        "/api/auth/login",
        json={"email": "paul@example.com", "password": "Password123"},
    )
    assert login.status_code == 200
    access_token = login.get_json()["access_token"]

    # /me works with bearer token
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert me.status_code == 200
    assert me.get_json()["user"]["email"] == "paul@example.com"

    # Refresh rotates token and returns new access token
    ref = client.post("/api/auth/refresh")
    assert ref.status_code == 200
    assert ref.get_json()["access_token"]

    # Logout clears session so refresh fails afterwards
    out = client.post("/api/auth/logout")
    assert out.status_code == 200
    ref_after = client.post("/api/auth/refresh")
    assert ref_after.status_code == 401


def test_forgot_and_reset_password_flow(client):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Amina Diallo",
            "email": "amina@example.com",
            "password": "OldPassword1",
            "preferred_language": "en",
        },
    )

    forgot = client.post("/api/auth/forgot-password", json={"email": "amina@example.com"})
    assert forgot.status_code == 200
    reset_url = forgot.get_json()["email_delivery"]["dev_action_url"]
    reset_token = _extract_token(reset_url)

    reset = client.post(
        "/api/auth/reset-password",
        json={"token": reset_token, "new_password": "NewPassword9"},
    )
    assert reset.status_code == 200

    # Old password fails
    old_login = client.post(
        "/api/auth/login",
        json={"email": "amina@example.com", "password": "OldPassword1"},
    )
    assert old_login.status_code == 401

    # New password succeeds
    new_login = client.post(
        "/api/auth/login",
        json={"email": "amina@example.com", "password": "NewPassword9"},
    )
    assert new_login.status_code == 200


def test_account_settings_password_change_and_sessions(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Jean Fotso",
            "email": "jean@example.com",
            "password": "Password123",
        },
    )
    token = reg.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Update profile name & language
    upd = client.patch(
        "/api/auth/me",
        headers=headers,
        json={"full_name": "Jean-Luc Fotso", "preferred_language": "fr"},
    )
    assert upd.status_code == 200
    assert upd.get_json()["user"]["full_name"] == "Jean-Luc Fotso"
    assert upd.get_json()["user"]["preferred_language"] == "fr"

    # Active sessions list contains current session
    sess = client.get("/api/auth/sessions", headers=headers)
    assert sess.status_code == 200
    sessions = sess.get_json()["sessions"]
    assert len(sessions) == 1
    assert sessions[0]["is_current"] is True

    # Change password
    chg = client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "Password123", "new_password": "BetterPassword9"},
    )
    assert chg.status_code == 200

    # Verify new password works on login
    relogin = client.post(
        "/api/auth/login",
        json={"email": "jean@example.com", "password": "BetterPassword9"},
    )
    assert relogin.status_code == 200
