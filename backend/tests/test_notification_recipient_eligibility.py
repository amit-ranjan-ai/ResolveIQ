import uuid

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.models.notification import Notification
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

    yield testing_session_local

    test_engine.dispose()


def create_context(db_session_factory):
    with db_session_factory() as db:
        organisation = Organisation(
            name="Eligibility Test Organisation",
            slug=f"eligibility-test-{uuid.uuid4().hex[:8]}",
            status="ACTIVE",
        )
        db.add(organisation)
        db.flush()

        user = User(
            full_name="Eligibility Test User",
            email=f"eligibility-{uuid.uuid4()}@example.com",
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
            "organisation_id": organisation.id,
            "user_id": user.id,
            "membership_id": membership.id,
        }


@pytest.mark.parametrize(
    ("target", "value"),
    [
        ("user_active", False),
        ("membership_active", False),
        ("organisation_status", "INACTIVE"),
        ("organisation_status", "SUSPENDED"),
    ],
)
def test_create_notification_rejects_inactive_recipient(
    db_session_factory,
    target,
    value,
):
    context = create_context(db_session_factory)

    with db_session_factory() as db:
        if target == "user_active":
            user = db.get(User, context["user_id"])
            user.is_active = value

        elif target == "membership_active":
            membership = db.get(
                OrganisationMembership,
                context["membership_id"],
            )
            membership.is_active = value

        elif target == "organisation_status":
            organisation = db.get(
                Organisation,
                context["organisation_id"],
            )
            organisation.status = value

        db.commit()

        notification = create_notification(
            db=db,
            organisation_id=context["organisation_id"],
            recipient_membership_id=context["membership_id"],
            notification_type="UNKNOWN_NOTIFICATION_TYPE",
            title="Eligibility test",
            message="This notification must not be created.",
        )

        assert notification is None

        db.commit()

        saved_notifications = db.scalars(
            select(Notification).where(
                Notification.organisation_id == context["organisation_id"],
                Notification.recipient_membership_id == context["membership_id"],
            )
        ).all()

        assert saved_notifications == []


def test_create_notification_rejects_membership_from_another_organisation(
    db_session_factory,
):
    context = create_context(db_session_factory)

    with db_session_factory() as db:
        other_organisation = Organisation(
            name="Another Organisation",
            slug=f"another-org-{uuid.uuid4().hex[:8]}",
            status="ACTIVE",
        )
        db.add(other_organisation)
        db.commit()

        notification = create_notification(
            db=db,
            organisation_id=other_organisation.id,
            recipient_membership_id=context["membership_id"],
            notification_type="TICKET_ASSIGNED",
            title="Cross-organisation test",
            message="This notification must not be created.",
        )

        assert notification is None
