from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.sla_dashboard import SLADashboardResponse

ReportBucket = Literal["day", "week", "month"]


class ReportSnapshot(BaseModel):
    """Current organisation-wide ticket counts."""

    total_tickets: int = 0
    open_tickets: int = 0
    resolved_tickets: int = 0


class ReportPeriodSummary(BaseModel):
    """Ticket activity within the selected reporting period."""

    incoming_tickets: int = 0
    resolved_tickets: int = 0


class TicketTrendPoint(BaseModel):
    """Incoming and resolved ticket counts for one time bucket."""

    bucket: date
    incoming: int = 0
    resolved: int = 0


class PriorityDistributionItem(BaseModel):
    """Current ticket distribution for one priority."""

    priority: Literal["P1", "P2", "P3", "P4"]
    count: int = 0
    percentage: float = 0.0


class ResolutionTrendPoint(BaseModel):
    """Average resolution duration for completed tickets in one bucket."""

    bucket: date
    average_resolution_minutes: float = 0.0


class ResolutionPerformance(BaseModel):
    """Resolution performance for the selected reporting period."""

    average_resolution_minutes: float = 0.0
    resolved_tickets: int = 0
    trend: list[ResolutionTrendPoint] = Field(default_factory=list)


class ReportsResponse(BaseModel):
    """Organisation-wide reports and insights."""

    organisation_id: str
    start_date: date
    end_date: date
    bucket: ReportBucket

    snapshot: ReportSnapshot
    period: ReportPeriodSummary

    ticket_trends: list[TicketTrendPoint] = Field(default_factory=list)
    priority_distribution: list[PriorityDistributionItem] = Field(default_factory=list)
    resolution_performance: ResolutionPerformance

    sla_performance: SLADashboardResponse
