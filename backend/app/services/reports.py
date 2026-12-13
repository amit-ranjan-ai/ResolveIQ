from datetime import UTC, date, datetime, time, timedelta
from typing import Literal
from uuid import UUID

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models.ticket import Ticket
from app.models.ticket_sla import TicketSLA
from app.schemas.reports import (
    PriorityDistributionItem,
    ReportPeriodSummary,
    ReportSnapshot,
    ReportsResponse,
    ResolutionPerformance,
    ResolutionTrendPoint,
    TicketTrendPoint,
)
from app.services.sla_dashboard import build_sla_dashboard

FINAL_STATUSES = ("Resolved", "Closed")
PRIORITIES = ("P1", "P2", "P3", "P4")


def _get_bucket_type(
    start_date: date, end_date: date
) -> Literal["day", "week", "month"]:
    days = (end_date - start_date).days + 1

    if days <= 31:
        return "day"

    if days <= 120:
        return "week"

    return "month"


def _bucket_start(value: date, bucket: str) -> date:
    if bucket == "day":
        return value

    if bucket == "week":
        return value - timedelta(days=value.weekday())

    return value.replace(day=1)


def _generate_buckets(
    start_date: date,
    end_date: date,
    bucket: str,
) -> list[date]:
    current = _bucket_start(start_date, bucket)
    final = _bucket_start(end_date, bucket)
    buckets: list[date] = []

    while current <= final:
        buckets.append(current)

        if bucket == "day":
            current += timedelta(days=1)
        elif bucket == "week":
            current += timedelta(days=7)
        else:
            if current.month == 12:
                current = date(current.year + 1, 1, 1)
            else:
                current = date(current.year, current.month + 1, 1)

    return buckets


def _date_expression(column, dialect: str):
    if dialect == "postgresql":
        return func.date(func.timezone("UTC", column))

    return func.date(column)


def _resolution_seconds_expression(dialect: str):
    if dialect == "sqlite":
        return (
            func.julianday(TicketSLA.resolved_at) - func.julianday(Ticket.created_at)
        ) * 86400.0

    return func.extract(
        "epoch",
        TicketSLA.resolved_at - Ticket.created_at,
    )


def build_reports(
    organisation_id: UUID,
    db: Session,
    start_date: date,
    end_date: date,
) -> ReportsResponse:
    """Build organisation-scoped reports using database aggregations."""

    start_datetime = datetime.combine(
        start_date,
        time.min,
        tzinfo=UTC,
    )
    end_datetime = datetime.combine(
        end_date + timedelta(days=1),
        time.min,
        tzinfo=UTC,
    )

    dialect = db.get_bind().dialect.name
    bucket = _get_bucket_type(start_date, end_date)

    incoming_date = _date_expression(Ticket.created_at, dialect)
    resolved_date = _date_expression(TicketSLA.resolved_at, dialect)
    resolution_seconds = _resolution_seconds_expression(dialect)

    # Current organisation-wide ticket snapshot.
    snapshot_result = db.execute(
        select(
            func.count(Ticket.id),
            func.coalesce(
                func.sum(
                    case(
                        (Ticket.status.not_in(FINAL_STATUSES), 1),
                        else_=0,
                    )
                ),
                0,
            ),
            func.coalesce(
                func.sum(
                    case(
                        (Ticket.status.in_(FINAL_STATUSES), 1),
                        else_=0,
                    )
                ),
                0,
            ),
        ).where(Ticket.organisation_id == organisation_id)
    ).one()

    snapshot = ReportSnapshot(
        total_tickets=snapshot_result[0] or 0,
        open_tickets=snapshot_result[1] or 0,
        resolved_tickets=snapshot_result[2] or 0,
    )

    # Incoming tickets grouped by their creation date.
    incoming_rows = db.execute(
        select(
            incoming_date.label("bucket"),
            func.count(Ticket.id),
        )
        .where(
            Ticket.organisation_id == organisation_id,
            Ticket.created_at >= start_datetime,
            Ticket.created_at < end_datetime,
        )
        .group_by(incoming_date)
        .order_by(incoming_date)
    ).all()

    # Completed tickets grouped by their SLA resolution timestamp.
    # This includes both Resolved and Closed tickets.
    resolved_query = (
        select(
            resolved_date.label("bucket"),
            func.count(Ticket.id),
        )
        .select_from(Ticket)
        .join(
            TicketSLA,
            (TicketSLA.ticket_id == Ticket.id)
            & (TicketSLA.organisation_id == Ticket.organisation_id),
        )
        .where(
            Ticket.organisation_id == organisation_id,
            TicketSLA.organisation_id == organisation_id,
            Ticket.status.in_(FINAL_STATUSES),
            TicketSLA.resolved_at.is_not(None),
            TicketSLA.resolved_at >= start_datetime,
            TicketSLA.resolved_at < end_datetime,
        )
        .group_by(resolved_date)
        .order_by(resolved_date)
    )

    resolved_rows = db.execute(resolved_query).all()

    def as_date(value) -> date:
        if isinstance(value, datetime):
            return value.date()

        if isinstance(value, date):
            return value

        return date.fromisoformat(str(value))

    incoming_by_bucket: dict[date, int] = {}
    resolved_by_bucket: dict[date, int] = {}

    for row in incoming_rows:
        day = as_date(row[0])
        key = _bucket_start(day, bucket)
        incoming_by_bucket[key] = incoming_by_bucket.get(key, 0) + row[1]

    for row in resolved_rows:
        day = as_date(row[0])
        key = _bucket_start(day, bucket)
        resolved_by_bucket[key] = resolved_by_bucket.get(key, 0) + row[1]

    trend_buckets = _generate_buckets(start_date, end_date, bucket)

    ticket_trends = [
        TicketTrendPoint(
            bucket=period,
            incoming=incoming_by_bucket.get(period, 0),
            resolved=resolved_by_bucket.get(period, 0),
        )
        for period in trend_buckets
    ]

    period_summary = ReportPeriodSummary(
        incoming_tickets=sum(incoming_by_bucket.values()),
        resolved_tickets=sum(resolved_by_bucket.values()),
    )

    # Current priority distribution.
    priority_rows = db.execute(
        select(
            Ticket.priority,
            func.count(Ticket.id),
        )
        .where(Ticket.organisation_id == organisation_id)
        .group_by(Ticket.priority)
    ).all()

    priority_counts = {priority: count for priority, count in priority_rows}

    priority_distribution = [
        PriorityDistributionItem(
            priority=priority,
            count=priority_counts.get(priority, 0),
            percentage=(
                round(
                    priority_counts.get(priority, 0) / snapshot.total_tickets * 100,
                    2,
                )
                if snapshot.total_tickets
                else 0.0
            ),
        )
        for priority in PRIORITIES
    ]

    # Average resolution duration and daily/weekly/monthly resolution trend.
    resolution_base = (
        select(
            resolved_date.label("bucket"),
            func.avg(resolution_seconds).label("average_seconds"),
            func.count(Ticket.id).label("resolved_count"),
        )
        .select_from(Ticket)
        .join(
            TicketSLA,
            (TicketSLA.ticket_id == Ticket.id)
            & (TicketSLA.organisation_id == Ticket.organisation_id),
        )
        .where(
            Ticket.organisation_id == organisation_id,
            TicketSLA.organisation_id == organisation_id,
            Ticket.status.in_(FINAL_STATUSES),
            TicketSLA.resolved_at.is_not(None),
            TicketSLA.resolved_at >= start_datetime,
            TicketSLA.resolved_at < end_datetime,
        )
    )

    resolution_rows = db.execute(
        resolution_base.group_by(resolved_date).order_by(resolved_date)
    ).all()

    total_resolution_seconds = 0.0
    total_resolved_for_average = 0
    resolution_seconds_by_bucket: dict[date, float] = {}
    resolution_count_by_bucket: dict[date, int] = {}

    for row in resolution_rows:
        day = as_date(row.bucket)
        key = _bucket_start(day, bucket)
        count = row.resolved_count or 0
        average_seconds = float(row.average_seconds or 0)

        total_resolution_seconds += average_seconds * count
        total_resolved_for_average += count

        resolution_seconds_by_bucket[key] = (
            resolution_seconds_by_bucket.get(key, 0.0) + average_seconds * count
        )
        resolution_count_by_bucket[key] = resolution_count_by_bucket.get(key, 0) + count

    average_resolution_minutes = (
        total_resolution_seconds / total_resolved_for_average / 60
        if total_resolved_for_average
        else 0.0
    )

    resolution_trend = [
        ResolutionTrendPoint(
            bucket=period,
            average_resolution_minutes=(
                round(
                    resolution_seconds_by_bucket[period]
                    / resolution_count_by_bucket[period]
                    / 60,
                    2,
                )
                if resolution_count_by_bucket.get(period, 0)
                else 0.0
            ),
        )
        for period in trend_buckets
    ]

    resolution_performance = ResolutionPerformance(
        average_resolution_minutes=round(
            average_resolution_minutes,
            2,
        ),
        resolved_tickets=total_resolved_for_average,
        trend=resolution_trend,
    )

    # Reuse existing SLA dashboard logic without modifying it.
    sla_performance = build_sla_dashboard(
        organisation_id=organisation_id,
        db=db,
    )

    return ReportsResponse(
        organisation_id=str(organisation_id),
        start_date=start_date,
        end_date=end_date,
        bucket=bucket,
        snapshot=snapshot,
        period=period_summary,
        ticket_trends=ticket_trends,
        priority_distribution=priority_distribution,
        resolution_performance=resolution_performance,
        sla_performance=sla_performance,
    )
