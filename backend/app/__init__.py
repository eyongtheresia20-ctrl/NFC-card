from typing import Any

from flask import Flask, jsonify
from flask_cors import CORS

from app.common.errors import register_error_handlers
from app.config import Config
from app.db import get_db, get_mongo_client, init_db
from app.modules.auth.routes import auth_bp


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    init_db(app)
    register_error_handlers(app)

    @app.get("/api/health")
    def health_check():
        try:
            get_mongo_client().admin.command("ping")
            db_name = get_db().name
            return (
                jsonify(
                    {
                        "status": "ok",
                        "service": "karda-api",
                        "database": {"connected": True, "name": db_name},
                    }
                ),
                200,
            )
        except Exception:
            return (
                jsonify(
                    {
                        "status": "degraded",
                        "service": "karda-api",
                        "database": {"connected": False},
                    }
                ),
                503,
            )

    app.register_blueprint(auth_bp)
    return app
