import uuid

from app.core.jwt import create_access_token
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User

pytest_plugins = ("tests.test_teams",)

from tests.test_teams import authenticate_as_owner, create_organisation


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


def create_published_article(client, organisation_id):
    response = client.post(
        f"/api/v1/organisations/{organisation_id}/knowledge-articles",
        json={
            "title": "VPN Connection Troubleshooting",
            "summary": "Steps to resolve VPN connection problems.",
            "content": (
                "Check your internet connection. "
                "Restart the VPN client. "
                "If the problem continues, contact IT support."
            ),
        },
    )

    assert response.status_code == 201

    article_id = response.json()["id"]

    publish_response = client.patch(
        f"/api/v1/organisations/{organisation_id}/knowledge-articles/{article_id}",
        json={"status": "PUBLISHED"},
    )

    assert publish_response.status_code == 200

    return article_id


def assistant_url(organisation_id):
    return f"/api/v1/organisations/{organisation_id}/assistant/chat"


def test_assistant_requires_authentication(client):
    response = client.post(
        assistant_url(uuid.uuid4()),
        json={"message": "How do I fix my VPN connection?"},
    )

    assert response.status_code == 401


def test_assistant_rejects_invalid_message(client):
    organisation = create_organisation(client)

    response = client.post(
        assistant_url(organisation["id"]),
        json={"message": "a"},
    )

    assert response.status_code == 422


def test_assistant_returns_published_knowledge_article(client):
    organisation = create_organisation(client)
    authenticate_as_owner(client, organisation["id"])

    article_id = create_published_article(
        client,
        organisation["id"],
    )

    response = client.post(
        assistant_url(organisation["id"]),
        json={"message": "How do I fix my VPN connection?"},
    )

    assert response.status_code == 200

    result = response.json()

    assert result["response_type"] == "KNOWLEDGE_BASE"
    assert result["requires_human_review"] is True
    assert "VPN Connection Troubleshooting" in result["answer"]
    assert len(result["sources"]) == 1
    assert result["sources"][0]["article_id"] == article_id


def test_assistant_does_not_return_draft_articles(client):
    organisation = create_organisation(client)
    authenticate_as_owner(client, organisation["id"])

    draft = client.post(
        f"/api/v1/organisations/{organisation['id']}/knowledge-articles",
        json={
            "title": "VPN Troubleshooting Draft",
            "summary": "Draft VPN troubleshooting information.",
            "content": "Restart the VPN client.",
        },
    )

    assert draft.status_code == 201

    response = client.post(
        assistant_url(organisation["id"]),
        json={"message": "How do I fix my VPN connection?"},
    )

    assert response.status_code == 200
    assert response.json()["response_type"] == "BUILT_IN_GUIDANCE"
    assert response.json()["sources"] == []
    assert "VPN Troubleshooting Draft" not in response.json()["answer"]


def test_assistant_returns_builtin_guidance_without_matching_article(client):
    organisation = create_organisation(client)
    authenticate_as_owner(client, organisation["id"])

    response = client.post(
        assistant_url(organisation["id"]),
        json={"message": "How do I troubleshoot an unknown application?"},
    )

    assert response.status_code == 200

    result = response.json()

    assert result["response_type"] == "BUILT_IN_GUIDANCE"
    assert result["sources"] == []
    assert "troubleshooting steps" in result["answer"].lower()
    assert result["requires_human_review"] is True


def test_requester_can_use_assistant(client):
    organisation = create_organisation(client)

    create_published_article(client, organisation["id"])

    authenticate_as_role(
        client,
        organisation["id"],
        "REQUESTER",
    )

    response = client.post(
        assistant_url(organisation["id"]),
        json={"message": "How do I fix my VPN connection?"},
    )

    assert response.status_code == 200
    assert response.json()["response_type"] == "KNOWLEDGE_BASE"


def test_assistant_does_not_access_another_organisation_articles(client):
    first_organisation = create_organisation(
        client,
        "First Organisation",
    )

    authenticate_as_owner(client, first_organisation["id"])

    create_published_article(
        client,
        first_organisation["id"],
    )

    second_organisation = create_organisation(
        client,
        "Second Organisation",
    )

    # Restore authentication as the first organisation's owner.
    authenticate_as_owner(client, first_organisation["id"])

    response = client.post(
        assistant_url(second_organisation["id"]),
        json={"message": "How do I fix my VPN connection?"},
    )

    assert response.status_code == 403


def test_assistant_rejects_inactive_organisation(client):
    organisation = create_organisation(
        client,
        "Inactive Organisation",
        status="INACTIVE",
    )

    authenticate_as_owner(client, organisation["id"])

    response = client.post(
        assistant_url(organisation["id"]),
        json={"message": "How do I fix my VPN connection?"},
    )

    assert response.status_code == 400
