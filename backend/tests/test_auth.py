from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.dependencies import get_db
from app.main import app
from app.models.user import User
from app.services.login_rate_limiter import (
    LoginRateLimiterUnavailable,
    LoginRateLimitExceeded,
)


@pytest.fixture
def client():
    test_engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    User.__table__.create(bind=test_engine)

    testing_session_local = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    app.state.testing_session_local = testing_session_local

    def override_get_db():
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(get_db, None)

        if hasattr(app.state, "testing_session_local"):
            del app.state.testing_session_local

        test_engine.dispose()


@pytest.fixture
def disable_rate_limiter(monkeypatch):
    from app.api.v1 import auth

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "check_ip_limit",
        lambda client_ip: None,
    )
    monkeypatch.setattr(
        auth.login_rate_limiter,
        "check_account_cooldown",
        lambda client_ip, email: None,
    )
    monkeypatch.setattr(
        auth.login_rate_limiter,
        "record_failure",
        lambda client_ip, email: None,
    )
    monkeypatch.setattr(
        auth.login_rate_limiter,
        "reset_failures",
        lambda client_ip, email: None,
    )


def create_test_user(
    client,
    email="test@example.com",
    password="CorrectPassword123",
    is_active=True,
):
    db = client.app.state.testing_session_local()

    try:
        user = User(
            id=uuid4(),
            full_name="Test User",
            email=email,
            password_hash=hash_password(password),
            is_active=is_active,
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        return str(user.id)
    finally:
        db.close()


def test_login_success_returns_access_token(
    client,
    disable_rate_limiter,
):
    create_test_user(client)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["access_token"]
    assert data["token_type"] == "bearer"
    assert data["expires_in"] == 1800


def test_login_normalizes_email(
    client,
    disable_rate_limiter,
):
    create_test_user(client)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "  TEST@EXAMPLE.COM  ",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 200


def test_login_rejects_unknown_email(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    recorded_failures = []

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "record_failure",
        lambda client_ip, email: recorded_failures.append((client_ip, email)),
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."
    assert len(recorded_failures) == 1
    assert recorded_failures[0][1] == "unknown@example.com"


def test_login_rejects_incorrect_password(
    client,
    disable_rate_limiter,
):
    create_test_user(client)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."


def test_login_records_incorrect_password(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    create_test_user(client)
    recorded_failures = []

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "record_failure",
        lambda client_ip, email: recorded_failures.append((client_ip, email)),
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 401
    assert len(recorded_failures) == 1
    assert recorded_failures[0][1] == "test@example.com"


def test_login_rejects_inactive_account(
    client,
    disable_rate_limiter,
):
    create_test_user(
        client,
        is_active=False,
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "User account is inactive."


def test_login_clears_failures_after_success(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    create_test_user(client)
    reset_calls = []

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "reset_failures",
        lambda client_ip, email: reset_calls.append((client_ip, email)),
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 200
    assert len(reset_calls) == 1
    assert reset_calls[0][1] == "test@example.com"


def test_login_returns_429_when_ip_limit_is_exceeded(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    def reject_ip(client_ip):
        raise LoginRateLimitExceeded(45)

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "check_ip_limit",
        reject_ip,
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 429
    assert response.headers["Retry-After"] == "45"


def test_login_returns_429_during_account_cooldown(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    def reject_account(client_ip, email):
        raise LoginRateLimitExceeded(120)

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "check_account_cooldown",
        reject_account,
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 429
    assert response.headers["Retry-After"] == "120"


def test_login_returns_503_when_rate_limiter_is_unavailable(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    def fail_closed(client_ip):
        raise LoginRateLimiterUnavailable

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "check_ip_limit",
        fail_closed,
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "Authentication service temporarily unavailable."
    )


def test_login_returns_503_when_failure_recording_fails(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    def fail_recording(client_ip, email):
        raise LoginRateLimiterUnavailable

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "record_failure",
        fail_recording,
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 503


def test_login_returns_503_when_failure_reset_fails(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    create_test_user(client)

    def fail_reset(client_ip, email):
        raise LoginRateLimiterUnavailable

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "reset_failures",
        fail_reset,
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 503


def test_login_ignores_spoofed_forwarded_ip_header(
    client,
    disable_rate_limiter,
    monkeypatch,
):
    from app.api.v1 import auth

    received_ips = []

    monkeypatch.setattr(
        auth.login_rate_limiter,
        "check_ip_limit",
        lambda client_ip: received_ips.append(client_ip),
    )

    spoofed_ip = "198.51.100.123"

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "WrongPassword123",
        },
        headers={
            "X-Forwarded-For": spoofed_ip,
        },
    )

    assert response.status_code == 401
    assert len(received_ips) == 1
    assert received_ips[0] == "testclient"
    assert received_ips[0] != spoofed_ip


def test_login_rejects_missing_email(
    client,
    disable_rate_limiter,
):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "password": "CorrectPassword123",
        },
    )

    assert response.status_code == 422


def test_login_rejects_missing_password(
    client,
    disable_rate_limiter,
):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "test@example.com",
        },
    )

    assert response.status_code == 422
