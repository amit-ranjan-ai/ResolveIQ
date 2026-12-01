import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.jwt import create_access_token
from app.db.base import Base
from app.db.dependencies import get_db
from app.main import app
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User
from tests.test_knowledge_articles import create_article
from tests.test_tickets import create_ticket, create_ticket_context


@pytest.fixture
def db_session_factory():
    test_engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=test_engine)

    testing_session_local = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    def override_get_db():
        db = testing_session_local()

        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    yield testing_session_local

    app.dependency_overrides.pop(get_db, None)
    test_engine.dispose()


@pytest.fixture
def client(db_session_factory):
    with TestClient(app) as test_client:
        yield test_client


def create_search_organisation(db_session_factory):
    with db_session_factory() as db:
        organisation = Organisation(
            name="Test Organisation",
            slug=f"test-organisation-{uuid.uuid4().hex[:8]}",
            status="ACTIVE",
        )
        db.add(organisation)
        db.commit()

        return {"id": str(organisation.id)}


def authenticate_search_role(
    client,
    db_session_factory,
    organisation_id,
    role,
):
    with db_session_factory() as db:
        user = User(
            full_name=f"Test {role.title()}",
            email=f"{role.lower()}-{uuid.uuid4()}@example.com",
            password_hash="test-password-hash",
        )

        db.add(user)
        db.flush()

        membership = OrganisationMembership(
            organisation_id=uuid.UUID(str(organisation_id)),
            user_id=user.id,
            role=role,
            is_active=True,
        )

        db.add(membership)
        db.commit()

        token = create_access_token(str(user.id))

    client.headers.update({"Authorization": f"Bearer {token}"})


def search_url(organisation_id, query):
    return f"/api/v1/organisations/{organisation_id}/search?q={query}"


def test_owner_can_search_tickets(client, db_session_factory):
    context = create_ticket_context(db_session_factory, role="OWNER")
    ticket_response = create_ticket(client, context)

    assert ticket_response.status_code == 201

    response = client.get(search_url(context["organisation_id"], "application"))

    assert response.status_code == 200

    data = response.json()

    assert data["query"] == "application"
    assert len(data["tickets"]) == 1
    assert data["tickets"][0]["subject"] == "Unable to access application"
    assert data["tickets"][0]["ticket_number"].startswith("RIQ-")


def test_requester_can_search_own_ticket(client, db_session_factory):
    context = create_ticket_context(
        db_session_factory,
        role="REQUESTER",
    )
    ticket_response = create_ticket(client, context)

    assert ticket_response.status_code == 201

    response = client.get(search_url(context["organisation_id"], "application"))

    assert response.status_code == 200

    data = response.json()

    assert len(data["tickets"]) == 1
    assert data["tickets"][0]["subject"] == "Unable to access application"


def test_requester_can_only_search_own_user_record(
    client,
    db_session_factory,
):
    context = create_ticket_context(
        db_session_factory,
        role="REQUESTER",
    )
    client.headers.update({"Authorization": f"Bearer {context['access_token']}"})
    response = client.get(search_url(context["organisation_id"], "Test Caller"))

    assert response.status_code == 200

    data = response.json()

    assert len(data["users"]) == 1
    assert data["users"][0]["id"] == context["caller_user_id"]
    assert data["users"][0]["role"] == "REQUESTER"


def test_search_requires_authentication(client, db_session_factory):
    context = create_ticket_context(db_session_factory)

    response = client.get(search_url(context["organisation_id"], "application"))

    assert response.status_code == 401


@pytest.mark.parametrize("query", ["a", ""])
def test_search_rejects_queries_shorter_than_two_characters(
    client,
    db_session_factory,
    query,
):
    context = create_ticket_context(db_session_factory)
    client.headers.update({"Authorization": f"Bearer {context['access_token']}"})

    response = client.get(search_url(context["organisation_id"], query))

    assert response.status_code == 422


def test_search_rejects_whitespace_only_query(
    client,
    db_session_factory,
):
    context = create_ticket_context(db_session_factory)

    client.headers.update({"Authorization": f"Bearer {context['access_token']}"})

    response = client.get(search_url(context["organisation_id"], "%20%20"))

    assert response.status_code == 422


def test_requester_can_search_only_published_articles(
    client,
    db_session_factory,
):
    organisation = create_search_organisation(db_session_factory)
    authenticate_search_role(
        client,
        db_session_factory,
        organisation["id"],
        "OWNER",
    )
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    draft = create_article(
        client,
        organisation["id"],
        "Draft Network Guide",
    )
    published = create_article(
        client,
        organisation["id"],
        "Published Network Guide",
    )

    assert draft.status_code == 201
    assert published.status_code == 201

    publish_response = client.patch(
        f"{base_url}/{published.json()['id']}",
        json={"status": "PUBLISHED"},
    )

    assert publish_response.status_code == 200

    authenticate_search_role(
        client,
        db_session_factory,
        organisation["id"],
        "REQUESTER",
    )

    response = client.get(search_url(organisation["id"], "Network Guide"))

    assert response.status_code == 200

    data = response.json()

    assert len(data["articles"]) == 1
    assert data["articles"][0]["title"] == "Published Network Guide"
    assert data["articles"][0]["status"] == "PUBLISHED"


def test_global_search_does_not_return_other_organisation_articles(
    client,
    db_session_factory,
):
    first_organisation = create_search_organisation(db_session_factory)
    second_organisation = create_search_organisation(db_session_factory)

    authenticate_search_role(
        client,
        db_session_factory,
        first_organisation["id"],
        "OWNER",
    )

    first_article = create_article(
        client,
        first_organisation["id"],
        "First Organisation Security Guide",
    )

    assert first_article.status_code == 201

    # Create an article in the second organisation using its own owner.
    authenticate_search_role(
        client,
        db_session_factory,
        second_organisation["id"],
        "OWNER",
    )

    second_article = create_article(
        client,
        second_organisation["id"],
        "Second Organisation Security Guide",
    )

    assert second_article.status_code == 201

    # Authenticate as the first organisation's owner again.
    # Authenticate as the first organisation's owner again.
    authenticate_search_role(
        client,
        db_session_factory,
        first_organisation["id"],
        "OWNER",
    )

    response = client.get(search_url(first_organisation["id"], "Security Guide"))

    assert response.status_code == 200

    articles = response.json()["articles"]

    assert len(articles) == 1
    assert articles[0]["title"] == "First Organisation Security Guide"
    assert articles[0]["id"] == first_article.json()["id"]
