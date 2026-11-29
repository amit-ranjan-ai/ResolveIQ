import {
  LayoutDashboard,
  Ticket,
  BookOpen,
  Users,
  BarChart3,
  Settings,
  Headset,
  X,
  ChevronRight,
  Sparkles,
  LogOut,
} from "lucide-react";
import { NavLink } from "react-router-dom";

import { useAuth } from "@/contexts/use-auth";

const navigation = [
  {
    title: "Workspace",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard },
      { label: "Tickets", path: "/tickets", icon: Ticket },
      { label: "Knowledge Base", path: "/knowledge-base", icon: BookOpen },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Users & Teams", path: "/users", icon: Users },
      { label: "Reports & Analytics", path: "/reports", icon: BarChart3 },
      { label: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

interface AppSidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function AppSidebar({ open = true, onClose }: AppSidebarProps) {
  const { user, logout } = useAuth();

  const initials =
    user?.full_name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`glass-strong fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col overflow-hidden rounded-r-[28px] border-r border-white/50 text-foreground shadow-[8px_0_40px_rgba(60,90,160,0.08)] transition-transform duration-300 md:sticky md:top-0 md:z-20 md:translate-x-0 md:rounded-none md:rounded-r-[28px] md:shadow-[8px_0_40px_rgba(60,90,160,0.06)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="relative flex h-[84px] shrink-0 items-center justify-between border-b border-border/60 px-5">
          <div className="flex items-center gap-3">
            <div className="ambient-glow flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
              <Headset className="size-[21px]" />
            </div>

            <div>
              <h1 className="text-[17px] font-bold tracking-tight">
                <span className="text-gradient">ResolveIQ</span>
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                Operations Intelligence
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onClose}
            className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-8 overflow-y-auto px-4 py-7">
          {navigation.map((section) => (
            <div key={section.title}>
              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.17em] text-muted-foreground/80">
                {section.title}
              </p>

              <div className="space-y-1.5">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl px-3 py-3 text-[13px] font-medium transition-all duration-200 ${
                          isActive
                            ? "glass-strong text-primary shadow-[0_4px_18px_rgba(59,130,246,0.10)]"
                            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-gradient-to-b from-blue-500 to-violet-500" />
                          )}

                          <Icon
                            className={`size-[18px] shrink-0 transition-all duration-200 ${
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-foreground group-hover:scale-105"
                            }`}
                          />

                          <span className="flex-1">{item.label}</span>

                          {isActive && (
                            <ChevronRight className="size-4 text-primary/70" />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Intelligence card */}
        <div className="px-4 pb-5">
          <div className="ambient-glow relative overflow-hidden rounded-[22px] border border-blue-300/20 bg-gradient-to-br from-blue-500/10 via-indigo-500/10 to-violet-500/10 p-4 backdrop-blur-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-blue-400/15 blur-2xl"
            />

            <div className="relative">
              <div className="mb-2.5 flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 ring-1 ring-white/30">
                  <Sparkles className="size-4 text-blue-500" />
                </div>

                <span className="text-xs font-bold text-foreground">
                  ResolveIQ Intelligence
                </span>
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Your workspace for smarter IT support and operations.
              </p>

              <div className="mt-3 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <span className="text-[10px] font-medium text-muted-foreground">
                  AI-powered workspace
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* User profile */}
        <div className="shrink-0 border-t border-border/60 p-4">
          <div className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-accent/40">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 text-sm font-bold text-white shadow-md shadow-blue-500/20 ring-2 ring-white/50">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.full_name || "Loading user..."}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email || ""}
              </p>
            </div>

            <button
              type="button"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-xl p-2 text-muted-foreground transition-all duration-200 hover:bg-red-500/10 hover:text-red-500"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
