import { api } from "./api";

export type ReportBucket = "day" | "week" | "month";
export type TicketPriority = "P1" | "P2" | "P3" | "P4";

export interface ReportSnapshot {
  total_tickets: number;
  open_tickets: number;
  resolved_tickets: number;
}

export interface ReportPeriodSummary {
  incoming_tickets: number;
  resolved_tickets: number;
}

export interface TicketTrendPoint {
  bucket: string;
  incoming: number;
  resolved: number;
}

export interface PriorityDistributionItem {
  priority: TicketPriority;
  count: number;
  percentage: number;
}

export interface ResolutionTrendPoint {
  bucket: string;
  average_resolution_minutes: number;
}

export interface ResolutionPerformance {
  average_resolution_minutes: number;
  resolved_tickets: number;
  trend: ResolutionTrendPoint[];
}

export interface SLATargetSummary {
  total: number;
  on_track: number;
  at_risk: number;
  breached: number;
  met: number;
}

export interface SLAPriorityBreakdown {
  response: SLATargetSummary;
  resolution: SLATargetSummary;
}

export interface SLADashboard {
  organisation_id: string;
  total_tickets: number;
  response_compliance_percent: number;
  resolution_compliance_percent: number;
  response: SLATargetSummary;
  resolution: SLATargetSummary;
  priority_breakdown: Record<string, SLAPriorityBreakdown>;
}

export interface ReportsResponse {
  organisation_id: string;
  start_date: string;
  end_date: string;
  bucket: ReportBucket;
  snapshot: ReportSnapshot;
  period: ReportPeriodSummary;
  ticket_trends: TicketTrendPoint[];
  priority_distribution: PriorityDistributionItem[];
  resolution_performance: ResolutionPerformance;
  sla_performance: SLADashboard;
}

export interface ReportsDateRange {
  days?: 7 | 30 | 90;
  startDate?: string;
  endDate?: string;
}

export async function getReports(
  organisationId: string,
  range: ReportsDateRange = { days: 30 },
): Promise<ReportsResponse> {
  if (!organisationId) {
    throw new Error("An organisation must be selected to load reports.");
  }

  const params: Record<string, string | number> = {};

  if (range.startDate || range.endDate) {
    if (!range.startDate || !range.endDate) {
      throw new Error(
        "Both start and end dates are required for a custom report range.",
      );
    }

    if (range.startDate > range.endDate) {
      throw new Error("The start date cannot be after the end date.");
    }

    params.start_date = range.startDate;
    params.end_date = range.endDate;
  } else {
    params.days = range.days ?? 30;
  }

  const response = await api.get<ReportsResponse>(
    `/organisations/${organisationId}/reports`,
    { params },
  );

  return response.data;
}
