import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import axios from "axios";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  PieChart as PieChartIcon,
  RefreshCw,
  Sparkles,
  Target,
  Ticket,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, parseISO } from "date-fns";

import { OrganisationContext } from "@/contexts/organisation-context-value";
import { getReports, type ReportsResponse } from "@/services/reports";

type Period = "7" | "30" | "90" | "custom";

const PRIORITY_COLORS: Record<string, string> = {
  P1: "#ef4444",
  P2: "#f97316",
  P3: "#eab308",
  P4: "#3b82f6",
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "12px",
  color: "var(--foreground)",
  boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
};

function formatDate(value: string) {
  try {
    return format(parseISO(value), "dd MMM");
  } catch {
    return value;
  }
}

function formatDuration(minutes: number) {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return "0 min";
  }

  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }

  const hours = minutes / 60;

  if (hours < 24) {
    return `${hours.toFixed(1)} hrs`;
  }

  const days = hours / 24;

  return `${days.toFixed(1)} days`;
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item: { msg?: string }) => item.msg ?? "Invalid request")
        .join(", ");
    }

    if (error.response?.status === 403) {
      return "You need OWNER or ADMIN permissions to access organisation reports.";
    }

    if (error.response?.status === 404) {
      return "The Reports endpoint or selected organisation could not be found.";
    }

    if (!error.response) {
      return "Unable to connect to the ResolveIQ backend. Check your connection and try again.";
    }
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong while loading reports.";
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  background,
  loading,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: typeof Ticket;
  color: string;
  background: string;
  loading: boolean;
}) {
  return (
    <div className="glass glass-hover glass-border group relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
      <div className="flex items-center justify-between">
        <div
          className={`flex size-11 items-center justify-center rounded-xl ${background} ${color} transition-transform duration-300 group-hover:scale-110`}
        >
          <Icon className="size-5" />
        </div>
        <TrendingUp className="size-4 text-muted-foreground/50" />
      </div>

      <p className="mt-5 text-sm font-medium text-muted-foreground">{title}</p>

      {loading ? (
        <div className="mt-2 h-9 w-24 animate-pulse rounded-lg bg-muted/60" />
      ) : (
        <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
          {value}
        </p>
      )}

      <p className="mt-2 text-xs text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function SectionCard({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: typeof Activity;
  children: ReactNode;
}) {
  return (
    <section className="glass-strong glass-border min-w-0 overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>

        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
            {description}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center text-center">
      <BarChart3 className="mb-3 size-9 text-muted-foreground/40" />
      <p className="text-sm font-medium text-muted-foreground">
        No data available
      </p>
      <p className="mt-1 max-w-xs text-xs text-muted-foreground/70">
        {message}
      </p>
    </div>
  );
}

function SlaSummary({
  title,
  compliance,
  summary,
}: {
  title: string;
  compliance: number;
  summary: {
    total: number;
    on_track: number;
    at_risk: number;
    breached: number;
    met: number;
  };
}) {
  const safeCompliance = Math.max(0, Math.min(100, compliance));

  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-xl font-bold tabular-nums text-primary">
          {safeCompliance.toFixed(1)}%
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-700"
          style={{ width: `${safeCompliance}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="mt-1 font-semibold tabular-nums">{summary.total}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">On track</p>
          <p className="mt-1 font-semibold text-blue-500 tabular-nums">
            {summary.on_track}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">At risk</p>
          <p className="mt-1 font-semibold text-amber-500 tabular-nums">
            {summary.at_risk}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Breached</p>
          <p className="mt-1 font-semibold text-red-500 tabular-nums">
            {summary.breached}
          </p>
        </div>
      </div>

      <p className="mt-3 border-t border-border/50 pt-3 text-xs text-muted-foreground">
        Met targets: {summary.met}
      </p>
    </div>
  );
}

type InsightTone = "critical" | "warning" | "positive" | "neutral";

function InsightCard({
  title,
  status,
  metric,
  description,
  recommendation,
  icon: Icon,
  tone,
}: {
  title: string;
  status: string;
  metric: string;
  description: string;
  recommendation: string;
  icon: typeof Activity;
  tone: InsightTone;
}) {
  const toneStyles: Record<InsightTone, { icon: string; status: string }> = {
    critical: {
      icon: "bg-red-500/10 text-red-500",
      status: "border-red-500/20 bg-red-500/10 text-red-500",
    },
    warning: {
      icon: "bg-amber-500/10 text-amber-500",
      status: "border-amber-500/20 bg-amber-500/10 text-amber-500",
    },
    positive: {
      icon: "bg-emerald-500/10 text-emerald-500",
      status: "border-emerald-500/20 bg-emerald-500/10 text-emerald-500",
    },
    neutral: {
      icon: "bg-primary/10 text-primary",
      status: "border-border/70 bg-background/50 text-muted-foreground",
    },
  };

  const styles = toneStyles[tone];

  return (
    <article className="glass glass-border rounded-2xl p-5 shadow-lg shadow-primary/5">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
        >
          <Icon className="size-5" />
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles.status}`}
        >
          {status}
        </span>
      </div>

      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
        {metric}
      </p>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      <div className="mt-4 border-t border-border/50 pt-3">
        <p className="text-xs font-medium text-foreground">
          Recommended action
        </p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {recommendation}
        </p>
      </div>
    </article>
  );
}

function downloadCsv(report: ReportsResponse) {
  const rows: string[][] = [
    ["ResolveIQ Reports & Insights"],
    ["Organisation ID", report.organisation_id],
    ["Start date", report.start_date],
    ["End date", report.end_date],
    [],
    ["Current snapshot"],
    ["Metric", "Count"],
    ["Total tickets", String(report.snapshot.total_tickets)],
    ["Open tickets", String(report.snapshot.open_tickets)],
    ["Resolved tickets", String(report.snapshot.resolved_tickets)],
    [],
    ["Selected period"],
    ["Metric", "Count"],
    ["Incoming tickets", String(report.period.incoming_tickets)],
    ["Resolved tickets", String(report.period.resolved_tickets)],
    [],
    ["Ticket trends"],
    ["Date", "Incoming", "Resolved"],
    ...report.ticket_trends.map((item) => [
      item.bucket,
      String(item.incoming),
      String(item.resolved),
    ]),
    [],
    ["Priority distribution"],
    ["Priority", "Count", "Percentage (%)"],
    ...report.priority_distribution.map((item) => [
      item.priority,
      String(item.count),
      item.percentage.toFixed(2),
    ]),
    [],
    ["Resolution performance"],
    [
      "Average resolution minutes",
      report.resolution_performance.resolved_tickets > 0
        ? String(report.resolution_performance.average_resolution_minutes)
        : "",
    ],
    [
      "Resolved tickets",
      String(report.resolution_performance.resolved_tickets),
    ],
    [],
    ["Resolution trend"],
    ["Date", "Average resolution minutes"],
    ...report.resolution_performance.trend.map((item) => [
      item.bucket,
      report.resolution_performance.resolved_tickets > 0
        ? String(item.average_resolution_minutes)
        : "",
    ]),
    [],
    ["SLA performance"],
    ["Metric", "Response", "Resolution"],
    [
      "Compliance percentage (%)",
      report.sla_performance.response_compliance_percent.toFixed(2),
      report.sla_performance.resolution_compliance_percent.toFixed(2),
    ],
    [
      "Total",
      String(report.sla_performance.response.total),
      String(report.sla_performance.resolution.total),
    ],
    [
      "On track",
      String(report.sla_performance.response.on_track),
      String(report.sla_performance.resolution.on_track),
    ],
    [
      "At risk",
      String(report.sla_performance.response.at_risk),
      String(report.sla_performance.resolution.at_risk),
    ],
    [
      "Breached",
      String(report.sla_performance.response.breached),
      String(report.sla_performance.resolution.breached),
    ],
    [
      "Met",
      String(report.sla_performance.response.met),
      String(report.sla_performance.resolution.met),
    ],
  ];

  const csv = rows
    .map((row) =>
      row.map((cell) => `"${(cell ?? "").replace(/"/g, '""')}"`).join(","),
    )
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `resolveiq-reports-${report.start_date}-to-${report.end_date}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export function Reports() {
  const organisationContext = useContext(OrganisationContext);

  const selectedOrganisationId =
    organisationContext?.selectedOrganisationId ?? "";

  const isLoadingOrganisations =
    organisationContext?.isLoadingOrganisations ?? false;

  const [period, setPeriod] = useState<Period>("30");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const [report, setReport] = useState<ReportsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const customRangeInvalid =
    period === "custom" &&
    (!customStartDate || !customEndDate || customStartDate > customEndDate);

  useEffect(() => {
    let active = true;

    async function fetchReports() {
      if (!selectedOrganisationId || customRangeInvalid) {
        setReport(null);
        setError("");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const data = await getReports(
          selectedOrganisationId,
          period === "custom"
            ? {
                startDate: customStartDate,
                endDate: customEndDate,
              }
            : {
                days: Number(period) as 7 | 30 | 90,
              },
        );

        if (active) {
          setReport(data);
        }
      } catch (requestError) {
        if (active) {
          setReport(null);
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    if (!isLoadingOrganisations) {
      void fetchReports();
    }

    return () => {
      active = false;
    };
  }, [
    selectedOrganisationId,
    isLoadingOrganisations,
    period,
    customStartDate,
    customEndDate,
    customRangeInvalid,
    refreshKey,
  ]);

  const trendData = useMemo(
    () =>
      (report?.ticket_trends ?? []).map((item) => ({
        ...item,
        label: formatDate(item.bucket),
      })),
    [report],
  );

  const resolutionTrendData = useMemo(
    () =>
      (report?.resolution_performance.trend ?? []).map((item) => ({
        ...item,
        label: formatDate(item.bucket),
        averageHours: report?.resolution_performance.resolved_tickets
          ? item.average_resolution_minutes / 60
          : null,
      })),
    [report],
  );

  const priorityData = useMemo(
    () => report?.priority_distribution ?? [],
    [report],
  );

  const operationalInsights = useMemo(() => {
    if (!report) {
      return [];
    }

    const response = report.sla_performance.response;
    const resolution = report.sla_performance.resolution;
    const breachedTargets = response.breached + resolution.breached;
    const atRiskTargets = response.at_risk + resolution.at_risk;
    const trackedTargets = response.total + resolution.total;

    const incoming = report.period.incoming_tickets;
    const resolved = report.period.resolved_tickets;
    const workloadDifference = incoming - resolved;

    const highPriorityTickets = report.priority_distribution
      .filter((item) => item.priority === "P1" || item.priority === "P2")
      .reduce((total, item) => total + item.count, 0);

    const highPriorityPercentage = report.snapshot.total_tickets
      ? (highPriorityTickets / report.snapshot.total_tickets) * 100
      : 0;

    const completedTickets = report.resolution_performance.resolved_tickets;
    const averageResolutionMinutes =
      report.resolution_performance.average_resolution_minutes;

    return [
      {
        title: "SLA risk",
        status:
          breachedTargets > 0
            ? "Needs attention"
            : atRiskTargets > 0
              ? "At risk"
              : trackedTargets > 0
                ? "On track"
                : "No SLA data",
        metric:
          trackedTargets > 0 ? `${breachedTargets} breached` : "Not available",
        description:
          trackedTargets > 0
            ? `${atRiskTargets} additional response or resolution targets are currently at risk. This counts SLA targets, not unique tickets.`
            : "There are no response or resolution SLA targets in the current organisation snapshot.",
        recommendation:
          breachedTargets > 0
            ? "Review breached tickets first, then check ownership and blockers for the affected response and resolution targets."
            : atRiskTargets > 0
              ? "Review at-risk tickets and confirm that an owner and next action are assigned."
              : trackedTargets > 0
                ? "Continue monitoring response and resolution deadlines."
                : "Confirm that tickets have SLA records configured before using SLA compliance insights.",
        icon: AlertTriangle,
        tone:
          breachedTargets > 0
            ? ("critical" as const)
            : atRiskTargets > 0
              ? ("warning" as const)
              : trackedTargets > 0
                ? ("positive" as const)
                : ("neutral" as const),
      },
      {
        title: "Ticket workload",
        status:
          workloadDifference > 0
            ? "Incoming exceeds resolved"
            : workloadDifference < 0
              ? "More resolved"
              : "Balanced",
        metric:
          workloadDifference > 0
            ? `+${workloadDifference} net tickets`
            : workloadDifference < 0
              ? `${Math.abs(workloadDifference)} more resolved`
              : "No net difference",
        description: `${incoming} tickets were created and ${resolved} were resolved during the selected reporting period. This is a period comparison, not a direct measurement of the current backlog change.`,
        recommendation:
          workloadDifference > 0
            ? "Review the open-ticket queue and prioritise older or higher-priority work."
            : workloadDifference < 0
              ? "Maintain the current resolution pace while monitoring new incoming work."
              : "Keep monitoring incoming and resolved volume to detect changes in workload.",
        icon: Activity,
        tone:
          workloadDifference > 0
            ? ("warning" as const)
            : workloadDifference < 0
              ? ("positive" as const)
              : ("neutral" as const),
      },
      {
        title: "High-priority workload",
        status:
          highPriorityTickets > 0
            ? "P1 and P2 tickets present"
            : "No P1 or P2 tickets",
        metric: `${highPriorityTickets} ${
          highPriorityTickets === 1 ? "ticket" : "tickets"
        }`,
        description: `${highPriorityPercentage.toFixed(1)}% of the current ${report.snapshot.total_tickets} tickets are priority P1 or P2. Priority distribution reflects the current snapshot, not only the selected date range.`,
        recommendation:
          highPriorityTickets > 0
            ? "Check that P1 and P2 tickets have clear ownership, timely updates and an appropriate escalation path."
            : "Continue applying consistent priority classification when new tickets are created.",
        icon: Target,
        tone:
          highPriorityTickets > 0
            ? ("warning" as const)
            : ("positive" as const),
      },
      {
        title: "Resolution performance",
        status:
          completedTickets > 0
            ? "Based on completed tickets"
            : "Insufficient data",
        metric:
          completedTickets > 0
            ? formatDuration(averageResolutionMinutes)
            : "No completed tickets",
        description:
          completedTickets > 0
            ? `Average time to resolve ${completedTickets} tickets completed during the selected reporting period. This is a measured average, not a comparison against a target.`
            : "No tickets were recorded as resolved during this reporting period, so an average resolution time cannot be assessed.",
        recommendation:
          completedTickets > 0
            ? "Review the resolution trend alongside ticket complexity and priority before changing team targets."
            : "Use a longer reporting period or review completed-ticket records once resolutions are available.",
        icon: Clock,
        tone:
          completedTickets > 0 ? ("neutral" as const) : ("warning" as const),
      },
    ];
  }, [report]);

  const handleRefresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleExport = useCallback(() => {
    if (report) {
      downloadCsv(report);
    }
  }, [report]);

  const responseSla = report?.sla_performance.response;
  const resolutionSla = report?.sla_performance.resolution;

  const hasReportData = Boolean(report);

  return (
    <div className="relative isolate space-y-6">
      <div className="pointer-events-none absolute -right-12 top-0 -z-10 size-72 rounded-full bg-blue-500/10 blur-[100px] animate-pulse" />
      <div className="pointer-events-none absolute -bottom-16 -left-12 -z-10 size-72 rounded-full bg-violet-500/10 blur-[100px] animate-pulse [animation-delay:2s]" />

      <section className="glass-strong glass-border relative overflow-hidden rounded-3xl p-6 shadow-xl shadow-primary/5 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary backdrop-blur-xl">
              <Sparkles className="size-3.5" />
              ResolveIQ Analytics
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Reports & <span className="text-gradient">Insights</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
              Understand support performance, monitor ticket trends and gain
              visibility into your organisation's IT operations.
            </p>
          </div>

          <div className="flex size-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/20 bg-gradient-to-br from-primary/20 to-violet-500/10 shadow-xl shadow-primary/10 backdrop-blur-2xl sm:size-32 sm:self-center">
            <BarChart3 className="size-12 text-primary sm:size-16" />
          </div>
        </div>
      </section>

      <section className="glass-strong glass-border flex flex-col gap-4 rounded-2xl p-4 shadow-lg shadow-primary/5 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <CalendarDays className="size-4 text-primary" />
            Reporting period
          </div>

          <div className="flex flex-wrap gap-2">
            {(["7", "30", "90", "custom"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setPeriod(value)}
                className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                  period === value
                    ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "border-border/70 bg-background/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {value === "custom" ? "Custom range" : `${value} days`}
              </button>
            ))}
          </div>

          {period === "custom" && (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <label className="space-y-1 text-xs text-muted-foreground">
                Start date
                <input
                  type="date"
                  value={customStartDate}
                  max={customEndDate || undefined}
                  onChange={(event) => setCustomStartDate(event.target.value)}
                  className="block w-full rounded-xl border border-border bg-background/70 px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary"
                />
              </label>

              <label className="space-y-1 text-xs text-muted-foreground">
                End date
                <input
                  type="date"
                  value={customEndDate}
                  min={customStartDate || undefined}
                  onChange={(event) => setCustomEndDate(event.target.value)}
                  className="block w-full rounded-xl border border-border bg-background/70 px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary"
                />
              </label>
            </div>
          )}

          {period === "custom" && customRangeInvalid && (
            <p className="mt-2 text-xs text-amber-500">
              Select a valid start date and end date to load reports.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={
              isLoading ||
              isLoadingOrganisations ||
              !selectedOrganisationId ||
              customRangeInvalid
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background/50 px-4 py-2.5 text-sm font-medium transition hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={!report || isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="size-4" />
            Export CSV
          </button>
        </div>
      </section>

      {isLoadingOrganisations ? (
        <div className="glass-strong glass-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
          Loading organisations...
        </div>
      ) : !selectedOrganisationId ? (
        <div className="glass-strong glass-border rounded-2xl p-8 text-center">
          <Target className="mx-auto mb-3 size-9 text-muted-foreground/50" />
          <h2 className="font-semibold">No organisation selected</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Select an organisation to view its reports and insights.
          </p>
        </div>
      ) : error ? (
        <div className="glass-strong glass-border rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
              <AlertTriangle className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">Unable to load reports</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {error}
              </p>
              <button
                type="button"
                onClick={handleRefresh}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/15"
              >
                <RefreshCw className="size-4" />
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total tickets"
              value={report?.snapshot.total_tickets ?? 0}
              subtitle="Current organisation snapshot"
              icon={Ticket}
              color="text-blue-500"
              background="bg-blue-500/10"
              loading={isLoading}
            />

            <MetricCard
              title="Open tickets"
              value={report?.snapshot.open_tickets ?? 0}
              subtitle="Currently not resolved or closed"
              icon={Activity}
              color="text-amber-500"
              background="bg-amber-500/10"
              loading={isLoading}
            />

            <MetricCard
              title="Resolved tickets"
              value={report?.snapshot.resolved_tickets ?? 0}
              subtitle="Current resolved and closed tickets"
              icon={CheckCircle2}
              color="text-emerald-500"
              background="bg-emerald-500/10"
              loading={isLoading}
            />

            <MetricCard
              title="Incoming tickets"
              value={report?.period.incoming_tickets ?? 0}
              subtitle="Created during selected period"
              icon={TrendingUp}
              color="text-violet-500"
              background="bg-violet-500/10"
              loading={isLoading}
            />
          </section>

          {isLoading && !hasReportData ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="glass-strong glass-border h-80 animate-pulse rounded-2xl bg-muted/20"
                />
              ))}
            </div>
          ) : report ? (
            <>
              <section className="glass-strong glass-border rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-semibold">Period activity</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Incoming and resolved tickets within the selected range.
                    </p>
                  </div>

                  <span className="w-fit rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
                    {formatDate(report.start_date)} –{" "}
                    {formatDate(report.end_date)}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/60 bg-background/40 p-4">
                    <p className="text-sm text-muted-foreground">
                      Incoming during period
                    </p>
                    <p className="mt-2 text-2xl font-bold tabular-nums">
                      {report.period.incoming_tickets}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/60 bg-background/40 p-4">
                    <p className="text-sm text-muted-foreground">
                      Resolved during period
                    </p>
                    <p className="mt-2 text-2xl font-bold tabular-nums">
                      {report.period.resolved_tickets}
                    </p>
                  </div>
                </div>
              </section>

              <section className="grid gap-5 xl:grid-cols-2">
                <SectionCard
                  title="Ticket trends"
                  description="Incoming versus resolved ticket activity over time."
                  icon={TrendingUp}
                >
                  {trendData.length === 0 ? (
                    <EmptyChart message="There is no ticket activity in this reporting period." />
                  ) : (
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={trendData}
                          margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="var(--border)"
                          />
                          <XAxis
                            dataKey="label"
                            tick={{
                              fontSize: 11,
                              fill: "var(--muted-foreground)",
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{
                              fontSize: 11,
                              fill: "var(--muted-foreground)",
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="incoming"
                            name="Incoming"
                            stroke="#3b82f6"
                            strokeWidth={3}
                            dot={false}
                            activeDot={{ r: 5 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="resolved"
                            name="Resolved"
                            stroke="#10b981"
                            strokeWidth={3}
                            dot={false}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </SectionCard>

                <SectionCard
                  title="Priority distribution"
                  description="Current organisation-wide ticket distribution by priority."
                  icon={PieChartIcon}
                >
                  {priorityData.length === 0 ? (
                    <EmptyChart message="No priority distribution is available." />
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-[1fr_1fr] sm:items-center">
                      <div className="h-64 min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={priorityData}
                              dataKey="count"
                              nameKey="priority"
                              cx="50%"
                              cy="50%"
                              innerRadius={55}
                              outerRadius={90}
                              paddingAngle={3}
                            >
                              {priorityData.map((item) => (
                                <Cell
                                  key={item.priority}
                                  fill={
                                    PRIORITY_COLORS[item.priority] ?? "#64748b"
                                  }
                                />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="space-y-3">
                        {priorityData.map((item) => (
                          <div
                            key={item.priority}
                            className="flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="size-3 rounded-sm"
                                style={{
                                  backgroundColor:
                                    PRIORITY_COLORS[item.priority],
                                }}
                              />
                              <span className="text-sm font-medium">
                                {item.priority}
                              </span>
                            </div>

                            <div className="text-right">
                              <p className="text-sm font-semibold tabular-nums">
                                {item.count}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.percentage.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </SectionCard>
              </section>

              <section className="grid gap-5 xl:grid-cols-2">
                <SectionCard
                  title="Resolution performance"
                  description="Average time taken to resolve tickets during the selected period."
                  icon={Clock}
                >
                  <div className="mb-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
                      <p className="text-xs text-muted-foreground">
                        Average resolution time
                      </p>
                      <p className="mt-2 text-xl font-bold tabular-nums">
                        {report.resolution_performance.resolved_tickets > 0
                          ? formatDuration(
                              report.resolution_performance
                                .average_resolution_minutes,
                            )
                          : "N/A"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
                      <p className="text-xs text-muted-foreground">
                        Resolved in period
                      </p>
                      <p className="mt-2 text-xl font-bold tabular-nums">
                        {report.resolution_performance.resolved_tickets}
                      </p>
                    </div>
                  </div>

                  {report.resolution_performance.resolved_tickets === 0 ||
                  resolutionTrendData.length === 0 ? (
                    <EmptyChart message="No tickets were resolved during this period, so a resolution-time trend cannot be calculated." />
                  ) : (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={resolutionTrendData}
                          margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="var(--border)"
                          />
                          <XAxis
                            dataKey="label"
                            tick={{
                              fontSize: 11,
                              fill: "var(--muted-foreground)",
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{
                              fontSize: 11,
                              fill: "var(--muted-foreground)",
                            }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(value: number) =>
                              `${value.toFixed(1)}h`
                            }
                          />
                          <Tooltip
                            contentStyle={CHART_TOOLTIP_STYLE}
                            formatter={(value) => [
                              `${Number(value).toFixed(2)} hours`,
                              "Average resolution",
                            ]}
                          />
                          <Line
                            type="monotone"
                            dataKey="averageHours"
                            name="Average resolution"
                            stroke="#8b5cf6"
                            strokeWidth={3}
                            dot={{ r: 3 }}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </SectionCard>

                <SectionCard
                  title="SLA performance"
                  description="Response and resolution service-level compliance."
                  icon={Target}
                >
                  <div className="space-y-4">
                    {responseSla && (
                      <SlaSummary
                        title="Response SLA"
                        compliance={
                          report.sla_performance.response_compliance_percent
                        }
                        summary={responseSla}
                      />
                    )}

                    {resolutionSla && (
                      <SlaSummary
                        title="Resolution SLA"
                        compliance={
                          report.sla_performance.resolution_compliance_percent
                        }
                        summary={resolutionSla}
                      />
                    )}
                  </div>
                </SectionCard>
              </section>

              <section className="glass-strong glass-border rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-6">
                <div className="mb-5">
                  <h2 className="font-semibold">SLA priority breakdown</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Response and resolution SLA status across priority levels.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/70 text-xs text-muted-foreground">
                        <th className="px-3 py-3 font-medium">Priority</th>
                        <th className="px-3 py-3 font-medium">SLA type</th>
                        <th className="px-3 py-3 font-medium">Total</th>
                        <th className="px-3 py-3 font-medium">On track</th>
                        <th className="px-3 py-3 font-medium">At risk</th>
                        <th className="px-3 py-3 font-medium">Breached</th>
                        <th className="px-3 py-3 font-medium">Met</th>
                      </tr>
                    </thead>

                    <tbody>
                      {Object.entries(report.sla_performance.priority_breakdown)
                        .sort(([a], [b]) => a.localeCompare(b))
                        .flatMap(([priority, breakdown]) => [
                          {
                            priority,
                            type: "Response",
                            ...breakdown.response,
                          },
                          {
                            priority,
                            type: "Resolution",
                            ...breakdown.resolution,
                          },
                        ])
                        .map((item, index) => (
                          <tr
                            key={`${item.priority}-${item.type}`}
                            className={`border-b border-border/40 last:border-0 ${
                              index % 2 === 0 ? "bg-background/20" : ""
                            }`}
                          >
                            <td className="px-3 py-3 font-semibold">
                              {item.priority}
                            </td>
                            <td className="px-3 py-3 text-muted-foreground">
                              {item.type}
                            </td>
                            <td className="px-3 py-3 tabular-nums">
                              {item.total}
                            </td>
                            <td className="px-3 py-3 text-blue-500 tabular-nums">
                              {item.on_track}
                            </td>
                            <td className="px-3 py-3 text-amber-500 tabular-nums">
                              {item.at_risk}
                            </td>
                            <td className="px-3 py-3 text-red-500 tabular-nums">
                              {item.breached}
                            </td>
                            <td className="px-3 py-3 text-emerald-500 tabular-nums">
                              {item.met}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8">
                <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-emerald-500/10 blur-3xl" />

                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                      <FileText className="size-6" />
                    </div>

                    <div>
                      <h2 className="font-semibold">
                        Operational intelligence
                      </h2>
                      <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
                        Use these insights to identify ticket trends, monitor
                        SLA risks and improve IT support operations.
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="rounded-full border border-border/70 bg-background/50 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                      Rule-based analysis
                    </span>
                    <button
                      type="button"
                      onClick={handleExport}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/10"
                    >
                      <Download className="size-4" />
                      Download report
                    </button>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {operationalInsights.map((insight) => (
                    <InsightCard key={insight.title} {...insight} />
                  ))}
                </div>
              </section>
            </>
          ) : !isLoading ? (
            <div className="glass-strong glass-border rounded-2xl p-8 text-center">
              <XCircle className="mx-auto mb-3 size-9 text-muted-foreground/50" />
              <h2 className="font-semibold">No report data</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                No report data is available for the selected period.
              </p>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
