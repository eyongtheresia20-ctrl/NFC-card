from datetime import timedelta
import secrets
from typing import Any

from bson import ObjectId
from flask import current_app
from pymongo.errors import DuplicateKeyError

from app.common.email import send_email
from app.common.errors import APIError
from app.common.security import (
    create_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    utc_now,
    verify_password,
)
from app.db import get_db

REFRESH_COOKIE_NAME = "karda_refresh_token"


def serialize_user(user: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(user["_id"]),
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user.get("role", "USER"),
        "preferred_language": user.get("preferred_language", "en"),
        "is_email_verified": bool(user.get("is_email_verified", False)),
        "is_active": bool(user.get("is_active", True)),
        "created_at": user["created_at"].isoformat() if user.get("created_at") else None,
        "last_login_at": user["last_login_at"].isoformat() if user.get("last_login_at") else None,
    }


def _record_audit(user_id: ObjectId, action: str, ip_address: str | None, meta: dict[str, Any] | None = None) -> None:
    db = get_db()
    db.audit_logs.insert_one(
        {
            "user_id": user_id,
            "action": action,
            "ip_address": ip_address,
            "meta": meta or {},
            "created_at": utc_now(),
        }
    )


def _issue_session_tokens(
    user: dict[str, Any],
    *,
    user_agent: str,
    ip_address: str | None,
    family_id: str | None = None,
) -> tuple[str, str]:
    db = get_db()
    now = utc_now()
    refresh_raw, refresh_hash = generate_opaque_token(36)
    session_family = family_id or secrets.token_hex(16)
    expires_at = now + timedelta(days=current_app.config["REFRESH_TOKEN_DAYS"])

    db.auth_tokens.insert_one(
        {
            "user_id": user["_id"],
            "token_hash": refresh_hash,
            "token_type": "REFRESH",
            "family_id": session_family,
            "user_agent": user_agent[:240],
            "ip_address": ip_address,
            "created_at": now,
            "expires_at": expires_at,
            "revoked_at": None,
        }
    )

    access_token = create_access_token(str(user["_id"]), user.get("role", "USER"))
    return access_token, refresh_raw


def _send_verification_email(user: dict[str, Any]) -> dict[str, Any]:
    db = get_db()
    now = utc_now()

    # Invalidate older unused verification tokens for this user
    db.auth_tokens.update_many(
        {"user_id": user["_id"], "token_type": "EMAIL_VERIFY", "revoked_at": None},
        {"$set": {"revoked_at": now}},
    )

    raw_token, token_hash = generate_opaque_token(32)
    db.auth_tokens.insert_one(
        {
            "user_id": user["_id"],
            "token_hash": token_hash,
            "token_type": "EMAIL_VERIFY",
            "family_id": None,
            "created_at": now,
            "expires_at": now + timedelta(hours=24),
            "revoked_at": None,
        }
    )

    verify_url = f"{current_app.config['APP_BASE_URL']}/verify-email?token={raw_token}"
    lang = user.get("preferred_language", "en")

    if lang == "fr":
        subject = "Vérifiez votre adresse e-mail — Karda"
        text_body = (
            f"Bonjour {user['full_name']},\n\n"
            f"Bienvenue sur Karda ! Cliquez sur le lien ci-dessous pour vérifier votre adresse e-mail :\n"
            f"{verify_url}\n\n"
            "Ce lien expire dans 24 heures."
        )
        html_body = (
            f"<p>Bonjour <strong>{user['full_name']}</strong>,</p>"
            f"<p>Bienvenue sur Karda ! Cliquez ci-dessous pour confirmer votre adresse e-mail :</p>"
            f"<p><a href='{verify_url}'>Vérifier mon adresse e-mail</a></p>"
            "<p>Ce lien expire dans 24 heures.</p>"
        )
    else:
        subject = "Verify your email address — Karda"
        text_body = (
            f"Hello {user['full_name']},\n\n"
            f"Welcome to Karda! Click the link below to verify your email address:\n"
            f"{verify_url}\n\n"
            "This link expires in 24 hours."
        )
        html_body = (
            f"<p>Hello <strong>{user['full_name']}</strong>,</p>"
            f"<p>Welcome to Karda! Click below to confirm your email address:</p>"
            f"<p><a href='{verify_url}'>Verify my email</a></p>"
            "<p>This link expires in 24 hours.</p>"
        )

    return send_email(
        to_email=user["email"],
        subject=subject,
        text_body=text_body,
        html_body=html_body,
        action_url=verify_url,
        category="email_verification",
    )


def register_user(
    *,
    full_name: str,
    email: str,
    password: str,
    preferred_language: str,
    user_agent: str,
    ip_address: str | None,
) -> dict[str, Any]:
    db = get_db()
    normalized_email = email.strip().lower()
    now = utc_now()

    user_doc = {
        "full_name": full_name,
        "email": normalized_email,
        "password_hash": hash_password(password),
        "role": "USER",
        "preferred_language": preferred_language,
        "is_email_verified": False,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
        "last_login_at": now,
    }

    try:
        insert_res = db.users.insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise APIError(
            "An account with this email already exists.",
            409,
            "EMAIL_ALREADY_EXISTS",
        ) from exc

    user_doc["_id"] = insert_res.inserted_id
    email_delivery = _send_verification_email(user_doc)
    access_token, refresh_token = _issue_session_tokens(
        user_doc, user_agent=user_agent, ip_address=ip_address
    )
    _record_audit(user_doc["_id"], "auth.register", ip_address)

    return {
        "user": serialize_user(user_doc),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "email_delivery": email_delivery,
    }


def login_user(
    *,
    email: str,
    password: str,
    user_agent: str,
    ip_address: str | None,
) -> dict[str, Any]:
    db = get_db()
    normalized_email = email.strip().lower()
    user = db.users.find_one({"email": normalized_email})

    if not user or not verify_password(user["password_hash"], password):
        raise APIError("Invalid email or password.", 401, "INVALID_CREDENTIALS")

    if not user.get("is_active", True):
        raise APIError("This account has been deactivated.", 403, "ACCOUNT_DISABLED")

    now = utc_now()
    db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login_at": now}})
    user["last_login_at"] = now

    access_token, refresh_token = _issue_session_tokens(
        user, user_agent=user_agent, ip_address=ip_address
    )
    _record_audit(user["_id"], "auth.login", ip_address)

    return {
        "user": serialize_user(user),
        "access_token": access_token,
        "refresh_token": refresh_token,
    }


def refresh_session(
    *,
    raw_refresh_token: str | None,
    user_agent: str,
    ip_address: str | None,
) -> dict[str, Any]:
    if not raw_refresh_token:
        raise APIError("Refresh session missing.", 401, "NO_REFRESH_TOKEN")

    db = get_db()
    token_hash = hash_token(raw_refresh_token)
    token_doc = db.auth_tokens.find_one(
        {"token_hash": token_hash, "token_type": "REFRESH"}
    )
    if not token_doc:
        raise APIError("Invalid session. Please sign in again.", 401, "INVALID_SESSION")

    now = utc_now()
    if token_doc.get("revoked_at") is not None:
        # Refresh token reuse detected -> revoke entire token family
        if token_doc.get("family_id"):
            db.auth_tokens.update_many(
                {"family_id": token_doc["family_id"], "revoked_at": None},
                {"$set": {"revoked_at": now}},
            )
        raise APIError(
            "Session was revoked for security. Please sign in again.",
            401,
            "SESSION_REVOKED",
        )

    if token_doc["expires_at"] <= now:
        raise APIError("Session expired. Please sign in again.", 401, "SESSION_EXPIRED")

    user = db.users.find_one({"_id": token_doc["user_id"]})
    if not user or not user.get("is_active", True):
        raise APIError("Account inactive.", 401, "UNAUTHORIZED")

    # Rotate refresh token atomically
    db.auth_tokens.update_one(
        {"_id": token_doc["_id"]},
        {"$set": {"revoked_at": now}},
    )
    access_token, new_refresh_token = _issue_session_tokens(
        user,
        user_agent=user_agent,
        ip_address=ip_address,
        family_id=token_doc.get("family_id"),
    )

    return {
        "user": serialize_user(user),
        "access_token": access_token,
        "refresh_token": new_refresh_token,
    }


def logout_session(raw_refresh_token: str | None) -> None:
    if not raw_refresh_token:
        return
    db = get_db()
    db.auth_tokens.update_one(
        {"token_hash": hash_token(raw_refresh_token), "token_type": "REFRESH", "revoked_at": None},
        {"$set": {"revoked_at": utc_now()}},
    )


def logout_all_sessions(user_id: ObjectId, ip_address: str | None) -> None:
    db = get_db()
    db.auth_tokens.update_many(
        {"user_id": user_id, "token_type": "REFRESH", "revoked_at": None},
        {"$set": {"revoked_at": utc_now()}},
    )
    _record_audit(user_id, "auth.logout_all", ip_address)


def verify_email_token(raw_token: str) -> dict[str, Any]:
    db = get_db()
    now = utc_now()
    token_doc = db.auth_tokens.find_one(
        {"token_hash": hash_token(raw_token), "token_type": "EMAIL_VERIFY"}
    )
    if not token_doc or token_doc.get("revoked_at") is not None or token_doc["expires_at"] <= now:
        raise APIError(
            "This verification link is invalid or has expired.",
            400,
            "INVALID_VERIFICATION_TOKEN",
        )

    db.auth_tokens.update_one({"_id": token_doc["_id"]}, {"$set": {"revoked_at": now}})
    db.users.update_one(
        {"_id": token_doc["user_id"]},
        {"$set": {"is_email_verified": True, "updated_at": now}},
    )
    user = db.users.find_one({"_id": token_doc["user_id"]})
    if not user:
        raise APIError("User not found.", 404, "NOT_FOUND")
    _record_audit(user["_id"], "auth.email_verified", None)
    return serialize_user(user)


def resend_verification(user: dict[str, Any]) -> dict[str, Any]:
    if user.get("is_email_verified"):
        raise APIError("Your email is already verified.", 400, "ALREADY_VERIFIED")
    return _send_verification_email(user)


def request_password_reset(
    *, email: str, preferred_language: str | None, ip_address: str | None
) -> dict[str, Any]:
    db = get_db()
    normalized_email = email.strip().lower()
    user = db.users.find_one({"email": normalized_email, "is_active": True})
    if not user:
        return {"sent": True}

    now = utc_now()
    db.auth_tokens.update_many(
        {"user_id": user["_id"], "token_type": "PASSWORD_RESET", "revoked_at": None},
        {"$set": {"revoked_at": now}},
    )

    raw_token, token_hash = generate_opaque_token(32)
    db.auth_tokens.insert_one(
        {
            "user_id": user["_id"],
            "token_hash": token_hash,
            "token_type": "PASSWORD_RESET",
            "family_id": None,
            "created_at": now,
            "expires_at": now + timedelta(hours=1),
            "revoked_at": None,
        }
    )

    reset_url = f"{current_app.config['APP_BASE_URL']}/reset-password?token={raw_token}"
    lang = preferred_language or user.get("preferred_language", "en")

    if lang == "fr":
        subject = "Réinitialisez votre mot de passe — Karda"
        text_body = (
            f"Bonjour {user['full_name']},\n\n"
            f"Cliquez sur ce lien pour choisir un nouveau mot de passe :\n{reset_url}\n\n"
            "Ce lien expire dans 1 heure. Si vous n'avez pas demandé cette action, ignorez cet e-mail."
        )
        html_body = (
            f"<p>Bonjour <strong>{user['full_name']}</strong>,</p>"
            f"<p><a href='{reset_url}'>Réinitialiser mon mot de passe</a></p>"
            "<p>Ce lien expire dans 1 heure.</p>"
        )
    else:
        subject = "Reset your password — Karda"
        text_body = (
            f"Hello {user['full_name']},\n\n"
            f"Click this link to choose a new password:\n{reset_url}\n\n"
            "This link expires in 1 hour. If you did not request this, you can safely ignore this email."
        )
        html_body = (
            f"<p>Hello <strong>{user['full_name']}</strong>,</p>"
            f"<p><a href='{reset_url}'>Reset my password</a></p>"
            "<p>This link expires in 1 hour.</p>"
        )

    delivery = send_email(
        to_email=user["email"],
        subject=subject,
        text_body=text_body,
        html_body=html_body,
        action_url=reset_url,
        category="password_reset",
    )
    _record_audit(user["_id"], "auth.password_reset_requested", ip_address)
    return {"sent": True, "email_delivery": delivery}


def confirm_password_reset(
    *, raw_token: str, new_password: str, ip_address: str | None
) -> None:
    db = get_db()
    now = utc_now()
    token_doc = db.auth_tokens.find_one(
        {"token_hash": hash_token(raw_token), "token_type": "PASSWORD_RESET"}
    )
    if not token_doc or token_doc.get("revoked_at") is not None or token_doc["expires_at"] <= now:
        raise APIError(
            "This password reset link is invalid or has expired.",
            400,
            "INVALID_RESET_TOKEN",
        )

    db.auth_tokens.update_one({"_id": token_doc["_id"]}, {"$set": {"revoked_at": now}})
    db.users.update_one(
        {"_id": token_doc["user_id"]},
        {"$set": {"password_hash": hash_password(new_password), "updated_at": now}},
    )
    # Revoke all existing sessions for security
    db.auth_tokens.update_many(
        {"user_id": token_doc["user_id"], "token_type": "REFRESH", "revoked_at": None},
        {"$set": {"revoked_at": now}},
    )
    _record_audit(token_doc["user_id"], "auth.password_reset_completed", ip_address)


def update_account_settings(
    *,
    user: dict[str, Any],
    full_name: str | None,
    email: str | None,
    preferred_language: str | None,
    ip_address: str | None,
) -> dict[str, Any]:
    db = get_db()
    updates: dict[str, Any] = {}
    email_changed = False

    if full_name is not None:
        updates["full_name"] = full_name
    if preferred_language is not None:
        updates["preferred_language"] = preferred_language
    if email is not None:
        normalized = email.strip().lower()
        if normalized != user["email"]:
            updates["email"] = normalized
            updates["is_email_verified"] = False
            email_changed = True

    if not updates:
        return {"user": serialize_user(user)}

    updates["updated_at"] = utc_now()
    try:
        db.users.update_one({"_id": user["_id"]}, {"$set": updates})
    except DuplicateKeyError as exc:
        raise APIError(
            "That email address is already in use.",
            409,
            "EMAIL_ALREADY_EXISTS",
        ) from exc

    updated_user = db.users.find_one({"_id": user["_id"]})
    assert updated_user is not None
    _record_audit(user["_id"], "account.updated", ip_address, {"fields": list(updates.keys())})

    result: dict[str, Any] = {"user": serialize_user(updated_user)}
    if email_changed:
        result["email_delivery"] = _send_verification_email(updated_user)
    return result


def change_password(
    *,
    user: dict[str, Any],
    current_password: str,
    new_password: str,
    current_refresh_token: str | None,
    ip_address: str | None,
) -> None:
    if not verify_password(user["password_hash"], current_password):
        raise APIError("Current password is incorrect.", 400, "INVALID_CURRENT_PASSWORD")

    db = get_db()
    now = utc_now()
    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"password_hash": hash_password(new_password), "updated_at": now}},
    )

    revoke_filter: dict[str, Any] = {
        "user_id": user["_id"],
        "token_type": "REFRESH",
        "revoked_at": None,
    }
    if current_refresh_token:
        revoke_filter["token_hash"] = {"$ne": hash_token(current_refresh_token)}

    db.auth_tokens.update_many(revoke_filter, {"$set": {"revoked_at": now}})
    _record_audit(user["_id"], "account.password_changed", ip_address)


def list_active_sessions(user_id: ObjectId, current_refresh_token: str | None) -> list[dict[str, Any]]:
    db = get_db()
    now = utc_now()
    current_hash = hash_token(current_refresh_token) if current_refresh_token else None

    cursor = db.auth_tokens.find(
        {
            "user_id": user_id,
            "token_type": "REFRESH",
            "revoked_at": None,
            "expires_at": {"$gt": now},
        }
    ).sort("created_at", -1)

    sessions = []
    for doc in cursor:
        sessions.append(
            {
                "id": str(doc["_id"]),
                "user_agent": doc.get("user_agent") or "Unknown browser",
                "ip_address": doc.get("ip_address") or "Unknown",
                "created_at": doc["created_at"].isoformat(),
                "expires_at": doc["expires_at"].isoformat(),
                "is_current": doc["token_hash"] == current_hash,
            }
        )
    return sessions


def revoke_session_by_id(user_id: ObjectId, session_id: str) -> None:
    try:
        oid = ObjectId(session_id)
    except Exception as exc:
        raise APIError("Invalid session identifier.", 400, "INVALID_SESSION_ID") from exc

    db = get_db()
    res = db.auth_tokens.update_one(
        {"_id": oid, "user_id": user_id, "token_type": "REFRESH", "revoked_at": None},
        {"$set": {"revoked_at": utc_now()}},
    )
    if res.matched_count == 0:
        raise APIError("Session not found or already revoked.", 404, "SESSION_NOT_FOUND")
