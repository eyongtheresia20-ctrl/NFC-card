import pytest
from app import create_app


@pytest.fixture()
def app():
    test_app = create_app(
        {
            "TESTING": True,
            "APP_ENV": "development",
            "MONGO_URI": "mongodb://localhost:27017/NFC_card_test",
            "JWT_SECRET": "pytest-secret-key-at-least-32-characters-long",
            "COOKIE_SECURE": False,
            "DEV_EXPOSE_AUTH_LINKS": True,
            "SMTP_HOST": "",
        }
    )
    db = test_app.extensions["db"]
    # Clean collections before each test
    for col in ("users", "auth_tokens", "audit_logs", "dev_emails"):
        db[col].delete_many({})

    yield test_app

    # Clean up after test
    for col in ("users", "auth_tokens", "audit_logs", "dev_emails"):
        db[col].delete_many({})
    test_app.extensions["mongo_client"].close()


@pytest.fixture()
def client(app):
    return app.test_client()
