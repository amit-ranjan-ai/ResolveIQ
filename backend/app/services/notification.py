from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.notification_preference import NotificationPreference
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User

NOTIFICATION_PREFERENCE_FIELDS = {
    "TICKET_ASSIGNED": "ticket_assignments",
    "TICKET_STATUS_CHANGED": "ticket_status_changes",
    "TICKET_COMMENT_ADDED": "ticket_comments",
    "SLA_AT_RISK": "sla_alerts",
    "SLA_BREACHED": "sla_alerts",
}


def create_notification(
    db: Session,
    organisation_id: UUID,
    recipient_membership_id: UUID,
    notification_type: str,
    title: str,
    message: str,
    ticket_id: UUID | None = None,
) -> Notification | None:
    """Create a notification only for an active, eligible recipient."""

    recipient_is_active = db.scalar(
        select(OrganisationMembership.id)
        .join(User, User.id == OrganisationMembership.user_id)
        .join(
            Organisation,
            Organisation.id == OrganisationMembership.organisation_id,
        )
        .where(
            OrganisationMembership.id == recipient_membership_id,
            OrganisationMembership.organisation_id == organisation_id,
            OrganisationMembership.is_active.is_(True),
            User.is_active.is_(True),
            Organisation.status == "ACTIVE",
        )
    )

    if recipient_is_active is None:
        return None

    preference_field = NOTIFICATION_PREFERENCE_FIELDS.get(notification_type)

    if preference_field is not None:
        preferences = db.scalar(
            select(NotificationPreference).where(
                NotificationPreference.organisation_id == organisation_id,
                NotificationPreference.membership_id == recipient_membership_id,
            )
        )

        if preferences is not None and not getattr(preferences, preference_field):
            return None

    notification = Notification(
        organisation_id=organisation_id,
        recipient_membership_id=recipient_membership_id,
        ticket_id=ticket_id,
        notification_type=notification_type,
        title=title,
        message=message,
    )

    db.add(notification)

    return notification


def get_or_create_notification_preferences(
    db: Session,
    organisation_id: UUID,
    membership_id: UUID,
) -> NotificationPreference:
    """Get a member's preferences or create them with default settings."""

    preferences = db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.organisation_id == organisation_id,
            NotificationPreference.membership_id == membership_id,
        )
    )

    if preferences is not None:
        return preferences

    preferences = NotificationPreference(
        organisation_id=organisation_id,
        membership_id=membership_id,
    )

    db.add(preferences)
    db.flush()

    return preferences


def get_member_notifications(
    db: Session,
    organisation_id: UUID,
    recipient_membership_id: UUID,
    unread_only: bool = False,
    limit: int = 50,
) -> list[Notification]:
    """Get notifications belonging to one organisation member."""

    query = select(Notification).where(
        Notification.organisation_id == organisation_id,
        Notification.recipient_membership_id == recipient_membership_id,
    )

    if unread_only:
        query = query.where(Notification.is_read.is_(False))

    query = query.order_by(Notification.created_at.desc())
    query = query.limit(limit)

    return list(db.scalars(query).all())


def count_unread_notifications(
    db: Session,
    organisation_id: UUID,
    recipient_membership_id: UUID,
) -> int:
    """Count unread notifications for one organisation member."""

    query = select(func.count(Notification.id)).where(
        Notification.organisation_id == organisation_id,
        Notification.recipient_membership_id == recipient_membership_id,
        Notification.is_read.is_(False),
    )

    return db.scalar(query) or 0


def mark_notification_as_read(
    db: Session,
    organisation_id: UUID,
    recipient_membership_id: UUID,
    notification_id: UUID,
) -> Notification | None:
    """Mark one of the member's notifications as read."""

    notification = db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.organisation_id == organisation_id,
            Notification.recipient_membership_id == recipient_membership_id,
        )
    )

    if notification is None:
        return None

    if not notification.is_read:
        notification.is_read = True
        notification.read_at = datetime.now(UTC)

    return notification


def mark_all_notifications_as_read(
    db: Session,
    organisation_id: UUID,
    recipient_membership_id: UUID,
) -> int:
    """Mark all unread notifications for one member as read."""

    notifications = db.scalars(
        select(Notification).where(
            Notification.organisation_id == organisation_id,
            Notification.recipient_membership_id == recipient_membership_id,
            Notification.is_read.is_(False),
        )
    ).all()

    now = datetime.now(UTC)

    for notification in notifications:
        notification.is_read = True
        notification.read_at = now

    return len(notifications)
