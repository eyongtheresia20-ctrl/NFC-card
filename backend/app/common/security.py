from datetime import datetime, timedelta, timezone
from functools import wraps
import hashlib
import secrets
from typing import Any, Callable

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from bson import ObjectId
from flask import current_app, g, request
import jwt

from app.common.errors import APIError
from app.db import get_db

_password_hasher = PasswordHasher()


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def hash_password(plain_password: str) -> str:
    return _password_hasher.hash(plain_password)


def verify_password(password_hash: str, plain_password: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def generate_opaque_token(nbytes: int = 32) -> tuple[str, str]:
    raw = secrets.token_urlsafe(nbytes)
    return raw, hash_token(raw)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(user_id: str, role: str) -> str:
    now = utc_now()
    exp = now + timedelta(minutes=current_app.config["ACCESS_TOKEN_MINUTES"])
    payload = {
        "sub": user_id,
        "role": role,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET"], algorithm="HS256")


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(
            token,
            current_app.config["JWT_SECRET"],
            algorithms=["HS256"],
        )
    except jwt.ExpiredSignatureError as exc:
        raise APIError("Session expired. Please sign in again.", 401, "TOKEN_EXPIRED") from exc
    except jwt.InvalidTokenError as exc:
        raise APIError("Invalid authentication token.", 401, "INVALID_TOKEN") from exc

    if payload.get("type") != "access" or not payload.get("sub"):
        raise APIError("Invalid authentication token.", 401, "INVALID_TOKEN")
    return payload


def _extract_bearer_token() -> str:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise APIError("Authentication required.", 401, "UNAUTHORIZED")
    token = auth_header.split(" ", 1)[1].strip()
    if not token:
        raise APIError("Authentication required.", 401, "UNAUTHORIZED")
    return token


def require_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any):
        token = _extract_bearer_token()
        payload = decode_access_token(token)

        try:
            user_oid = ObjectId(payload["sub"])
        except Exception as exc:
            raise APIError("Invalid authentication token.", 401, "INVALID_TOKEN") from exc

        db = get_db()
        user = db.users.find_one({"_id": user_oid})
        if not user or not user.get("is_active", True):
            raise APIError("Account is inactive or no longer exists.", 401, "UNAUTHORIZED")

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def require_role(*roles: str) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(fn)
        @require_auth
        def wrapper(*args: Any, **kwargs: Any):
            user_role = g.current_user.get("role", "USER")
            if user_role not in roles:
                raise APIError("You do not have permission for this action.", 403, "FORBIDDEN")
            return fn(*args, **kwargs)

        return wrapper

    return decorator
