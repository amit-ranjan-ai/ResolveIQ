from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.jwt import create_access_token
from app.db.dependencies import get_db
from app.main import app
from app.models.user import User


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


def create_test_user(
    client,
    email="test@example.com",
    is_active=True,
):
    db = client.app.state.testing_session_local()

    try:
        user = User(
            id=uuid4(),
            full_name="Test User",
            email=email,
            password_hash="test-password-hash",
            is_active=is_active,
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        return str(user.id)
    finally:
        db.close()


def get_auth_headers(user_id):
    token = create_access_token(user_id)

    return {
        "Authorization": f"Bearer {token}",
    }


def test_public_user_registration_is_disabled(client):
    response = client.post(
        "/api/v1/users/",
        json={
            "full_name": "Test User",
            "email": "test@example.com",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 404


def test_get_current_user_profile(client):
    user_id = create_test_user(client)

    response = client.get(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 200
    assert response.json()["id"] == user_id
    assert response.json()["full_name"] == "Test User"
    assert "password" not in response.json()
    assert "password_hash" not in response.json()


def test_get_current_user_without_token(client):
    response = client.get("/api/v1/users/me")

    assert response.status_code == 401


def test_get_current_user_with_invalid_token(client):
    response = client.get(
        "/api/v1/users/me",
        headers={
            "Authorization": "Bearer invalid-token",
        },
    )

    assert response.status_code == 401


def test_get_current_user_with_inactive_account(client):
    user_id = create_test_user(
        client,
        is_active=False,
    )

    response = client.get(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 401


def test_update_current_user_profile(client):
    user_id = create_test_user(client)

    response = client.patch(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
        json={
            "full_name": "Updated Test User",
        },
    )

    assert response.status_code == 200
    assert response.json()["full_name"] == "Updated Test User"


def test_update_current_user_without_token(client):
    response = client.patch(
        "/api/v1/users/me",
        json={
            "full_name": "Updated Test User",
        },
    )

    assert response.status_code == 401


def test_update_current_user_with_inactive_account(client):
    user_id = create_test_user(
        client,
        is_active=False,
    )

    response = client.patch(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
        json={
            "full_name": "Updated Test User",
        },
    )

    assert response.status_code == 401

    db = client.app.state.testing_session_local()

    try:
        user = db.get(User, UUID(user_id))
        assert user.full_name == "Test User"
    finally:
        db.close()


@pytest.mark.parametrize(
    "full_name",
    [
        "",
        "A",
        " ",
        "   ",
        " A ",
    ],
)
def test_update_current_user_rejects_invalid_full_name(
    client,
    full_name,
):
    user_id = create_test_user(client)

    response = client.patch(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
        json={
            "full_name": full_name,
        },
    )

    assert response.status_code == 422


def test_update_current_user_rejects_missing_full_name(client):
    user_id = create_test_user(client)

    response = client.patch(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
        json={},
    )

    assert response.status_code == 422


def test_update_current_user_trims_full_name(client):
    user_id = create_test_user(client)

    response = client.patch(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
        json={
            "full_name": "  Updated Test User  ",
        },
    )

    assert response.status_code == 200
    assert response.json()["full_name"] == "Updated Test User"


def test_update_current_user_does_not_change_email_or_status(client):
    user_id = create_test_user(client)

    response = client.patch(
        "/api/v1/users/me",
        headers=get_auth_headers(user_id),
        json={
            "full_name": "Updated Test User",
        },
    )

    assert response.status_code == 200

    db = client.app.state.testing_session_local()

    try:
        user = db.get(User, UUID(user_id))

        assert user.full_name == "Updated Test User"
        assert user.email == "test@example.com"
        assert user.is_active is True
    finally:
        db.close()
