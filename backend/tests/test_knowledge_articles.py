import uuid

from app.core.jwt import create_access_token
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User

pytest_plugins = ("tests.test_teams",)

from tests.test_teams import create_organisation


def authenticate_as_role(client, organisation_id, role):
    db = client.testing_session_local()

    try:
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
    finally:
        db.close()


def create_article(client, organisation_id, title="Network Troubleshooting"):
    return client.post(
        f"/api/v1/organisations/{organisation_id}/knowledge-articles",
        json={
            "title": title,
            "summary": "Steps to troubleshoot network problems.",
            "content": "Check the network cable, router, and connectivity settings.",
        },
    )


def test_create_knowledge_article(client):
    organisation = create_organisation(client)

    response = create_article(client, organisation["id"])

    assert response.status_code == 201
    assert response.json()["title"] == "Network Troubleshooting"
    assert response.json()["status"] == "DRAFT"
    assert response.json()["organisation_id"] == organisation["id"]
    assert response.json()["author_membership_id"] is not None
    assert response.json()["published_at"] is None


def test_create_knowledge_article_for_inactive_organisation(client):
    organisation = create_organisation(
        client,
        status="INACTIVE",
    )

    response = create_article(client, organisation["id"])

    assert response.status_code == 400


def test_agent_can_create_knowledge_article(client):
    organisation = create_organisation(client)

    authenticate_as_role(
        client,
        organisation["id"],
        "AGENT",
    )

    response = create_article(client, organisation["id"])

    assert response.status_code == 201


def test_requester_cannot_create_knowledge_article(client):
    organisation = create_organisation(client)

    authenticate_as_role(
        client,
        organisation["id"],
        "REQUESTER",
    )

    response = create_article(client, organisation["id"])

    assert response.status_code == 403


def test_list_knowledge_articles(client):
    organisation = create_organisation(client)
    url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    first = create_article(client, organisation["id"])
    second = create_article(
        client,
        organisation["id"],
        "Password Reset Guide",
    )

    assert first.status_code == 201
    assert second.status_code == 201

    response = client.get(url)

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_list_knowledge_articles_by_status(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    article = create_article(client, organisation["id"])

    client.patch(
        f"{base_url}/{article.json()['id']}",
        json={"status": "PUBLISHED"},
    )

    response = client.get(
        base_url,
        params={"article_status": "PUBLISHED"},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["status"] == "PUBLISHED"


def test_requester_can_only_list_published_articles(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    create_article(
        client,
        organisation["id"],
        "Draft Article",
    )

    published = create_article(
        client,
        organisation["id"],
        "Published Article",
    )

    client.patch(
        f"{base_url}/{published.json()['id']}",
        json={"status": "PUBLISHED"},
    )

    authenticate_as_role(
        client,
        organisation["id"],
        "REQUESTER",
    )

    response = client.get(base_url)

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Published Article"


def test_requester_cannot_view_draft_article(client):
    organisation = create_organisation(client)

    article = create_article(client, organisation["id"])

    authenticate_as_role(
        client,
        organisation["id"],
        "REQUESTER",
    )

    response = client.get(
        f"/api/v1/organisations/{organisation['id']}"
        f"/knowledge-articles/{article.json()['id']}"
    )

    assert response.status_code == 404


def test_requester_can_view_published_article(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    article = create_article(client, organisation["id"])

    client.patch(
        f"{base_url}/{article.json()['id']}",
        json={"status": "PUBLISHED"},
    )

    authenticate_as_role(
        client,
        organisation["id"],
        "REQUESTER",
    )

    response = client.get(f"{base_url}/{article.json()['id']}")

    assert response.status_code == 200
    assert response.json()["status"] == "PUBLISHED"


def test_publish_knowledge_article_sets_published_at(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    article = create_article(client, organisation["id"])

    response = client.patch(
        f"{base_url}/{article.json()['id']}",
        json={"status": "PUBLISHED"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "PUBLISHED"
    assert response.json()["published_at"] is not None


def test_patch_knowledge_article(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    article = create_article(client, organisation["id"])

    response = client.patch(
        f"{base_url}/{article.json()['id']}",
        json={"title": "Updated Troubleshooting Guide"},
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated Troubleshooting Guide"


def test_patch_knowledge_article_with_empty_data(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    article = create_article(client, organisation["id"])

    response = client.patch(
        f"{base_url}/{article.json()['id']}",
        json={},
    )

    assert response.status_code == 400


def test_patch_knowledge_article_with_null_title(client):
    organisation = create_organisation(client)
    base_url = f"/api/v1/organisations/{organisation['id']}/knowledge-articles"

    article = create_article(client, organisation["id"])

    response = client.patch(
        f"{base_url}/{article.json()['id']}",
        json={"title": None},
    )

    assert response.status_code == 422


def test_requester_cannot_update_knowledge_article(client):
    organisation = create_organisation(client)
    article = create_article(client, organisation["id"])

    authenticate_as_role(
        client,
        organisation["id"],
        "REQUESTER",
    )

    response = client.patch(
        f"/api/v1/organisations/{organisation['id']}"
        f"/knowledge-articles/{article.json()['id']}",
        json={"title": "Unauthorized Update"},
    )

    assert response.status_code == 403


def test_knowledge_article_isolation_between_organisations(client):
    first_organisation = create_organisation(
        client,
        "First Organisation",
    )

    article = create_article(
        client,
        first_organisation["id"],
    )

    second_organisation = create_organisation(
        client,
        "Second Organisation",
    )

    response = client.get(
        f"/api/v1/organisations/{second_organisation['id']}"
        f"/knowledge-articles/{article.json()['id']}"
    )

    assert response.status_code == 404


def test_get_nonexistent_knowledge_article(client):
    organisation = create_organisation(client)

    response = client.get(
        f"/api/v1/organisations/{organisation['id']}/knowledge-articles/{uuid.uuid4()}"
    )

    assert response.status_code == 404


def test_invalid_knowledge_article_status_filter(client):
    organisation = create_organisation(client)

    response = client.get(
        f"/api/v1/organisations/{organisation['id']}/knowledge-articles",
        params={"article_status": "INVALID"},
    )

    assert response.status_code == 422
