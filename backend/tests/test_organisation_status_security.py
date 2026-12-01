from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.jwt import create_access_token
from app.db.dependencies import get_db
from app.main import app
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User


@pytest.fixture
def client():
    test_engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    User.__table__.create(bind=test_engine)
    Organisation.__table__.create(bind=test_engine)
    OrganisationMembership.__table__.create(bind=test_engine)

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


def create_user(client, email):
    db = client.app.state.testing_session_local()

    try:
        user = User(
            id=uuid4(),
            full_name="Security Test User",
            email=email,
            password_hash="test-password-hash",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return str(user.id)
    finally:
        db.close()


def create_organisation(client, status="ACTIVE"):
    db = client.app.state.testing_session_local()

    try:
        organisation = Organisation(
            id=uuid4(),
            name="Security Test Organisation",
            slug=f"security-{uuid4().hex[:12]}",
            email=f"{uuid4().hex[:8]}@example.com",
            status=status,
        )
        db.add(organisation)
        db.commit()
        db.refresh(organisation)
        return str(organisation.id)
    finally:
        db.close()


def create_membership(
    client,
    organisation_id,
    user_id,
    role="OWNER",
    is_active=True,
):
    db = client.app.state.testing_session_local()

    try:
        membership = OrganisationMembership(
            id=uuid4(),
            organisation_id=UUID(organisation_id),
            user_id=UUID(user_id),
            role=role,
            is_active=is_active,
        )
        db.add(membership)
        db.commit()
        db.refresh(membership)
        return str(membership.id)
    finally:
        db.close()


def auth_headers(user_id):
    token = create_access_token(user_id)
    return {"Authorization": f"Bearer {token}"}


def create_owner_and_organisation(client, status):
    owner_id = create_user(client, f"owner-{uuid4().hex[:8]}@example.com")
    organisation_id = create_organisation(client, status)
    create_membership(client, organisation_id, owner_id, "OWNER")
    return owner_id, organisation_id


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_create_user_is_blocked_for_inactive_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )

    email = f"new-{uuid4().hex[:8]}@example.com"

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=auth_headers(owner_id),
        json={
            "full_name": "New Security User",
            "email": email,
            "password": "TestPassword123",
            "role": "AGENT",
        },
    )

    assert response.status_code == 400

    db = client.app.state.testing_session_local()
    try:
        assert db.query(User).filter(User.email == email).first() is None
    finally:
        db.close()


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_create_membership_is_blocked_for_inactive_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )
    target_user_id = create_user(
        client,
        f"target-{uuid4().hex[:8]}@example.com",
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/members",
        headers=auth_headers(owner_id),
        json={
            "user_id": target_user_id,
            "role": "AGENT",
        },
    )

    assert response.status_code == 400

    db = client.app.state.testing_session_local()
    try:
        membership = (
            db.query(OrganisationMembership)
            .filter(
                OrganisationMembership.organisation_id == UUID(organisation_id),
                OrganisationMembership.user_id == UUID(target_user_id),
            )
            .first()
        )
        assert membership is None
    finally:
        db.close()


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_reactivate_membership_is_blocked_for_inactive_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )
    target_user_id = create_user(
        client,
        f"target-{uuid4().hex[:8]}@example.com",
    )
    membership_id = create_membership(
        client,
        organisation_id,
        target_user_id,
        role="AGENT",
        is_active=False,
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/members",
        headers=auth_headers(owner_id),
        json={
            "user_id": target_user_id,
            "role": "AGENT",
        },
    )

    assert response.status_code == 400

    db = client.app.state.testing_session_local()
    try:
        membership = db.get(
            OrganisationMembership,
            UUID(membership_id),
        )
        assert membership is not None
        assert membership.is_active is False
    finally:
        db.close()


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_change_membership_role_is_blocked_for_inactive_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )
    target_user_id = create_user(
        client,
        f"target-{uuid4().hex[:8]}@example.com",
    )
    membership_id = create_membership(
        client,
        organisation_id,
        target_user_id,
        role="AGENT",
    )

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}/members/{membership_id}",
        headers=auth_headers(owner_id),
        json={"role": "REQUESTER"},
    )

    assert response.status_code == 400

    db = client.app.state.testing_session_local()
    try:
        membership = db.get(
            OrganisationMembership,
            UUID(membership_id),
        )
        assert membership is not None
        assert membership.role == "AGENT"
    finally:
        db.close()


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_deactivate_membership_is_allowed_for_inactive_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )
    target_user_id = create_user(
        client,
        f"target-{uuid4().hex[:8]}@example.com",
    )
    membership_id = create_membership(
        client,
        organisation_id,
        target_user_id,
        role="AGENT",
    )

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}/members/{membership_id}",
        headers=auth_headers(owner_id),
        json={"is_active": False},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_list_members_remains_available_for_inactive_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )

    response = client.get(
        f"/api/v1/organisations/{organisation_id}/members",
        headers=auth_headers(owner_id),
    )

    assert response.status_code == 200


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_owner_can_reactivate_organisation(
    client,
    organisation_status,
):
    owner_id, organisation_id = create_owner_and_organisation(
        client,
        organisation_status,
    )

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=auth_headers(owner_id),
        json={"status": "ACTIVE"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "ACTIVE"
