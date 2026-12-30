from email.message import EmailMessage
import logging
import smtplib
from typing import Any

from flask import current_app

from app.common.security import utc_now
from app.db import get_db

logger = logging.getLogger(__name__)


def send_email(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: str,
    action_url: str | None = None,
    category: str = "transactional",
) -> dict[str, Any]:
    smtp_host = current_app.config.get("SMTP_HOST", "")
    smtp_port = current_app.config.get("SMTP_PORT", 587)
    smtp_user = current_app.config.get("SMTP_USER", "")
    smtp_password = current_app.config.get("SMTP_PASSWORD", "")
    smtp_from = current_app.config.get("SMTP_FROM", "Karda <no-reply@karda.app>")

    delivered_via = "dev_outbox"
    if smtp_host:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = smtp_from
        msg["To"] = to_email
        msg.set_content(text_body)
        msg.add_alternative(html_body, subtype="html")

        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.ehlo()
            server.starttls()
            if smtp_user and smtp_password:
                server.login(smtp_user, smtp_password)
            server.send_message(msg)
        delivered_via = "smtp"
    else:
        db = get_db()
        db.dev_emails.insert_one(
            {
                "to_email": to_email,
                "subject": subject,
                "text_body": text_body,
                "action_url": action_url,
                "category": category,
                "created_at": utc_now(),
            }
        )
        logger.info(
            "[DEV EMAIL] To=%s | Subject=%s | ActionURL=%s",
            to_email,
            subject,
            action_url,
        )

    result: dict[str, Any] = {"delivered_via": delivered_via}
    if not smtp_host and current_app.config.get("DEV_EXPOSE_AUTH_LINKS") and action_url:
        result["dev_action_url"] = action_url
    return result
