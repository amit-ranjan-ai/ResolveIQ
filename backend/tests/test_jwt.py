from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core.config import settings
from app.core.jwt import create_access_token, verify_access_token


def encode_test_token(payload: dict, secret: str | None = None) -> str:
    """Create a signed test token with a custom payload."""

    return jwt.encode(
        payload,
        secret or settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )


def valid_payload() -> dict:
    """Return a payload containing all expected access-token claims."""

    now = datetime.now(UTC)

    return {
        "sub": "test-user-id",
        "iat": now,
        "exp": now + timedelta(minutes=5),
        "type": "access",
    }


def test_create_and_verify_access_token():
    token = create_access_token("test-user-id")

    assert isinstance(token, str)
    assert verify_access_token(token) == "test-user-id"


def test_verify_access_token_rejects_expired_token():
    now = datetime.now(UTC)

    token = encode_test_token(
        {
            "sub": "test-user-id",
            "iat": now - timedelta(minutes=10),
            "exp": now - timedelta(minutes=5),
            "type": "access",
        }
    )

    assert verify_access_token(token) is None


@pytest.mark.parametrize("missing_claim", ["sub", "iat", "exp", "type"])
def test_verify_access_token_rejects_missing_required_claims(missing_claim):
    payload = valid_payload()
    payload.pop(missing_claim)

    token = encode_test_token(payload)

    assert verify_access_token(token) is None


def test_verify_access_token_rejects_empty_subject():
    payload = valid_payload()
    payload["sub"] = ""

    token = encode_test_token(payload)

    assert verify_access_token(token) is None


def test_verify_access_token_rejects_wrong_token_type():
    payload = valid_payload()
    payload["type"] = "refresh"

    token = encode_test_token(payload)

    assert verify_access_token(token) is None


def test_verify_access_token_rejects_invalid_signature():
    token = encode_test_token(
        valid_payload(),
        secret="different-test-secret-" * 3,
    )

    assert verify_access_token(token) is None


def test_verify_access_token_rejects_unsupported_algorithm():
    token = jwt.encode(
        valid_payload(),
        settings.JWT_SECRET_KEY,
        algorithm="HS384",
    )

    assert verify_access_token(token) is None


def test_verify_access_token_rejects_malformed_token():
    assert verify_access_token("this-is-not-a-valid-jwt") is None
