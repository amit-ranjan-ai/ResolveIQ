import {
  BarChart3,
  TrendingUp,
  Clock,
  Target,
  Activity,
  Sparkles,
  ChartColumnIncreasing,
  PieChart,
  FileText,
} from "lucide-react";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

const reportSections = [
  {
    title: "Ticket Trends",
    description:
      "Understand ticket volume, incoming requests and resolution patterns over time.",
    icon: ChartColumnIncreasing,
    color: "text-blue-500",
    gradient: "from-blue-500/15 to-cyan-500/5",
  },
  {
    title: "Priority Distribution",
    description:
      "Explore how support requests are distributed across priority levels.",
    icon: PieChart,
    color: "text-violet-500",
    gradient: "from-violet-500/15 to-purple-500/5",
  },
  {
    title: "Resolution Performance",
    description:
      "Monitor resolution times, SLA performance and support efficiency.",
    icon: Target,
    color: "text-emerald-500",
    gradient: "from-emerald-500/15 to-teal-500/5",
  },
];

const performanceMetrics = [
  {
    title: "Ticket Volume",
    subtitle: "Incoming and resolved requests",
    icon: Activity,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },
  {
    title: "Resolution Time",
    subtitle: "Time taken to resolve tickets",
    icon: Clock,
    color: "text-violet-500",
    background: "bg-violet-500/10",
  },
  {
    title: "SLA Performance",
    subtitle: "Service-level target monitoring",
    icon: Target,
    color: "text-emerald-500",
    background: "bg-emerald-500/10",
  },
];

export function Reports() {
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

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {performanceMetrics.map((metric, index) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.title}
              className="glass glass-hover glass-border group relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex size-11 items-center justify-center rounded-xl ${metric.background} ${metric.color} transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="size-5" />
                </div>

                <TrendingUp className="size-4 text-muted-foreground/50" />
              </div>

              <h2 className="mt-5 font-semibold">{metric.title}</h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {metric.subtitle}
              </p>

              <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted/60">
                <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-primary/60 to-violet-500/60 opacity-60 transition-all duration-700 group-hover:w-4/5" />
              </div>
            </div>
          );
        })}
      </section>

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Analytics Overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore the key reporting areas available in ResolveIQ.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <Activity className="size-3.5" />
            Reporting workspace
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {reportSections.map((section, index) => {
            const Icon = section.icon;

            return (
              <div
                key={section.title}
                className="glass glass-hover glass-border group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${section.gradient} opacity-60 transition-opacity duration-300 group-hover:opacity-100`}
                />

                <div className="relative">
                  <div
                    className={`mb-4 flex size-11 items-center justify-center rounded-xl bg-background/60 ${section.color} shadow-sm backdrop-blur-xl transition-transform duration-300 group-hover:scale-110`}
                  >
                    <Icon className="size-5" />
                  </div>

                  <h3 className="font-semibold">{section.title}</h3>

                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {section.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8">
        <div className="flex flex-col items-center py-7 text-center">
          <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-lg shadow-primary/10">
            <FileText className="size-8" />
          </div>

          <h2 className="text-xl font-semibold tracking-tight">
            Operational Intelligence
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Bring ticket activity, service performance and operational metrics
            together to make informed support decisions.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            Reports workspace
          </div>
        </div>
      </section>

      <PagePlaceholder
        title="Reports"
        description="Monitor ticket trends, support performance and IT operations."
        icon={<BarChart3 className="size-6" />}
      />
    </div>
  );
}
