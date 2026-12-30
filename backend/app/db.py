from flask import Flask, current_app
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database


def init_db(app: Flask) -> Database:
    mongo_uri = app.config["MONGO_URI"]
    client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000, tz_aware=True)
    db = client.get_default_database()
    if db is None:
        db = client["NFC_card"]

    app.extensions["mongo_client"] = client
    app.extensions["db"] = db

    ensure_indexes(db)
    return db


def ensure_indexes(db: Database) -> None:
    # Users collection
    db.users.create_index([("email", ASCENDING)], unique=True, name="uniq_users_email")
    db.users.create_index([("created_at", DESCENDING)], name="idx_users_created_at")

    # Auth tokens (refresh, email verification, password reset)
    db.auth_tokens.create_index(
        [("token_hash", ASCENDING)], unique=True, name="uniq_auth_token_hash"
    )
    db.auth_tokens.create_index(
        [("user_id", ASCENDING), ("token_type", ASCENDING)],
        name="idx_auth_tokens_user_type",
    )
    db.auth_tokens.create_index([("family_id", ASCENDING)], name="idx_auth_tokens_family")
    db.auth_tokens.create_index(
        [("expires_at", ASCENDING)],
        expireAfterSeconds=0,
        name="ttl_auth_tokens_expires",
    )

    # Audit logs
    db.audit_logs.create_index(
        [("user_id", ASCENDING), ("created_at", DESCENDING)],
        name="idx_audit_logs_user_created",
    )


def get_db() -> Database:
    return current_app.extensions["db"]


def get_mongo_client() -> MongoClient:
    return current_app.extensions["mongo_client"]
