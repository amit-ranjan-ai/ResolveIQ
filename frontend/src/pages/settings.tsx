import {
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Building2,
  Bell,
  UserRound,
  Sparkles,
  LockKeyhole,
  MonitorCog,
} from "lucide-react";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

const settingsSections = [
  {
    title: "Application Preferences",
    description:
      "Manage interface preferences and application-wide configuration.",
    icon: SlidersHorizontal,
    color: "text-blue-500",
    gradient: "from-blue-500/15 to-cyan-500/5",
  },
  {
    title: "Security & Access",
    description:
      "Explore authentication, access control and security configuration.",
    icon: ShieldCheck,
    color: "text-emerald-500",
    gradient: "from-emerald-500/15 to-teal-500/5",
  },
  {
    title: "Organisation",
    description:
      "Manage organisation information, teams and membership settings.",
    icon: Building2,
    color: "text-violet-500",
    gradient: "from-violet-500/15 to-purple-500/5",
  },
  {
    title: "Notifications",
    description: "Configure notification preferences and operational alerts.",
    icon: Bell,
    color: "text-orange-500",
    gradient: "from-orange-500/15 to-amber-500/5",
  },
  {
    title: "User Profile",
    description: "Review account information and personal profile preferences.",
    icon: UserRound,
    color: "text-pink-500",
    gradient: "from-pink-500/15 to-rose-500/5",
  },
  {
    title: "System Configuration",
    description:
      "Review application infrastructure and system-level configuration.",
    icon: MonitorCog,
    color: "text-cyan-500",
    gradient: "from-cyan-500/15 to-blue-500/5",
  },
];

export function SettingsPage() {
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
              ResolveIQ Control Center
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Application <span className="text-gradient">Settings</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
              Manage your application environment, organisation preferences,
              security configuration and user experience.
            </p>
          </div>

          <div className="flex size-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/20 bg-gradient-to-br from-primary/20 to-violet-500/10 shadow-xl shadow-primary/10 backdrop-blur-2xl sm:size-32 sm:self-center">
            <Settings className="size-12 text-primary sm:size-16" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {settingsSections.map((section, index) => {
          const Icon = section.icon;

          return (
            <div
              key={section.title}
              className="glass glass-hover glass-border group relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10"
              style={{ animationDelay: `${index * 80}ms` }}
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

                <h2 className="font-semibold">{section.title}</h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {section.description}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8">
        <div className="flex flex-col items-center py-7 text-center">
          <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-lg shadow-primary/10">
            <LockKeyhole className="size-8" />
          </div>

          <h2 className="text-xl font-semibold tracking-tight">
            Centralised Configuration
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Keep application preferences, user access and organisation
            configuration organised in one place.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <ShieldCheck className="size-3.5" />
            Configuration workspace
          </div>
        </div>
      </section>

      <PagePlaceholder
        title="Settings"
        description="Configure application preferences, security and organisation settings."
        icon={<Settings className="size-6" />}
      />
    </div>
  );
}
