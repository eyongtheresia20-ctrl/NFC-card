from typing import Any
from flask import Flask, jsonify
from pydantic import ValidationError


class APIError(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 400,
        code: str = "BAD_REQUEST",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details or {}


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(APIError)
    def handle_api_error(err: APIError):
        payload: dict[str, Any] = {
            "error": {
                "code": err.code,
                "message": err.message,
            }
        }
        if err.details:
            payload["error"]["details"] = err.details
        return jsonify(payload), err.status_code

    @app.errorhandler(ValidationError)
    def handle_validation_error(err: ValidationError):
        fields: dict[str, str] = {}
        for item in err.errors():
            loc = ".".join(str(part) for part in item.get("loc", [])) or "body"
            fields[loc] = item.get("msg", "Invalid value")
        return (
            jsonify(
                {
                    "error": {
                        "code": "VALIDATION_ERROR",
                        "message": "Please check the highlighted fields.",
                        "fields": fields,
                    }
                }
            ),
            422,
        )

    @app.errorhandler(404)
    def handle_not_found(_err):
        return (
            jsonify(
                {
                    "error": {
                        "code": "NOT_FOUND",
                        "message": "The requested resource was not found.",
                    }
                }
            ),
            404,
        )

    @app.errorhandler(500)
    def handle_internal_error(_err):
        return (
            jsonify(
                {
                    "error": {
                        "code": "INTERNAL_SERVER_ERROR",
                        "message": "An unexpected server error occurred.",
                    }
                }
            ),
            500,
        )
