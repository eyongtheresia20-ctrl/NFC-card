from flask import Blueprint, current_app, g, jsonify, make_response, request

from app.common.security import require_auth
from app.modules.auth.schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UpdateAccountRequest,
    VerifyEmailRequest,
)
from app.modules.auth.services import (
    REFRESH_COOKIE_NAME,
    change_password,
    confirm_password_reset,
    list_active_sessions,
    login_user,
    logout_all_sessions,
    logout_session,
    refresh_session,
    register_user,
    request_password_reset,
    resend_verification,
    revoke_session_by_id,
    serialize_user,
    update_account_settings,
    verify_email_token,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _client_ip() -> str | None:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr


def _set_refresh_cookie(response, refresh_token: str) -> None:
    max_age = current_app.config["REFRESH_TOKEN_DAYS"] * 24 * 60 * 60
    response.set_cookie(
        REFRESH_COOKIE_NAME,
        refresh_token,
        max_age=max_age,
        httponly=True,
        secure=current_app.config["COOKIE_SECURE"],
        samesite=current_app.config["COOKIE_SAMESITE"],
        path="/api/auth",
    )


def _clear_refresh_cookie(response) -> None:
    response.delete_cookie(
        REFRESH_COOKIE_NAME,
        path="/api/auth",
        samesite=current_app.config["COOKIE_SAMESITE"],
        secure=current_app.config["COOKIE_SECURE"],
    )


@auth_bp.post("/register")
def register_route():
    body = RegisterRequest.model_validate(request.get_json(silent=True) or {})
    result = register_user(
        full_name=body.full_name,
        email=body.email,
        password=body.password,
        preferred_language=body.preferred_language,
        user_agent=request.headers.get("User-Agent", ""),
        ip_address=_client_ip(),
    )

    payload = {
        "user": result["user"],
        "access_token": result["access_token"],
        "email_delivery": result["email_delivery"],
    }
    resp = make_response(jsonify(payload), 201)
    _set_refresh_cookie(resp, result["refresh_token"])
    return resp


@auth_bp.post("/login")
def login_route():
    body = LoginRequest.model_validate(request.get_json(silent=True) or {})
    result = login_user(
        email=body.email,
        password=body.password,
        user_agent=request.headers.get("User-Agent", ""),
        ip_address=_client_ip(),
    )
    resp = make_response(
        jsonify({"user": result["user"], "access_token": result["access_token"]}),
        200,
    )
    _set_refresh_cookie(resp, result["refresh_token"])
    return resp


@auth_bp.post("/refresh")
def refresh_route():
    raw_cookie = request.cookies.get(REFRESH_COOKIE_NAME)
    result = refresh_session(
        raw_refresh_token=raw_cookie,
        user_agent=request.headers.get("User-Agent", ""),
        ip_address=_client_ip(),
    )
    resp = make_response(
        jsonify({"user": result["user"], "access_token": result["access_token"]}),
        200,
    )
    _set_refresh_cookie(resp, result["refresh_token"])
    return resp


@auth_bp.post("/logout")
def logout_route():
    logout_session(request.cookies.get(REFRESH_COOKIE_NAME))
    resp = make_response(jsonify({"message": "Logged out successfully."}), 200)
    _clear_refresh_cookie(resp)
    return resp


@auth_bp.post("/logout-all")
@require_auth
def logout_all_route():
    logout_all_sessions(g.current_user["_id"], _client_ip())
    resp = make_response(jsonify({"message": "All sessions signed out."}), 200)
    _clear_refresh_cookie(resp)
    return resp


@auth_bp.post("/verify-email")
def verify_email_route():
    body = VerifyEmailRequest.model_validate(request.get_json(silent=True) or {})
    user = verify_email_token(body.token)
    return jsonify({"message": "Email verified successfully.", "user": user}), 200


@auth_bp.post("/resend-verification")
@require_auth
def resend_verification_route():
    delivery = resend_verification(g.current_user)
    return (
        jsonify(
            {
                "message": "Verification email sent.",
                "email_delivery": delivery,
            }
        ),
        200,
    )


@auth_bp.post("/forgot-password")
def forgot_password_route():
    body = ForgotPasswordRequest.model_validate(request.get_json(silent=True) or {})
    result = request_password_reset(
        email=body.email,
        preferred_language=body.preferred_language,
        ip_address=_client_ip(),
    )
    payload = {
        "message": "If an account exists for that email, a password reset link has been sent."
    }
    if "email_delivery" in result:
        payload["email_delivery"] = result["email_delivery"]
    return jsonify(payload), 200


@auth_bp.post("/reset-password")
def reset_password_route():
    body = ResetPasswordRequest.model_validate(request.get_json(silent=True) or {})
    confirm_password_reset(
        raw_token=body.token,
        new_password=body.new_password,
        ip_address=_client_ip(),
    )
    resp = make_response(
        jsonify({"message": "Password updated. You can now sign in with your new password."}),
        200,
    )
    _clear_refresh_cookie(resp)
    return resp


@auth_bp.get("/me")
@require_auth
def me_route():
    return jsonify({"user": serialize_user(g.current_user)}), 200


@auth_bp.patch("/me")
@require_auth
def update_me_route():
    body = UpdateAccountRequest.model_validate(request.get_json(silent=True) or {})
    result = update_account_settings(
        user=g.current_user,
        full_name=body.full_name,
        email=body.email,
        preferred_language=body.preferred_language,
        ip_address=_client_ip(),
    )
    return jsonify(result), 200


@auth_bp.post("/change-password")
@require_auth
def change_password_route():
    body = ChangePasswordRequest.model_validate(request.get_json(silent=True) or {})
    change_password(
        user=g.current_user,
        current_password=body.current_password,
        new_password=body.new_password,
        current_refresh_token=request.cookies.get(REFRESH_COOKIE_NAME),
        ip_address=_client_ip(),
    )
    return jsonify({"message": "Password changed successfully."}), 200


@auth_bp.get("/sessions")
@require_auth
def list_sessions_route():
    sessions = list_active_sessions(
        g.current_user["_id"], request.cookies.get(REFRESH_COOKIE_NAME)
    )
    return jsonify({"sessions": sessions}), 200


@auth_bp.delete("/sessions/<session_id>")
@require_auth
def revoke_session_route(session_id: str):
    revoke_session_by_id(g.current_user["_id"], session_id)
    return jsonify({"message": "Session revoked."}), 200
