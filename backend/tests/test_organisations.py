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


def create_user(client, email="test@example.com", is_active=True):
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


def create_organisation(
    client,
    name="Test Organisation",
    slug="test-organisation",
    email="test@example.com",
    status="ACTIVE",
):
    db = client.app.state.testing_session_local()

    try:
        organisation = Organisation(
            id=uuid4(),
            name=name,
            slug=slug,
            email=email,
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
            organisation_id=UUID(str(organisation_id)),
            user_id=UUID(str(user_id)),
            role=role,
            is_active=is_active,
        )

        db.add(membership)
        db.commit()
        db.refresh(membership)

        return str(membership.id)
    finally:
        db.close()


def create_authenticated_member(
    client,
    role="OWNER",
    email="test@example.com",
    organisation_name="Test Organisation",
    organisation_slug="test-organisation",
    membership_active=True,
):
    user_id = create_user(client, email=email)

    organisation_id = create_organisation(
        client,
        name=organisation_name,
        slug=organisation_slug,
    )

    create_membership(
        client,
        organisation_id,
        user_id,
        role=role,
        is_active=membership_active,
    )

    return user_id, organisation_id


def get_auth_headers(user_id):
    token = create_access_token(user_id)

    return {
        "Authorization": f"Bearer {token}",
    }


def organisation_user_payload(
    email="newuser@example.com",
    role="AGENT",
):
    return {
        "full_name": "New Test User",
        "email": email,
        "password": "TestPassword123",
        "role": role,
    }


def test_public_organisation_creation_is_disabled(client):
    response = client.post(
        "/api/v1/organisations/",
        json={
            "name": "Test Organisation",
            "slug": "test-organisation",
            "email": "test@example.com",
            "status": "ACTIVE",
        },
    )

    assert response.status_code == 405


def test_get_organisations_requires_authentication(client):
    response = client.get("/api/v1/organisations/")

    assert response.status_code == 401


def test_get_all_organisations_returns_only_active_memberships(client):
    user_id = create_user(client)

    first_org = create_organisation(
        client,
        name="Organisation One",
        slug="organisation-one",
    )
    second_org = create_organisation(
        client,
        name="Organisation Two",
        slug="organisation-two",
    )
    third_org = create_organisation(
        client,
        name="Organisation Three",
        slug="organisation-three",
    )

    create_membership(client, first_org, user_id, "OWNER", True)
    create_membership(client, second_org, user_id, "AGENT", True)
    create_membership(client, third_org, user_id, "REQUESTER", False)

    response = client.get(
        "/api/v1/organisations/",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 200

    organisation_ids = {organisation["id"] for organisation in response.json()}

    assert organisation_ids == {first_org, second_org}


def test_get_organisations_does_not_return_other_users_organisations(client):
    user_id = create_user(client, email="first@example.com")
    other_user_id = create_user(client, email="second@example.com")

    first_org = create_organisation(
        client,
        name="First Organisation",
        slug="first-organisation",
    )
    second_org = create_organisation(
        client,
        name="Second Organisation",
        slug="second-organisation",
    )

    create_membership(client, first_org, user_id)
    create_membership(client, second_org, other_user_id)

    response = client.get(
        "/api/v1/organisations/",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == first_org


@pytest.mark.parametrize(
    "role",
    ["OWNER", "ADMIN", "AGENT", "REQUESTER"],
)
def test_get_organisation_by_active_member(client, role):
    user_id, organisation_id = create_authenticated_member(
        client,
        role=role,
    )

    response = client.get(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 200
    assert response.json()["id"] == organisation_id
    assert response.json()["name"] == "Test Organisation"


def test_get_organisation_requires_authentication(client):
    organisation_id = create_organisation(client)

    response = client.get(
        f"/api/v1/organisations/{organisation_id}",
    )

    assert response.status_code == 401


def test_get_organisation_denies_non_member(client):
    user_id = create_user(client)
    organisation_id = create_organisation(client)

    response = client.get(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 403


def test_get_organisation_denies_inactive_membership(client):
    user_id, organisation_id = create_authenticated_member(
        client,
        membership_active=False,
    )

    response = client.get(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 403


def test_get_nonexistent_organisation(client):
    user_id = create_user(client)

    response = client.get(
        "/api/v1/organisations/00000000-0000-0000-0000-000000000000",
        headers=get_auth_headers(user_id),
    )

    assert response.status_code == 403


@pytest.mark.parametrize("role", ["OWNER", "ADMIN"])
def test_put_update_organisation_allowed_for_owner_and_admin(client, role):
    user_id, organisation_id = create_authenticated_member(
        client,
        role=role,
    )

    response = client.put(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={
            "name": "Updated Organisation",
            "slug": "updated-organisation",
            "email": "updated@example.com",
            "status": "INACTIVE",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Organisation"
    assert response.json()["slug"] == "updated-organisation"
    assert response.json()["status"] == "INACTIVE"


@pytest.mark.parametrize("role", ["AGENT", "REQUESTER"])
def test_put_update_organisation_denied_for_agent_and_requester(client, role):
    user_id, organisation_id = create_authenticated_member(
        client,
        role=role,
    )

    response = client.put(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={
            "name": "Updated Organisation",
            "slug": "updated-organisation",
            "email": "updated@example.com",
            "status": "INACTIVE",
        },
    )

    assert response.status_code == 403


@pytest.mark.parametrize("role", ["OWNER", "ADMIN"])
def test_patch_update_organisation_allowed_for_owner_and_admin(client, role):
    user_id, organisation_id = create_authenticated_member(
        client,
        role=role,
    )

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"status": "SUSPENDED"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "SUSPENDED"
    assert response.json()["name"] == "Test Organisation"


@pytest.mark.parametrize("role", ["AGENT", "REQUESTER"])
def test_patch_update_organisation_denied_for_agent_and_requester(
    client,
    role,
):
    user_id, organisation_id = create_authenticated_member(
        client,
        role=role,
    )

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"status": "INACTIVE"},
    )

    assert response.status_code == 403


def test_patch_invalid_organisation_status(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"status": "DELETED"},
    )

    assert response.status_code == 422


def test_put_nonexistent_organisation(client):
    user_id = create_user(client)

    response = client.put(
        "/api/v1/organisations/00000000-0000-0000-0000-000000000000",
        headers=get_auth_headers(user_id),
        json={
            "name": "Missing Organisation",
            "slug": "missing-organisation",
            "email": "missing@example.com",
            "status": "ACTIVE",
        },
    )

    assert response.status_code == 403


def test_patch_nonexistent_organisation(client):
    user_id = create_user(client)

    response = client.patch(
        "/api/v1/organisations/00000000-0000-0000-0000-000000000000",
        headers=get_auth_headers(user_id),
        json={"status": "INACTIVE"},
    )

    assert response.status_code == 403


def test_patch_empty_data(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "At least one field must be provided for update."
    )


def test_put_duplicate_organisation_slug(client):
    user_id = create_user(client)

    first_org = create_organisation(
        client,
        name="Organisation One",
        slug="organisation-one",
    )
    second_org = create_organisation(
        client,
        name="Organisation Two",
        slug="organisation-two",
    )

    create_membership(client, first_org, user_id, "OWNER")
    create_membership(client, second_org, user_id, "OWNER")

    response = client.put(
        f"/api/v1/organisations/{second_org}",
        headers=get_auth_headers(user_id),
        json={
            "name": "Updated Organisation",
            "slug": "organisation-one",
            "email": "updated@example.com",
            "status": "ACTIVE",
        },
    )

    assert response.status_code == 409


def test_patch_duplicate_organisation_slug(client):
    user_id = create_user(client)

    first_org = create_organisation(
        client,
        name="Organisation One",
        slug="organisation-one",
    )
    second_org = create_organisation(
        client,
        name="Organisation Two",
        slug="organisation-two",
    )

    create_membership(client, first_org, user_id, "OWNER")
    create_membership(client, second_org, user_id, "OWNER")

    response = client.patch(
        f"/api/v1/organisations/{second_org}",
        headers=get_auth_headers(user_id),
        json={"slug": "organisation-one"},
    )

    assert response.status_code == 409


def test_patch_rejects_null_name(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"name": None},
    )

    assert response.status_code == 422


def test_patch_rejects_null_slug(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"slug": None},
    )

    assert response.status_code == 422


def test_patch_rejects_null_status(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"status": None},
    )

    assert response.status_code == 422


def test_patch_allows_null_email(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.patch(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"email": None},
    )

    assert response.status_code == 200
    assert response.json()["email"] is None


def test_put_rejects_missing_required_fields(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.put(
        f"/api/v1/organisations/{organisation_id}",
        headers=get_auth_headers(user_id),
        json={"status": "INACTIVE"},
    )

    assert response.status_code == 422


def test_failed_patch_preserves_existing_organisation(client):
    user_id = create_user(client)

    first_org = create_organisation(
        client,
        name="Original Organisation",
        slug="original-data",
    )
    second_org = create_organisation(
        client,
        name="Second Organisation",
        slug="second-data",
    )

    create_membership(client, first_org, user_id, "OWNER")
    create_membership(client, second_org, user_id, "OWNER")

    failed_response = client.patch(
        f"/api/v1/organisations/{second_org}",
        headers=get_auth_headers(user_id),
        json={"slug": "original-data"},
    )

    check_response = client.get(
        f"/api/v1/organisations/{second_org}",
        headers=get_auth_headers(user_id),
    )

    assert failed_response.status_code == 409
    assert check_response.status_code == 200
    assert check_response.json()["name"] == "Second Organisation"
    assert check_response.json()["slug"] == "second-data"
    assert check_response.json()["status"] == "ACTIVE"


def test_create_organisation_user_as_owner(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(),
    )

    assert response.status_code == 201
    assert response.json()["full_name"] == "New Test User"
    assert response.json()["email"] == "newuser@example.com"
    assert "password" not in response.json()
    assert "password_hash" not in response.json()


def test_create_organisation_user_as_admin(client):
    user_id, organisation_id = create_authenticated_member(
        client,
        role="ADMIN",
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(),
    )

    assert response.status_code == 201


@pytest.mark.parametrize("role", ["AGENT", "REQUESTER"])
def test_create_organisation_user_denied_for_agent_and_requester(
    client,
    role,
):
    user_id, organisation_id = create_authenticated_member(
        client,
        role=role,
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(),
    )

    assert response.status_code == 403


def test_admin_cannot_create_an_owner(client):
    user_id, organisation_id = create_authenticated_member(
        client,
        role="ADMIN",
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(role="OWNER"),
    )

    assert response.status_code == 403
    assert response.json()["detail"] == ("Only an OWNER can grant the OWNER role.")


def test_owner_can_create_another_owner(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(role="OWNER"),
    )

    assert response.status_code == 201


def test_create_organisation_user_duplicate_email(client):
    user_id, organisation_id = create_authenticated_member(client)

    create_user(
        client,
        email="existing@example.com",
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(email="existing@example.com"),
    )

    assert response.status_code == 409


def test_create_organisation_user_duplicate_email_case_insensitive(client):
    user_id, organisation_id = create_authenticated_member(client)

    create_user(
        client,
        email="existing@example.com",
    )

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(email="EXISTING@example.com"),
    )

    assert response.status_code == 409


def test_create_organisation_user_with_invalid_email(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(email="invalid-email"),
    )

    assert response.status_code == 422


def test_create_organisation_user_with_invalid_role(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(role="SUPERADMIN"),
    )

    assert response.status_code == 422


def test_create_organisation_user_requires_authentication(client):
    organisation_id = create_organisation(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        json=organisation_user_payload(),
    )

    assert response.status_code == 401


def test_create_organisation_user_does_not_create_user_for_non_member(client):
    user_id = create_user(client)
    organisation_id = create_organisation(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(),
    )

    assert response.status_code == 403

    db = client.app.state.testing_session_local()

    try:
        created_user = (
            db.query(User).filter(User.email == "newuser@example.com").first()
        )

        assert created_user is None
    finally:
        db.close()


def test_create_organisation_user_creates_membership(client):
    user_id, organisation_id = create_authenticated_member(client)

    response = client.post(
        f"/api/v1/organisations/{organisation_id}/users",
        headers=get_auth_headers(user_id),
        json=organisation_user_payload(role="AGENT"),
    )

    assert response.status_code == 201

    db = client.app.state.testing_session_local()

    try:
        membership = (
            db.query(OrganisationMembership)
            .filter(
                OrganisationMembership.organisation_id == UUID(organisation_id),
                OrganisationMembership.user_id == UUID(response.json()["id"]),
            )
            .first()
        )

        assert membership is not None
        assert membership.role == "AGENT"
        assert membership.is_active is True
    finally:
        db.close()
