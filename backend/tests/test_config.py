import pytest
from pydantic import ValidationError

from app.core.config import Settings


def create_settings(**overrides) -> Settings:
    values = {
        "DB_PASSWORD": "test_database_password",
        "JWT_SECRET_KEY": "a" * 64,
    }
    values.update(overrides)

    return Settings(_env_file=None, **values)


def test_settings_accept_valid_jwt_configuration():
    settings = create_settings()

    assert settings.JWT_ALGORITHM == "HS256"
    assert settings.ACCESS_TOKEN_EXPIRE_MINUTES == 30
    assert len(settings.JWT_SECRET_KEY.encode("utf-8")) == 64


def test_settings_reject_jwt_secret_shorter_than_32_bytes():
    with pytest.raises(ValidationError):
        create_settings(JWT_SECRET_KEY="a" * 31)


def test_settings_accept_jwt_secret_with_exactly_32_bytes():
    settings = create_settings(JWT_SECRET_KEY="a" * 32)

    assert len(settings.JWT_SECRET_KEY.encode("utf-8")) == 32


def test_settings_reject_unsupported_jwt_algorithm():
    with pytest.raises(ValidationError):
        create_settings(JWT_ALGORITHM="HS384")


def test_settings_reject_zero_token_expiration():
    with pytest.raises(ValidationError):
        create_settings(ACCESS_TOKEN_EXPIRE_MINUTES=0)


def test_settings_reject_negative_token_expiration():
    with pytest.raises(ValidationError):
        create_settings(ACCESS_TOKEN_EXPIRE_MINUTES=-30)
