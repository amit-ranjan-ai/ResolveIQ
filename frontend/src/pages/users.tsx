import {
  Users,
  UserRound,
  ShieldCheck,
  UserCog,
  Building2,
  Sparkles,
  UserPlus,
  KeyRound,
  UsersRound,
} from "lucide-react";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

const userSections = [
  {
    title: "Employee Directory",
    description:
      "Access employee profiles and organisation member information.",
    icon: UsersRound,
    color: "text-blue-500",
    gradient: "from-blue-500/15 to-cyan-500/5",
  },
  {
    title: "Support Agents",
    description:
      "Organise IT support personnel and their operational responsibilities.",
    icon: UserCog,
    color: "text-violet-500",
    gradient: "from-violet-500/15 to-purple-500/5",
  },
  {
    title: "Access Control",
    description:
      "Review role-based permissions and organisation access management.",
    icon: ShieldCheck,
    color: "text-emerald-500",
    gradient: "from-emerald-500/15 to-teal-500/5",
  },
  {
    title: "Organisation Membership",
    description: "Manage membership relationships across your organisation.",
    icon: Building2,
    color: "text-orange-500",
    gradient: "from-orange-500/15 to-amber-500/5",
  },
];

const roleCards = [
  {
    role: "Owner",
    description: "Organisation ownership and administrative authority.",
    icon: KeyRound,
    color: "text-amber-500",
    background: "bg-amber-500/10",
  },
  {
    role: "Admin",
    description: "Organisation administration and management.",
    icon: ShieldCheck,
    color: "text-violet-500",
    background: "bg-violet-500/10",
  },
  {
    role: "Agent",
    description: "IT support operations and ticket handling.",
    icon: UserCog,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },
  {
    role: "Requester",
    description: "Submit and track personal support requests.",
    icon: UserRound,
    color: "text-emerald-500",
    background: "bg-emerald-500/10",
  },
];

export function UsersPage() {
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
              ResolveIQ People Management
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Users & <span className="text-gradient">Access</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
              Manage organisation members, IT support teams and role-based
              access across your ResolveIQ workspace.
            </p>
          </div>

          <div className="flex size-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/20 bg-gradient-to-br from-primary/20 to-violet-500/10 shadow-xl shadow-primary/10 backdrop-blur-2xl sm:size-32 sm:self-center">
            <Users className="size-12 text-primary sm:size-16" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {userSections.map((section, index) => {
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

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-7">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="size-5" />
            </div>

            <div>
              <h2 className="font-semibold">Role-Based Access Control</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Understand the organisation roles supported by ResolveIQ.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {roleCards.map((role, index) => {
              const Icon = role.icon;

              return (
                <div
                  key={role.role}
                  className="glass glass-border group rounded-xl p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <div
                    className={`mb-3 flex size-10 items-center justify-center rounded-xl ${role.background} ${role.color} transition-transform duration-300 group-hover:scale-110`}
                  >
                    <Icon className="size-5" />
                  </div>

                  <h3 className="font-semibold">{role.role}</h3>

                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {role.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8">
        <div className="flex flex-col items-center py-7 text-center">
          <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-lg shadow-primary/10">
            <UserPlus className="size-8" />
          </div>

          <h2 className="text-xl font-semibold tracking-tight">
            Organisation People Workspace
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Keep employee information, support responsibilities and organisation
            access organised in one central workspace.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <Users className="size-3.5" />
            User management workspace
          </div>
        </div>
      </section>

      <PagePlaceholder
        title="Users"
        description="Manage employees, IT support agents and organisation access."
        icon={<Users className="size-6" />}
      />
    </div>
  );
}
