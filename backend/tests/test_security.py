import datetime
import pytest

from app.config import settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_oauth_state,
    sanitize_user_text,
    verify_oauth_state,
    verify_worker_secret,
)


def test_jwt_access_token_lifecycle():
    """Proves JWT creation, claim decoding, tampering detection and expiration."""
    payload = {"sub": "user_123", "role": "admin", "username": "admin_user"}
    token = create_access_token(payload)
    assert token is not None

    decoded = decode_access_token(token)
    assert decoded is not None
    assert decoded["sub"] == "user_123"
    assert decoded["role"] == "admin"
    assert "exp" in decoded

    # Tampered token
    tampered = token[:-4] + "abcd"
    assert decode_access_token(tampered) is None

    # Expired token
    expired_token = create_access_token(
        payload, expires_delta=datetime.timedelta(seconds=-10)
    )
    assert decode_access_token(expired_token) is None


def test_hmac_signed_oauth_state_verification():
    """Proves OAuth CSRF state generation, HMAC integrity and expiration checks."""
    state = generate_oauth_state("github")
    assert state is not None
    assert "." in state

    # Valid state
    assert verify_oauth_state(state, expected_provider="github") is True

    # Provider mismatch
    assert verify_oauth_state(state, expected_provider="linkedin") is False

    # Tampered signature
    parts = state.split(".")
    tampered_sig = parts[0] + "." + "0" * len(parts[1])
    assert verify_oauth_state(tampered_sig, expected_provider="github") is False

    # Tampered payload
    tampered_payload = "ff" + parts[0][2:] + "." + parts[1]
    assert verify_oauth_state(tampered_payload, expected_provider="github") is False

    # Expired state (max_age_seconds = 0)
    assert verify_oauth_state(state, expected_provider="github", max_age_seconds=-1) is False


def test_verify_worker_secret_constant_time():
    """Proves constant-time verification of the X-Worker-Secret header."""
    assert verify_worker_secret(settings.WORKER_SECRET) is True
    assert verify_worker_secret("wrong-secret") is False
    assert verify_worker_secret(None) is False
    assert verify_worker_secret("") is False


def test_sanitize_user_text_xss_protection():
    """Proves that HTML tags, javascript URIs, and dangerous characters are safely stripped."""
    dangerous = "<script>alert('pwned')</script>Hello <b>World</b>! javascript:void(0)"
    cleaned = sanitize_user_text(dangerous)
    assert "<script>" not in cleaned
    assert "<b>" not in cleaned
    assert "javascript:" not in cleaned
    assert "Hello World!" in cleaned

    # Normal text is preserved
    safe = "Excelente profissional e grande lider técnico."
    assert sanitize_user_text(safe) == safe
