import uuid
from datetime import UTC, date, datetime, time, timedelta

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
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.sla_policy import SLAPolicy
from app.models.ticket import Ticket
from app.models.ticket_sla import TicketSLA
from app.models.user import User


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


def create_report_context(
    db_session_factory,
    role="OWNER",
    organisation_status="ACTIVE",
):
    with db_session_factory() as db:
        organisation = Organisation(
            name="Reports Test Organisation",
            slug=f"reports-test-{uuid.uuid4().hex[:8]}",
            status=organisation_status,
        )
        db.add(organisation)
        db.flush()

        # Ticket creation requires an SLA policy for each priority.
        sla_policy_values = [
            ("P1", 15, 240),
            ("P2", 30, 480),
            ("P3", 240, 1440),
            ("P4", 480, 4320),
        ]

        for priority, first_response_minutes, resolution_minutes in sla_policy_values:
            db.add(
                SLAPolicy(
                    organisation_id=organisation.id,
                    priority=priority,
                    first_response_minutes=first_response_minutes,
                    resolution_minutes=resolution_minutes,
                )
            )

        caller = User(
            full_name="Reports Test User",
            email=f"reports-{uuid.uuid4()}@example.com",
            password_hash="test-password-hash",
        )
        db.add(caller)
        db.flush()

        membership = OrganisationMembership(
            organisation_id=organisation.id,
            user_id=caller.id,
            role=role,
            is_active=True,
        )
        db.add(membership)
        db.commit()

        return {
            "organisation_id": str(organisation.id),
            "user_id": str(caller.id),
            "membership_id": str(membership.id),
            "access_token": create_access_token(str(caller.id)),
        }


def create_report_ticket(client, context):
    headers = {
        "Authorization": f"Bearer {context['access_token']}",
    }

    response = client.post(
        f"/api/v1/organisations/{context['organisation_id']}/tickets",
        headers=headers,
        json={
            "requester_membership_id": context["membership_id"],
            "subject": "Reports test ticket",
            "description": "Ticket created for Reports API testing.",
            "impact": "HIGH",
            "urgency": "HIGH",
            "source": "WEB",
        },
    )

    assert response.status_code == 201, (
        "Reports test ticket creation failed. "
        f"Status: {response.status_code}. "
        f"Response: {response.text}"
    )

    return response


def set_ticket_report_data(
    db_session_factory,
    ticket_id,
    *,
    created_at=None,
    status="Open",
    priority="P1",
    resolved_at=None,
):
    with db_session_factory() as db:
        ticket = db.get(Ticket, uuid.UUID(ticket_id))
        assert ticket is not None

        ticket.created_at = created_at or datetime.now(UTC)
        ticket.status = status
        ticket.priority = priority

        ticket_sla = db.scalar(
            select(TicketSLA).where(
                TicketSLA.organisation_id == ticket.organisation_id,
                TicketSLA.ticket_id == ticket.id,
            )
        )
        assert ticket_sla is not None

        ticket_sla.resolved_at = resolved_at
        db.commit()


def get_reports(client, context, params=None):
    return client.get(
        f"/api/v1/organisations/{context['organisation_id']}/reports",
        headers={
            "Authorization": f"Bearer {context['access_token']}",
        },
        params=params,
    )


@pytest.mark.parametrize("role", ["OWNER", "ADMIN"])
def test_owner_and_admin_can_access_reports(
    client,
    db_session_factory,
    role,
):
    context = create_report_context(
        db_session_factory,
        role=role,
    )

    response = get_reports(client, context)

    assert response.status_code == 200
    assert response.json()["organisation_id"] == context["organisation_id"]


@pytest.mark.parametrize("role", ["AGENT", "REQUESTER"])
def test_agent_and_requester_cannot_access_reports(
    client,
    db_session_factory,
    role,
):
    context = create_report_context(
        db_session_factory,
        role=role,
    )

    response = get_reports(client, context)

    assert response.status_code == 403


def test_reports_requires_authentication(client, db_session_factory):
    context = create_report_context(db_session_factory)

    response = client.get(
        f"/api/v1/organisations/{context['organisation_id']}/reports",
    )

    assert response.status_code == 401


@pytest.mark.parametrize(
    "organisation_status",
    ["INACTIVE", "SUSPENDED"],
)
def test_reports_reject_inactive_or_suspended_organisation(
    client,
    db_session_factory,
    organisation_status,
):
    context = create_report_context(
        db_session_factory,
        organisation_status=organisation_status,
    )

    response = get_reports(client, context)

    assert response.status_code == 400
    assert response.json()["detail"] == "Organisation is not active."


def test_reports_reject_unknown_organisation_for_authorised_user(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)
    unknown_organisation_id = str(uuid.uuid4())

    response = client.get(
        f"/api/v1/organisations/{unknown_organisation_id}/reports",
        headers={
            "Authorization": f"Bearer {context['access_token']}",
        },
    )

    # Membership authorization is checked before organisation lookup.
    assert response.status_code == 403


def test_reports_are_isolated_between_organisations(
    client,
    db_session_factory,
):
    first_context = create_report_context(db_session_factory)
    second_context = create_report_context(db_session_factory)

    create_report_ticket(client, first_context)
    create_report_ticket(client, second_context)

    first_response = get_reports(client, first_context)
    second_response = get_reports(client, second_context)

    assert first_response.status_code == 200
    assert second_response.status_code == 200

    assert first_response.json()["snapshot"]["total_tickets"] == 1
    assert second_response.json()["snapshot"]["total_tickets"] == 1

    assert (
        first_response.json()["organisation_id"]
        != second_response.json()["organisation_id"]
    )


def test_reports_default_to_last_30_days(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    response = get_reports(client, context)

    assert response.status_code == 200

    data = response.json()
    start_date = date.fromisoformat(data["start_date"])
    end_date = date.fromisoformat(data["end_date"])

    assert (end_date - start_date).days == 29
    assert data["bucket"] == "day"


@pytest.mark.parametrize(
    ("days", "expected_difference", "expected_bucket"),
    [
        (7, 6, "day"),
        (30, 29, "day"),
        (90, 89, "week"),
    ],
)
def test_reports_support_standard_date_ranges(
    client,
    db_session_factory,
    days,
    expected_difference,
    expected_bucket,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={"days": days},
    )

    assert response.status_code == 200

    data = response.json()
    start_date = date.fromisoformat(data["start_date"])
    end_date = date.fromisoformat(data["end_date"])

    assert (end_date - start_date).days == expected_difference
    assert data["bucket"] == expected_bucket


@pytest.mark.parametrize("days", [1, 14, 60, 365, 0, -1])
def test_reports_reject_unsupported_day_ranges(
    client,
    db_session_factory,
    days,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={"days": days},
    )

    assert response.status_code == 422


def test_reports_accept_custom_date_range(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    start_date = date(2026, 1, 1)
    end_date = date(2026, 1, 15)

    response = get_reports(
        client,
        context,
        params={
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["start_date"] == start_date.isoformat()
    assert data["end_date"] == end_date.isoformat()
    assert data["bucket"] == "day"


def test_reports_reject_incomplete_custom_date_range(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={"start_date": "2026-01-01"},
    )

    assert response.status_code == 422


def test_reports_reject_conflicting_standard_and_custom_ranges(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={
            "days": 30,
            "start_date": "2026-01-01",
            "end_date": "2026-01-15",
        },
    )

    assert response.status_code == 422


def test_reports_reject_reversed_custom_date_range(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={
            "start_date": "2026-01-20",
            "end_date": "2026-01-01",
        },
    )

    assert response.status_code == 422


def test_reports_reject_custom_range_longer_than_366_days(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={
            "start_date": "2025-01-01",
            "end_date": "2026-01-02",
        },
    )

    assert response.status_code == 422


def test_reports_return_empty_aggregates_for_empty_organisation(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    response = get_reports(
        client,
        context,
        params={"days": 7},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["snapshot"] == {
        "total_tickets": 0,
        "open_tickets": 0,
        "resolved_tickets": 0,
    }
    assert data["period"] == {
        "incoming_tickets": 0,
        "resolved_tickets": 0,
    }
    assert len(data["priority_distribution"]) == 4
    assert all(item["count"] == 0 for item in data["priority_distribution"])
    assert all(item["percentage"] == 0 for item in data["priority_distribution"])
    assert data["resolution_performance"]["average_resolution_minutes"] == 0
    assert data["resolution_performance"]["resolved_tickets"] == 0


def test_reports_distinguish_current_snapshot_from_period_counts(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    ticket_response = create_report_ticket(client, context)
    ticket_id = ticket_response.json()["id"]

    today = datetime.now(UTC).date()
    outside_period = datetime.combine(
        today - timedelta(days=60),
        time(hour=12),
        tzinfo=UTC,
    )

    set_ticket_report_data(
        db_session_factory,
        ticket_id,
        created_at=outside_period,
        status="Open",
        priority="P2",
    )

    response = get_reports(
        client,
        context,
        params={"days": 7},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["snapshot"]["total_tickets"] == 1
    assert data["snapshot"]["open_tickets"] == 1
    assert data["snapshot"]["resolved_tickets"] == 0

    assert data["period"]["incoming_tickets"] == 0
    assert data["period"]["resolved_tickets"] == 0


def test_reports_count_incoming_tickets_in_selected_period(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    ticket_response = create_report_ticket(client, context)
    ticket_id = ticket_response.json()["id"]

    today = datetime.now(UTC).date()
    created_at = datetime.combine(
        today - timedelta(days=2),
        time(hour=12),
        tzinfo=UTC,
    )

    set_ticket_report_data(
        db_session_factory,
        ticket_id,
        created_at=created_at,
        status="Open",
    )

    response = get_reports(
        client,
        context,
        params={"days": 7},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["period"]["incoming_tickets"] == 1
    assert sum(point["incoming"] for point in data["ticket_trends"]) == 1


@pytest.mark.parametrize("final_status", ["Resolved", "Closed"])
def test_reports_count_resolved_and_closed_tickets(
    client,
    db_session_factory,
    final_status,
):
    context = create_report_context(db_session_factory)

    ticket_response = create_report_ticket(client, context)
    ticket_id = ticket_response.json()["id"]

    today = datetime.now(UTC).date()
    created_at = datetime.combine(
        today - timedelta(days=2),
        time(hour=10),
        tzinfo=UTC,
    )
    resolved_at = datetime.combine(
        today - timedelta(days=1),
        time(hour=10),
        tzinfo=UTC,
    )

    set_ticket_report_data(
        db_session_factory,
        ticket_id,
        created_at=created_at,
        status=final_status,
        resolved_at=resolved_at,
    )

    response = get_reports(
        client,
        context,
        params={"days": 7},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["snapshot"]["resolved_tickets"] == 1
    assert data["period"]["resolved_tickets"] == 1
    assert data["resolution_performance"]["resolved_tickets"] == 1
    assert sum(point["resolved"] for point in data["ticket_trends"]) == 1


def test_reports_do_not_count_reopened_tickets_as_resolved(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    ticket_response = create_report_ticket(client, context)
    ticket_id = ticket_response.json()["id"]

    today = datetime.now(UTC).date()
    created_at = datetime.combine(
        today - timedelta(days=2),
        time(hour=10),
        tzinfo=UTC,
    )

    set_ticket_report_data(
        db_session_factory,
        ticket_id,
        created_at=created_at,
        status="Reopened",
        resolved_at=None,
    )

    response = get_reports(
        client,
        context,
        params={"days": 7},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["snapshot"]["open_tickets"] == 1
    assert data["snapshot"]["resolved_tickets"] == 0
    assert data["period"]["resolved_tickets"] == 0


def test_reports_calculate_priority_distribution(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    ticket_ids = []

    for _ in range(4):
        ticket_response = create_report_ticket(client, context)
        ticket_ids.append(ticket_response.json()["id"])

    priorities = ["P1", "P1", "P2", "P4"]

    for ticket_id, priority in zip(ticket_ids, priorities, strict=True):
        set_ticket_report_data(
            db_session_factory,
            ticket_id,
            priority=priority,
        )

    response = get_reports(client, context)

    assert response.status_code == 200

    distribution = {
        item["priority"]: item for item in response.json()["priority_distribution"]
    }

    assert distribution["P1"]["count"] == 2
    assert distribution["P1"]["percentage"] == 50.0

    assert distribution["P2"]["count"] == 1
    assert distribution["P2"]["percentage"] == 25.0

    assert distribution["P3"]["count"] == 0
    assert distribution["P3"]["percentage"] == 0.0

    assert distribution["P4"]["count"] == 1
    assert distribution["P4"]["percentage"] == 25.0


def test_reports_calculate_average_resolution_time(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    today = datetime.now(UTC).date()
    created_at = datetime.combine(
        today - timedelta(days=3),
        time(hour=10),
        tzinfo=UTC,
    )

    resolution_durations = [60, 120]

    for duration in resolution_durations:
        ticket_response = create_report_ticket(client, context)
        ticket_id = ticket_response.json()["id"]

        set_ticket_report_data(
            db_session_factory,
            ticket_id,
            created_at=created_at,
            status="Resolved",
            resolved_at=created_at + timedelta(minutes=duration),
        )

    response = get_reports(
        client,
        context,
        params={"days": 7},
    )

    assert response.status_code == 200

    performance = response.json()["resolution_performance"]

    assert performance["resolved_tickets"] == 2
    assert performance["average_resolution_minutes"] == 90.0


def test_reports_include_sla_performance(
    client,
    db_session_factory,
):
    context = create_report_context(db_session_factory)

    create_report_ticket(client, context)

    response = get_reports(client, context)

    assert response.status_code == 200

    sla_performance = response.json()["sla_performance"]

    assert sla_performance["organisation_id"] == context["organisation_id"]
    assert sla_performance["total_tickets"] == 1
    assert "response_compliance_percent" in sla_performance
    assert "resolution_compliance_percent" in sla_performance
    assert "response" in sla_performance
    assert "resolution" in sla_performance
