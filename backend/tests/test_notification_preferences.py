import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import app.models
from app.core.jwt import create_access_token
from app.db.base import Base
from app.db.dependencies import get_db
from app.main import app
from app.models.notification import Notification
from app.models.notification_preference import NotificationPreference
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User
from app.services.notification import create_notification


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

    app.dependency_overrides.clear()
    test_engine.dispose()


@pytest.fixture
def client(db_session_factory):
    with TestClient(app) as test_client:
        yield test_client


def create_context(db_session_factory):
    with db_session_factory() as db:
        organisation = Organisation(
            name="Preference Test Organisation",
            slug=f"preference-test-{uuid.uuid4().hex[:8]}",
            status="ACTIVE",
        )
        db.add(organisation)
        db.flush()

        user = User(
            full_name="Preference Test User",
            email=f"preference-{uuid.uuid4()}@example.com",
            password_hash="test-password-hash",
        )
        db.add(user)
        db.flush()

        membership = OrganisationMembership(
            organisation_id=organisation.id,
            user_id=user.id,
            role="OWNER",
            is_active=True,
        )
        db.add(membership)
        db.commit()

        return {
            "organisation_id": str(organisation.id),
            "user_id": str(user.id),
            "membership_id": str(membership.id),
            "access_token": create_access_token(str(user.id)),
        }


def authenticate(client, context):
    client.headers.update({"Authorization": f"Bearer {context['access_token']}"})


def preferences_url(context):
    return (
        f"/api/v1/organisations/{context['organisation_id']}/notification-preferences"
    )


def test_get_notification_preferences_creates_default_preferences(
    client,
    db_session_factory,
):
    context = create_context(db_session_factory)
    authenticate(client, context)

    response = client.get(preferences_url(context))

    assert response.status_code == 200

    data = response.json()

    assert data["organisation_id"] == context["organisation_id"]
    assert data["membership_id"] == context["membership_id"]
    assert data["ticket_assignments"] is True
    assert data["ticket_status_changes"] is True
    assert data["ticket_comments"] is True
    assert data["sla_alerts"] is True

    with db_session_factory() as db:
        preferences = db.scalar(
            select(NotificationPreference).where(
                NotificationPreference.membership_id
                == uuid.UUID(context["membership_id"])
            )
        )

        assert preferences is not None


def test_get_notification_preferences_reuses_existing_record(
    client,
    db_session_factory,
):
    context = create_context(db_session_factory)
    authenticate(client, context)

    first_response = client.get(preferences_url(context))

    assert first_response.status_code == 200

    preference_id = first_response.json()["id"]

    with db_session_factory() as db:
        preferences = db.scalar(
            select(NotificationPreference).where(
                NotificationPreference.membership_id
                == uuid.UUID(context["membership_id"])
            )
        )
        preferences.ticket_comments = False
        db.commit()

    second_response = client.get(preferences_url(context))

    assert second_response.status_code == 200
    assert second_response.json()["id"] == preference_id
    assert second_response.json()["ticket_comments"] is False


def test_update_notification_preferences(
    client,
    db_session_factory,
):
    context = create_context(db_session_factory)
    authenticate(client, context)

    response = client.patch(
        preferences_url(context),
        json={
            "ticket_assignments": False,
            "ticket_comments": False,
            "sla_alerts": False,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["ticket_assignments"] is False
    assert data["ticket_status_changes"] is True
    assert data["ticket_comments"] is False
    assert data["sla_alerts"] is False

    with db_session_factory() as db:
        preferences = db.scalar(
            select(NotificationPreference).where(
                NotificationPreference.membership_id
                == uuid.UUID(context["membership_id"])
            )
        )

        assert preferences.ticket_assignments is False
        assert preferences.ticket_status_changes is True
        assert preferences.ticket_comments is False
        assert preferences.sla_alerts is False


def test_update_notification_preferences_rejects_unknown_fields(
    client,
    db_session_factory,
):
    context = create_context(db_session_factory)
    authenticate(client, context)

    response = client.patch(
        preferences_url(context),
        json={"unknown_preference": False},
    )

    assert response.status_code == 422


def test_notification_preferences_require_authentication(
    client,
    db_session_factory,
):
    context = create_context(db_session_factory)

    response = client.get(preferences_url(context))

    assert response.status_code == 401


def test_notification_preferences_are_isolated_between_organisations(
    client,
    db_session_factory,
):
    context = create_context(db_session_factory)
    authenticate(client, context)

    first_response = client.patch(
        preferences_url(context),
        json={"ticket_assignments": False},
    )

    assert first_response.status_code == 200

    with db_session_factory() as db:
        second_organisation = Organisation(
            name="Second Preference Organisation",
            slug=f"second-preference-{uuid.uuid4().hex[:8]}",
            status="ACTIVE",
        )
        db.add(second_organisation)
        db.flush()

        second_membership = OrganisationMembership(
            organisation_id=second_organisation.id,
            user_id=uuid.UUID(context["user_id"]),
            role="OWNER",
            is_active=True,
        )
        db.add(second_membership)
        db.commit()

        second_organisation_id = str(second_organisation.id)

    response = client.get(
        f"/api/v1/organisations/{second_organisation_id}/notification-preferences"
    )

    assert response.status_code == 200
    assert response.json()["ticket_assignments"] is True

    with db_session_factory() as db:
        first_preferences = db.scalar(
            select(NotificationPreference).where(
                NotificationPreference.membership_id
                == uuid.UUID(context["membership_id"])
            )
        )

        assert first_preferences.ticket_assignments is False


@pytest.mark.parametrize(
    ("notification_type", "preference_field"),
    [
        ("TICKET_ASSIGNED", "ticket_assignments"),
        ("TICKET_STATUS_CHANGED", "ticket_status_changes"),
        ("TICKET_COMMENT_ADDED", "ticket_comments"),
        ("SLA_AT_RISK", "sla_alerts"),
        ("SLA_BREACHED", "sla_alerts"),
    ],
)
def test_disabled_preference_suppresses_notification(
    db_session_factory,
    notification_type,
    preference_field,
):
    context = create_context(db_session_factory)

    with db_session_factory() as db:
        preferences = NotificationPreference(
            organisation_id=uuid.UUID(context["organisation_id"]),
            membership_id=uuid.UUID(context["membership_id"]),
        )
        setattr(preferences, preference_field, False)
        db.add(preferences)
        db.commit()

        notification = create_notification(
            db=db,
            organisation_id=uuid.UUID(context["organisation_id"]),
            recipient_membership_id=uuid.UUID(context["membership_id"]),
            notification_type=notification_type,
            title="Preference test",
            message="This notification should be suppressed.",
        )

        assert notification is None

        db.commit()

        saved_notifications = db.scalars(
            select(Notification).where(
                Notification.organisation_id == uuid.UUID(context["organisation_id"]),
                Notification.recipient_membership_id
                == uuid.UUID(context["membership_id"]),
            )
        ).all()

        assert saved_notifications == []


@pytest.mark.parametrize(
    "notification_type",
    [
        "TICKET_ASSIGNED",
        "TICKET_STATUS_CHANGED",
        "TICKET_COMMENT_ADDED",
        "SLA_AT_RISK",
        "SLA_BREACHED",
        "UNKNOWN_NOTIFICATION_TYPE",
    ],
)
def test_default_preferences_allow_notification_creation(
    db_session_factory,
    notification_type,
):
    context = create_context(db_session_factory)

    with db_session_factory() as db:
        notification = create_notification(
            db=db,
            organisation_id=uuid.UUID(context["organisation_id"]),
            recipient_membership_id=uuid.UUID(context["membership_id"]),
            notification_type=notification_type,
            title="Default preference test",
            message="This notification should be created.",
        )

        assert notification is not None

        db.commit()
        db.refresh(notification)

        assert notification.id is not None
        assert notification.notification_type == notification_type


def test_disabling_sla_alerts_suppresses_both_sla_notification_types(
    db_session_factory,
):
    context = create_context(db_session_factory)

    with db_session_factory() as db:
        preferences = NotificationPreference(
            organisation_id=uuid.UUID(context["organisation_id"]),
            membership_id=uuid.UUID(context["membership_id"]),
            sla_alerts=False,
        )
        db.add(preferences)
        db.commit()

        for notification_type in ("SLA_AT_RISK", "SLA_BREACHED"):
            notification = create_notification(
                db=db,
                organisation_id=uuid.UUID(context["organisation_id"]),
                recipient_membership_id=uuid.UUID(context["membership_id"]),
                notification_type=notification_type,
                title="SLA test",
                message="SLA notification test.",
            )

            assert notification is None

        db.commit()

        saved_notifications = db.scalars(
            select(Notification).where(
                Notification.organisation_id == uuid.UUID(context["organisation_id"])
            )
        ).all()

        assert saved_notifications == []
