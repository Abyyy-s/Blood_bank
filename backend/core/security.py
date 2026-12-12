"""
Life Link - Security & Cryptography Utilities
Provides password hashing, verification, token generation, unit number creation,
and CSRF verification helpers.
"""

import hmac
import secrets
from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash
from flask import session, request, current_app

from backend.core.errors import ValidationError, AuthorizationError


def hash_password(password: str) -> str:
    """Hash a plaintext password using modern scrypt algorithm."""
    if not password or len(password) < 6:
        raise ValidationError("Password must be at least 6 characters long.")
    return generate_password_hash(password, method="scrypt")


def verify_password(password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a stored hash."""
    if not password or not hashed_password:
        return False
    return check_password_hash(hashed_password, password)


def generate_secure_token(nbytes: int = 32) -> str:
    """Generate a cryptographically secure URL-safe token."""
    return secrets.token_urlsafe(nbytes)


def generate_unit_number(bank_id: int = 1, component_type: str = "Whole Blood") -> str:
    """
    Generate a standardized serialized blood unit barcode identifier.
    Format: LL-{BANK_ID}-{DATE}-{RANDOM_HEX}
    Example: LL-1-20260824-9F8C
    """
    date_str = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_suffix = secrets.token_hex(6).upper()
    return f"LL-{bank_id}-{date_str}-{random_suffix}"


def generate_csrf_token() -> str:
    """Generate and store CSRF token in current session."""
    if "csrf_token" not in session:
        session["csrf_token"] = secrets.token_hex(32)
    return session["csrf_token"]


def verify_csrf_token(token: str = None) -> bool:
    """
    Verify CSRF token from header or form data against session.
    Only enforced if CSRF_ENABLED is True in current config.
    """
    if not current_app.config.get("CSRF_ENABLED", True):
        return True

    session_token = session.get("csrf_token")
    if not session_token:
        return False

    if not token:
        token = request.headers.get("X-CSRF-Token") or request.form.get("csrf_token")

    if not token:
        return False

    return hmac.compare_digest(session_token, token)
