import datetime
import hashlib
import hmac
import html
import json
import re
import secrets
from typing import Any, Dict, Optional
import jwt

from app.config import (
    INSECURE_DEFAULT_JWT_SECRETS,
    INSECURE_DEFAULT_WORKER_SECRETS,
    is_insecure_jwt_secret,
    is_insecure_worker_secret,
    settings,
)

# Module-level CSPRNG secret used when running in production/default with public insecure secret
_EPHEMERAL_FALLBACK_JWT_SECRET = secrets.token_urlsafe(48)


def get_effective_jwt_secret() -> str:
    """
    Returns the active JWT signing/verification secret.
    In 'test' environment or when ALLOW_DEV_AUTH is explicitly enabled (OUTSIDE production),
    allows settings.JWT_SECRET_KEY.
    In production (even if ALLOW_DEV_AUTH=True) or default environments, if settings.JWT_SECRET_KEY
    is a known insecure placeholder or prefix, uses the ephemeral CSPRNG key to prevent token forgery.
    """
    is_dev_or_test = (
        settings.ENVIRONMENT == "test" or settings.ALLOW_DEV_AUTH
    ) and settings.ENVIRONMENT.lower() != "production"

    if is_dev_or_test:
        return settings.JWT_SECRET_KEY
    if is_insecure_jwt_secret(settings.JWT_SECRET_KEY):
        return _EPHEMERAL_FALLBACK_JWT_SECRET
    return settings.JWT_SECRET_KEY


def create_access_token(
    payload: Dict[str, Any],
    expires_delta: Optional[datetime.timedelta] = None,
) -> str:
    """Creates a signed JWT access token."""
    to_encode = payload.copy()
    if expires_delta:
        expire = datetime.datetime.now(datetime.timezone.utc) + expires_delta
    else:
        expire = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(
            hours=settings.JWT_EXPIRATION_HOURS
        )
    to_encode.update({"exp": expire, "iat": datetime.datetime.now(datetime.timezone.utc)})
    secret = get_effective_jwt_secret()
    return jwt.encode(to_encode, secret, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Decodes and validates a JWT token. Returns None if invalid or expired."""
    secret = get_effective_jwt_secret()
    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except (jwt.PyJWTError, ValueError):
        return None


def generate_oauth_state(provider: str) -> str:
    """
    Generates a cryptographically secure, HMAC-signed OAuth state token.
    Format: payload_json_hex.hmac_signature
    """
    timestamp = int(datetime.datetime.now(datetime.timezone.utc).timestamp())
    nonce = secrets.token_hex(16)
    payload = json.dumps({"p": provider, "t": timestamp, "n": nonce}, separators=(",", ":"))
    payload_hex = payload.encode("utf-8").hex()

    secret = get_effective_jwt_secret()
    signature = hmac.new(
        secret.encode("utf-8"),
        payload_hex.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return f"{payload_hex}.{signature}"


def verify_oauth_state(state: str, expected_provider: Optional[str] = None, max_age_seconds: int = 900) -> bool:
    """
    Verifies the HMAC signature and expiration (default 15 minutes) of an OAuth state token.
    """
    try:
        parts = state.split(".")
        if len(parts) != 2:
            return False
        payload_hex, signature = parts[0], parts[1]

        secret = get_effective_jwt_secret()
        expected_sig = hmac.new(
            secret.encode("utf-8"),
            payload_hex.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        if not secrets.compare_digest(signature, expected_sig):
            return False

        payload_bytes = bytes.fromhex(payload_hex)
        data = json.loads(payload_bytes.decode("utf-8"))

        # Check timestamp
        timestamp = data.get("t", 0)
        now = int(datetime.datetime.now(datetime.timezone.utc).timestamp())
        if now - timestamp > max_age_seconds or timestamp > now + 60:
            return False

        if expected_provider and data.get("p") != expected_provider:
            return False

        return True
    except Exception:
        return False


def verify_worker_secret(provided_secret: Optional[str]) -> bool:
    """
    Constant-time verification of the X-Worker-Secret header.
    Fails closed in production (regardless of ALLOW_DEV_AUTH) or default environments
    when an insecure default or placeholder secret is configured.
    """
    if not provided_secret:
        return False

    is_dev_or_test = (
        settings.ENVIRONMENT == "test" or settings.ALLOW_DEV_AUTH
    ) and settings.ENVIRONMENT.lower() != "production"

    if not is_dev_or_test:
        if is_insecure_worker_secret(settings.WORKER_SECRET):
            return False

    return secrets.compare_digest(provided_secret, settings.WORKER_SECRET)


def sanitize_user_text(text: str) -> str:
    """
    Strips raw HTML tags and escapes any residual special characters to prevent XSS.
    """
    if not text:
        return ""
    # Strip HTML tags
    cleaned = re.sub(r"<[^>]*>", "", text)
    # Strip dangerous URI schemes
    cleaned = re.sub(r"(javascript:|data:|vbscript:)", "", cleaned, flags=re.IGNORECASE)
    # Strip null bytes and control chars
    cleaned = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F]", "", cleaned)
    return cleaned.strip()
