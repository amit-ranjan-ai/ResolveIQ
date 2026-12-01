import { useEffect, useState } from "react";
import {
  Ticket,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Plus,
  Activity,
  ShieldCheck,
  Zap,
  Clock,
  RefreshCw,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";

import { getSLADashboard, type SLADashboard } from "@/services/dashboard";
import { useOrganisation } from "@/contexts/use-organisation";

function Dashboard() {
  const {
    organisations,
    selectedOrganisationId,
    setSelectedOrganisationId,
    isLoadingOrganisations,
  } = useOrganisation();

  const [slaResult, setSlaResult] = useState<{
    organisationId: string;
    data: SLADashboard;
  } | null>(null);

  const slaData =
    slaResult?.organisationId === selectedOrganisationId
      ? slaResult.data
      : null;

  const [isLoadingSLA, setIsLoadingSLA] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedOrganisationId) {
      return;
    }

    const organisationId = selectedOrganisationId;
    let active = true;

    async function loadSLA() {
      try {
        setIsLoadingSLA(true);
        setError("");

        const data = await getSLADashboard(organisationId);

        if (active) {
          setSlaResult({
            organisationId,
            data,
          });
        }
      } catch {
        if (active) {
          setError(
            "Unable to load SLA statistics. Please ensure you are signed in with an OWNER or ADMIN account.",
          );
        }
      } finally {
        if (active) {
          setIsLoadingSLA(false);
        }
      }
    }

    void loadSLA();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId]);

  const stats = [
    {
      title: "Total Tickets",
      value: slaData ? slaData.total_tickets.toLocaleString() : "—",
      description: "Tickets in this organisation",
      icon: Ticket,
      accent: "from-blue-500 to-cyan-400",
      glow: "shadow-blue-500/10",
      iconColor: "text-blue-600 dark:text-blue-300",
      iconBg: "bg-blue-500/10 dark:bg-blue-400/15",
    },
    {
      title: "Response Compliance",
      value: slaData ? `${slaData.response_compliance_percent}%` : "—",
      description: "SLA response compliance",
      icon: Clock,
      accent: "from-violet-500 to-purple-400",
      glow: "shadow-violet-500/10",
      iconColor: "text-violet-600 dark:text-violet-300",
      iconBg: "bg-violet-500/10 dark:bg-violet-400/15",
    },
    {
      title: "Resolution Compliance",
      value: slaData ? `${slaData.resolution_compliance_percent}%` : "—",
      description: "SLA resolution compliance",
      icon: CheckCircle2,
      accent: "from-emerald-500 to-teal-400",
      glow: "shadow-emerald-500/10",
      iconColor: "text-emerald-600 dark:text-emerald-300",
      iconBg: "bg-emerald-500/10 dark:bg-emerald-400/15",
    },
    {
      title: "Response Breaches",
      value: slaData ? slaData.response.breached.toLocaleString() : "—",
      description: "Tickets exceeding response SLA",
      icon: AlertCircle,
      accent: "from-amber-500 to-orange-400",
      glow: "shadow-amber-500/10",
      iconColor: "text-amber-600 dark:text-amber-300",
      iconBg: "bg-amber-500/10 dark:bg-amber-400/15",
    },
  ];

  const renderSLASection = (
    title: string,
    percentage: number | undefined,
    data: SLADashboard["response"] | undefined,
    icon: typeof Clock,
    accent: string,
  ) => {
    const Icon = icon;
    const total = data
      ? data.on_track + data.at_risk + data.breached + data.met
      : 0;

    const items = [
      {
        label: "On track",
        value: data?.on_track,
        color: "bg-blue-500",
      },
      {
        label: "At risk",
        value: data?.at_risk,
        color: "bg-amber-500",
      },
      {
        label: "Breached",
        value: data?.breached,
        color: "bg-rose-500",
      },
      {
        label: "Met",
        value: data?.met,
        color: "bg-emerald-500",
      },
    ];

    return (
      <div className="group rounded-2xl border border-white/70 bg-white/55 p-5 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/75 hover:shadow-xl hover:shadow-slate-300/20 dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-white/15 dark:hover:bg-slate-800/70 dark:hover:shadow-black/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex size-9 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}
            >
              <Icon className="size-4" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {title}
            </p>
          </div>
          <ArrowUpRight className="size-4 text-slate-400 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 dark:text-slate-500" />
        </div>

        {isLoadingSLA ? (
          <div className="mt-5 h-9 w-24 animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-700/70" />
        ) : (
          <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {percentage !== undefined ? `${percentage}%` : "—"}
          </p>
        )}

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700/70">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${accent} transition-all duration-1000 ease-out`}
            style={{
              width: `${isLoadingSLA ? 0 : Math.min(100, Math.max(0, percentage ?? 0))}%`,
            }}
          />
        </div>

        <div className="mt-5 space-y-3">
          {items.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <span className={`size-2 rounded-full ${item.color}`} />
                {item.label}
              </div>
              <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {isLoadingSLA ? "—" : (item.value ?? "—")}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-4 border-t border-slate-200/60 pt-3 text-[10px] text-slate-400 dark:border-white/10 dark:text-slate-500">
          {total.toLocaleString()} SLA records
        </p>
      </div>
    );
  };

  return (
    <div className="relative isolate space-y-7 pb-6">
      {/* Animated ambient background */}
      <div className="pointer-events-none absolute -inset-x-8 -top-12 -z-10 h-[650px] overflow-hidden">
        <div className="absolute -left-32 top-0 size-80 animate-[float_12s_ease-in-out_infinite] rounded-full bg-blue-400/15 blur-[100px] dark:bg-blue-500/20" />
        <div className="absolute right-0 top-10 size-96 animate-[float_16s_ease-in-out_infinite_reverse] rounded-full bg-violet-400/15 blur-[110px] dark:bg-violet-500/20" />
        <div className="absolute left-1/3 top-64 size-72 animate-[float_14s_ease-in-out_infinite] rounded-full bg-cyan-300/15 blur-[100px] dark:bg-cyan-500/15" />
      </div>

      {/* Welcome section */}
      <section className="flex animate-[fade-up_0.6s_ease-out_both] flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
              Operations overview
            </span>
          </div>

          <h1 className="bg-gradient-to-r from-slate-950 via-blue-900 to-violet-800 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent dark:from-white dark:via-blue-200 dark:to-violet-300 sm:text-4xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Your operations command center. Monitor service performance,
            maintain SLA compliance and keep support running smoothly.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="rounded-xl border border-white/80 bg-white/65 p-1 shadow-lg shadow-slate-200/20 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/60 dark:shadow-black/20">
            <select
              value={selectedOrganisationId}
              onChange={(event) =>
                setSelectedOrganisationId(event.target.value)
              }
              disabled={isLoadingOrganisations || organisations.length === 0}
              className="w-full cursor-pointer rounded-lg bg-transparent px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-200 sm:min-w-48"
            >
              {isLoadingOrganisations ? (
                <option value="">Loading organisations...</option>
              ) : (
                organisations.map((organisation) => (
                  <option
                    key={organisation.id}
                    value={organisation.id}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {organisation.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <Link
            to="/tickets"
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-600/30"
          >
            <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />
            Create Ticket
          </Link>
        </div>
      </section>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/80 p-4 shadow-sm backdrop-blur-xl dark:border-rose-400/20 dark:bg-rose-950/35">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="text-sm font-bold text-rose-800 dark:text-rose-200">
              Dashboard data unavailable
            </p>
            <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              style={{ animationDelay: `${index * 100}ms` }}
              className={`group relative animate-[fade-up_0.65s_ease-out_both] overflow-hidden rounded-2xl border border-white/80 bg-white/60 p-5 shadow-lg ${stat.glow} backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1.5 hover:border-white hover:bg-white/80 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-white/20 dark:hover:bg-slate-800/70 ${stat.glow}`}
            >
              <div
                className={`absolute -right-10 -top-10 size-32 rounded-full bg-gradient-to-br ${stat.accent} opacity-[0.07] blur-2xl transition-all duration-500 group-hover:scale-150 group-hover:opacity-15`}
              />

              <div className="relative flex items-center justify-between">
                <p className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                  {stat.title}
                </p>
                <div
                  className={`rounded-xl p-2.5 ${stat.iconBg} ${stat.iconColor} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}
                >
                  <Icon className="size-[18px]" />
                </div>
              </div>

              <p className="relative mt-5 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {isLoadingSLA ? (
                  <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-700/70" />
                ) : (
                  stat.value
                )}
              </p>

              <p className="relative mt-3 text-xs text-slate-400 dark:text-slate-500">
                {stat.description}
              </p>

              <div
                className={`absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-gradient-to-r ${stat.accent} transition-transform duration-500 group-hover:scale-x-100`}
              />
            </div>
          );
        })}
      </section>

      {/* Main dashboard content */}
      <section className="grid gap-5 xl:grid-cols-3">
        {/* SLA overview */}
        <div className="animate-[fade-up_0.8s_ease-out_both] overflow-hidden rounded-2xl border border-white/80 bg-white/55 shadow-lg shadow-slate-300/10 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/50 dark:shadow-black/20 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/70 px-5 py-5 dark:border-white/10 sm:px-6">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                SLA Performance
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Response and resolution performance
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-emerald-200/70 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              <Activity className="size-3.5" />
              Live backend data
            </div>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            {renderSLASection(
              "Response SLA",
              slaData?.response_compliance_percent,
              slaData?.response,
              Clock,
              "from-blue-500 to-cyan-400",
            )}

            {renderSLASection(
              "Resolution SLA",
              slaData?.resolution_compliance_percent,
              slaData?.resolution,
              CheckCircle2,
              "from-emerald-500 to-teal-400",
            )}
          </div>

          <div className="border-t border-white/70 px-6 py-3 dark:border-white/10">
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              SLA statistics retrieved directly from your ResolveIQ backend.
            </p>
          </div>
        </div>

        {/* AI Operations panel */}
        <div className="relative animate-[fade-up_0.9s_ease-out_both] overflow-hidden rounded-2xl border border-white/80 bg-white/60 p-5 shadow-lg shadow-violet-300/10 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/55 dark:shadow-black/20 sm:p-6">
          <div className="pointer-events-none absolute -right-20 -top-20 size-56 animate-[float_15s_ease-in-out_infinite] rounded-full bg-violet-400/15 blur-[70px] dark:bg-violet-500/20" />

          <div className="relative flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <Sparkles className="size-5 animate-pulse" />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                AI Operations
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Intelligence overview
              </p>
            </div>
          </div>

          <div className="relative mt-6 rounded-xl border border-blue-200/60 bg-gradient-to-br from-blue-50/80 via-indigo-50/60 to-violet-50/80 p-4 backdrop-blur-xl dark:border-blue-400/15 dark:from-blue-950/55 dark:via-indigo-950/45 dark:to-violet-950/55">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-bold text-blue-900 dark:text-blue-200">
                AI development status
              </span>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              AI categorization, priority prediction and knowledge
              recommendations are planned capabilities. Live AI performance
              measurements are not yet connected.
            </p>

            <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
              <span className="size-1.5 animate-pulse rounded-full bg-indigo-500" />
              Intelligence roadmap
            </div>
          </div>

          <div className="relative mt-4 rounded-xl border border-emerald-200/60 bg-gradient-to-br from-emerald-50/80 to-teal-50/60 p-4 backdrop-blur-xl dark:border-emerald-400/15 dark:from-emerald-950/50 dark:to-teal-950/45">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Operations insight
              </p>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-emerald-800/80 dark:text-emerald-200/80">
              Monitor response and resolution SLA performance to identify
              tickets that need attention.
            </p>
          </div>

          <div className="relative mt-5 flex items-center gap-2 border-t border-white/70 pt-4 text-xs text-slate-400 dark:border-white/10 dark:text-slate-500">
            <ShieldCheck className="size-3.5 text-emerald-500" />
            Human-reviewed operational workflows
          </div>
        </div>
      </section>

      {/* Bottom information cards */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="group flex items-center gap-4 rounded-2xl border border-white/80 bg-white/55 p-5 shadow-md shadow-violet-200/10 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/80 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/50 dark:shadow-black/15 dark:hover:bg-slate-800/70">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/15 to-blue-500/15 text-violet-600 transition-transform duration-300 group-hover:scale-110 dark:text-violet-300">
            <Zap className="size-5" />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Smarter support operations
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Bring tickets, SLAs and escalation workflows together.
            </p>
          </div>
        </div>

        <div className="group flex items-center gap-4 rounded-2xl border border-white/80 bg-white/55 p-5 shadow-md shadow-emerald-200/10 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/80 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/50 dark:shadow-black/15 dark:hover:bg-slate-800/70">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-emerald-600 transition-transform duration-300 group-hover:scale-110 dark:text-emerald-300">
            <TrendingUp className="size-5" />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Operational visibility
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Track service performance and support activity in one place.
            </p>
          </div>
        </div>
      </section>

      {isLoadingSLA && (
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500">
          <RefreshCw className="size-3.5 animate-spin" />
          Updating dashboard statistics...
        </div>
      )}
    </div>
  );
}

export { Dashboard };
