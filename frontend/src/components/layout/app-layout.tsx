import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

import { AssistantDrawer } from "@/components/assistant/assistant-drawer";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";

interface AppLayoutProps {
  children: ReactNode;
}

const breadcrumbNames: Record<string, string> = {
  tickets: "Tickets",
  "knowledge-base": "Knowledge Base",
  users: "Users",
  reports: "Reports",
  settings: "Settings",
};

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const location = useLocation();

  const currentSegment = location.pathname.split("/").filter(Boolean);
  const currentPage = currentSegment[currentSegment.length - 1];

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-background text-foreground">
      {/* Ambient background layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-blue-400/10 blur-[120px]" />
        <div className="absolute -right-40 top-20 h-[28rem] w-[28rem] rounded-full bg-violet-400/10 blur-[120px]" />
        <div className="absolute bottom-[-12rem] left-[35%] h-[30rem] w-[30rem] rounded-full bg-cyan-400/10 blur-[130px]" />
      </div>

      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <AppHeader
          onMenuClick={() => setSidebarOpen(true)}
          onAssistantClick={() => setAssistantOpen(true)}
        />

        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <nav
            aria-label="Breadcrumb"
            className="glass mb-6 inline-flex max-w-full items-center gap-2 overflow-hidden rounded-2xl px-4 py-2.5 text-sm"
          >
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 text-muted-foreground transition-colors duration-200 hover:text-primary"
            >
              <Home className="size-4" />
              <span>Home</span>
            </Link>

            {currentPage && (
              <>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />

                <span className="truncate font-medium text-foreground">
                  {breadcrumbNames[currentPage] ?? currentPage}
                </span>
              </>
            )}
          </nav>

          <div className="animate-in fade-in duration-500">{children}</div>
        </main>
      </div>

      <AssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </div>
  );
}
