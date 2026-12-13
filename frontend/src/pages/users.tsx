import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UsersRound,
  RefreshCw,
  AlertCircle,
  Building2,
} from "lucide-react";

import { useOrganisation } from "@/contexts/use-organisation";
import {
  getMyOrganisationMembership,
  getOrganisationMembers,
  type MembershipRole,
  type OrganisationMember,
  type OrganisationMembership,
} from "@/services/organisation-memberships";
import { TeamsManagement } from "./teams-management";
import { UsersPage as UsersDirectory } from "./users-directory";

type PeopleTab = "users" | "teams";

interface WorkspaceData {
  organisationId: string;
  membership: OrganisationMembership | null;
  members: OrganisationMember[];
  error: string;
}

function getErrorMessage(error: unknown): string {
  const apiError = error as {
    response?: {
      data?: {
        detail?: string | { msg?: string }[];
      };
    };
    message?: string;
  };

  const detail = apiError.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg ?? "Invalid input").join(", ");
  }

  return apiError.message || "Something went wrong. Please try again.";
}

export function UsersPage() {
  const { selectedOrganisationId, organisations, isLoadingOrganisations } =
    useOrganisation();

  const [activeTabState, setActiveTabState] = useState<{
    organisationId: string;
    tab: PeopleTab;
  }>({
    organisationId: "",
    tab: "users",
  });

  const activeTab =
    activeTabState.organisationId === selectedOrganisationId
      ? activeTabState.tab
      : "users";

  const [workspaceData, setWorkspaceData] = useState<WorkspaceData | null>(
    null,
  );
  const [refreshKey, setRefreshKey] = useState(0);

  const isLoading =
    Boolean(selectedOrganisationId) &&
    (workspaceData?.organisationId !== selectedOrganisationId ||
      workspaceData === null);

  const membership =
    workspaceData?.organisationId === selectedOrganisationId
      ? workspaceData.membership
      : null;

  const members =
    workspaceData?.organisationId === selectedOrganisationId
      ? workspaceData.members
      : [];

  const error =
    workspaceData?.organisationId === selectedOrganisationId
      ? workspaceData.error
      : "";

  const selectedOrganisation = organisations.find(
    (organisation) => organisation.id === selectedOrganisationId,
  );

  useEffect(() => {
    if (!selectedOrganisationId) {
      return;
    }

    const controller = new AbortController();
    let isCurrent = true;

    const loadWorkspaceData = async () => {
      try {
        const currentMembership = await getMyOrganisationMembership(
          selectedOrganisationId,
          controller.signal,
        );

        let organisationMembers: OrganisationMember[] = [];

        if (
          currentMembership.role === "OWNER" ||
          currentMembership.role === "ADMIN"
        ) {
          organisationMembers = await getOrganisationMembers(
            selectedOrganisationId,
            controller.signal,
          );
        }

        if (!isCurrent) {
          return;
        }

        setWorkspaceData({
          organisationId: selectedOrganisationId,
          membership: currentMembership,
          members: organisationMembers,
          error: "",
        });
      } catch (loadError) {
        if (!isCurrent || controller.signal.aborted) {
          return;
        }

        setWorkspaceData({
          organisationId: selectedOrganisationId,
          membership: null,
          members: [],
          error: getErrorMessage(loadError),
        });
      }
    };

    void loadWorkspaceData();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [selectedOrganisationId, refreshKey]);

  const handleRefresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleTabChange = (tab: PeopleTab) => {
    setActiveTabState({
      organisationId: selectedOrganisationId,
      tab,
    });
  };

  if (isLoadingOrganisations || isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-white/30 bg-background/70 px-5 py-4 shadow-lg backdrop-blur-xl">
          <RefreshCw className="size-5 animate-spin text-primary" />
          <span className="text-sm font-medium text-muted-foreground">
            Loading people workspace...
          </span>
        </div>
      </div>
    );
  }

  if (!selectedOrganisationId) {
    return (
      <section className="glass-strong glass-border rounded-2xl p-8 text-center">
        <Building2 className="mx-auto size-10 text-muted-foreground" />
        <h2 className="mt-3 font-semibold">No organisation selected</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Select an organisation to manage its users and teams.
        </p>
      </section>
    );
  }

  if (error || !membership) {
    return (
      <section className="glass-strong glass-border rounded-2xl p-8">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600" />
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Unable to load people workspace</h2>
            <p className="mt-2 break-words text-sm text-muted-foreground">
              {error || "Your organisation membership could not be loaded."}
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="relative isolate space-y-6 pb-8">
      <div className="pointer-events-none absolute -right-12 top-0 -z-10 size-72 rounded-full bg-blue-500/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-16 -left-12 -z-10 size-72 rounded-full bg-violet-500/10 blur-[100px]" />

      <section className="glass-strong glass-border relative overflow-hidden rounded-3xl p-5 shadow-xl shadow-primary/5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary backdrop-blur-xl">
              <UsersRound className="size-3.5" />
              ResolveIQ People Management
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              People & <span className="text-gradient">Teams</span>
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Manage organisation members, support teams and access.
            </p>

            {selectedOrganisation && (
              <p className="mt-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Building2 className="size-4" />
                {selectedOrganisation.name}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-border/70 bg-background/50 px-4 py-2.5 text-xs font-semibold transition hover:bg-background sm:self-center"
          >
            <RefreshCw className="size-4" />
            Refresh workspace
          </button>
        </div>
      </section>

      <div className="glass glass-border flex flex-wrap gap-2 rounded-2xl p-2 shadow-lg shadow-primary/5">
        <button
          type="button"
          onClick={() => handleTabChange("users")}
          aria-current={activeTab === "users" ? "page" : undefined}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition sm:flex-none ${
            activeTab === "users"
              ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-primary/20"
              : "text-muted-foreground hover:bg-background/70 hover:text-foreground"
          }`}
        >
          <Users className="size-4" />
          Users
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("teams")}
          aria-current={activeTab === "teams" ? "page" : undefined}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition sm:flex-none ${
            activeTab === "teams"
              ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-primary/20"
              : "text-muted-foreground hover:bg-background/70 hover:text-foreground"
          }`}
        >
          <UsersRound className="size-4" />
          Teams
        </button>
      </div>

      {activeTab === "users" ? (
        <UsersDirectory />
      ) : (
        <TeamsManagement
          organisationId={selectedOrganisationId}
          currentRole={membership.role as MembershipRole}
          organisationMembers={members}
          isLoadingMembers={isLoading}
        />
      )}
    </div>
  );
}
