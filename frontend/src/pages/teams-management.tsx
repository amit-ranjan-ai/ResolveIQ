import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  Users,
  UsersRound,
  UserPlus,
  UserMinus,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Crown,
  Pencil,
  X,
  Check,
  AlertCircle,
  CheckCircle2,
  Building2,
  UserRound,
  Mail,
  Power,
} from "lucide-react";

import {
  addTeamMember,
  createOrganisationTeam,
  getOrganisationTeams,
  getTeamMembers,
  removeTeamMember,
  updateOrganisationTeam,
  updateTeamLead,
  type Team,
  type TeamMembership,
} from "@/services/teams";
import type {
  MembershipRole,
  OrganisationMember,
} from "@/services/organisation-memberships";

interface TeamsManagementProps {
  organisationId: string;
  currentRole: MembershipRole;
  organisationMembers: OrganisationMember[];
  isLoadingMembers: boolean;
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

function getRoleLabel(role: MembershipRole): string {
  return role.charAt(0) + role.slice(1).toLowerCase();
}

export function TeamsManagement({
  organisationId,
  currentRole,
  organisationMembers,
  isLoadingMembers,
}: TeamsManagementProps) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [teamMemberships, setTeamMemberships] = useState<TeamMembership[]>([]);
  const [teamMembershipsTeamId, setTeamMembershipsTeamId] = useState("");

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadedOrganisationId, setLoadedOrganisationId] = useState("");

  const isLoading = loadedOrganisationId !== organisationId || isRefreshing;

  const [isSaving, setIsSaving] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamDescription, setTeamDescription] = useState("");

  const [memberToAdd, setMemberToAdd] = useState("");

  const canManage = currentRole === "OWNER" || currentRole === "ADMIN";

  const selectedTeam = teams.find((team) => team.id === selectedTeamId) ?? null;

  const loadTeams = useCallback(async () => {
    try {
      setIsRefreshing(true);
      setError("");

      const result = await getOrganisationTeams(organisationId);
      setTeams(result);

      setSelectedTeamId((current) => {
        if (current && result.some((team) => team.id === current)) {
          return current;
        }

        return result[0]?.id ?? "";
      });
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoadedOrganisationId(organisationId);
      setIsRefreshing(false);
    }
  }, [organisationId]);

  const loadTeamMembers = useCallback(async (teamId: string) => {
    if (!teamId) {
      return;
    }

    try {
      const result = await getTeamMembers(teamId);
      setTeamMemberships(result);
      setTeamMembershipsTeamId(teamId);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setTeamMemberships([]);
      setTeamMembershipsTeamId(teamId);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const fetchTeams = async () => {
      try {
        const result = await getOrganisationTeams(organisationId);

        if (!active) {
          return;
        }

        setTeams(result);

        setSelectedTeamId((current) => {
          if (current && result.some((team) => team.id === current)) {
            return current;
          }

          return result[0]?.id ?? "";
        });
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError));
        }
      } finally {
        if (active) {
          setLoadedOrganisationId(organisationId);
          setIsRefreshing(false);
        }
      }
    };

    void fetchTeams();

    return () => {
      active = false;
    };
  }, [organisationId]);

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    let active = true;

    const fetchTeamMembers = async () => {
      try {
        const result = await getTeamMembers(selectedTeamId);

        if (!active) {
          return;
        }

        setTeamMemberships(result);
        setTeamMembershipsTeamId(selectedTeamId);
      } catch (loadError) {
        if (!active) {
          return;
        }

        setError(getErrorMessage(loadError));
        setTeamMemberships([]);
        setTeamMembershipsTeamId(selectedTeamId);
      }
    };

    void fetchTeamMembers();

    return () => {
      active = false;
    };
  }, [selectedTeamId]);

  const teamMemberIds = useMemo(
    () =>
      new Set(
        selectedTeamId === teamMembershipsTeamId
          ? teamMemberships.map((item) => item.organisation_membership_id)
          : [],
      ),
    [selectedTeamId, teamMemberships, teamMembershipsTeamId],
  );

  const teamMembers = useMemo(
    () => organisationMembers.filter((member) => teamMemberIds.has(member.id)),
    [organisationMembers, teamMemberIds],
  );

  const availableMembers = useMemo(
    () =>
      organisationMembers.filter(
        (member) =>
          member.is_active &&
          member.user_is_active &&
          !teamMemberIds.has(member.id),
      ),
    [organisationMembers, teamMemberIds],
  );

  const eligibleLeads = useMemo(
    () =>
      teamMembers.filter(
        (member) =>
          member.is_active &&
          member.user_is_active &&
          ["OWNER", "ADMIN", "AGENT"].includes(member.role),
      ),
    [teamMembers],
  );

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return teams;
    }

    return teams.filter(
      (team) =>
        team.name.toLowerCase().includes(query) ||
        (team.description ?? "").toLowerCase().includes(query),
    );
  }, [teams, search]);

  const activeTeams = teams.filter((team) => team.is_active).length;
  const inactiveTeams = teams.length - activeTeams;

  const resetTeamForm = () => {
    setTeamName("");
    setTeamDescription("");
    setEditingTeamId("");
    setIsCreateOpen(false);
  };

  const startEdit = (team: Team) => {
    setEditingTeamId(team.id);
    setTeamName(team.name);
    setTeamDescription(team.description ?? "");
    setIsCreateOpen(false);
    setError("");
    setSuccess("");
  };

  const handleSaveTeam = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = teamName.trim();

    if (!name) {
      setError("Team name is required.");
      return;
    }

    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      if (editingTeamId) {
        await updateOrganisationTeam(editingTeamId, {
          name,
          description: teamDescription.trim() || null,
        });
        setSuccess("Team details updated successfully.");
      } else {
        const created = await createOrganisationTeam(organisationId, {
          name,
          description: teamDescription.trim() || null,
        });
        setSuccess("Team created successfully.");
        setMemberToAdd("");
        setSelectedTeamId(created.id);
      }

      resetTeamForm();
      await loadTeams();
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleTeamStatus = async (team: Team) => {
    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      await updateOrganisationTeam(team.id, {
        is_active: !team.is_active,
      });

      setSuccess(
        team.is_active
          ? `${team.name} was deactivated.`
          : `${team.name} was activated.`,
      );

      await loadTeams();
    } catch (statusError) {
      setError(getErrorMessage(statusError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedTeam || !memberToAdd) {
      setError("Select an organisation member first.");
      return;
    }

    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      await addTeamMember(selectedTeam.id, memberToAdd);
      setSuccess("Member added to the team successfully.");
      setMemberToAdd("");
      await loadTeamMembers(selectedTeam.id);
    } catch (addError) {
      setError(getErrorMessage(addError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveMember = async (member: OrganisationMember) => {
    if (!selectedTeam) {
      return;
    }

    if (
      !window.confirm(`Remove ${member.full_name} from ${selectedTeam.name}?`)
    ) {
      return;
    }

    try {
      setBusyMemberId(member.id);
      setError("");
      setSuccess("");

      await removeTeamMember(selectedTeam.id, member.id);
      setSuccess(`${member.full_name} was removed from the team.`);
      await loadTeamMembers(selectedTeam.id);
      await loadTeams();
    } catch (removeError) {
      setError(getErrorMessage(removeError));
    } finally {
      setBusyMemberId("");
    }
  };

  const handleTeamLeadChange = async (membershipId: string) => {
    if (!selectedTeam) {
      return;
    }

    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      await updateTeamLead(selectedTeam.id, membershipId || null);
      setSuccess(
        membershipId
          ? "Team lead updated successfully."
          : "Team lead removed successfully.",
      );

      await loadTeams();
    } catch (leadError) {
      setError(getErrorMessage(leadError));
    } finally {
      setIsSaving(false);
    }
  };

  const teamLead = selectedTeam?.team_lead_membership_id
    ? organisationMembers.find(
        (member) => member.id === selectedTeam.team_lead_membership_id,
      )
    : null;

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/80 p-4">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-rose-800">
              Unable to complete the operation
            </p>
            <p className="mt-1 break-words text-xs text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-rose-500 hover:bg-rose-100"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-4">
          <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
          <p className="text-sm font-medium text-emerald-800">{success}</p>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
            className="ml-auto rounded-lg p-1 text-emerald-600 hover:bg-emerald-100"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total teams",
            value: teams.length,
            icon: UsersRound,
            color: "text-blue-600",
            background: "bg-blue-500/10",
          },
          {
            label: "Active teams",
            value: activeTeams,
            icon: CheckCircle2,
            color: "text-emerald-600",
            background: "bg-emerald-500/10",
          },
          {
            label: "Inactive teams",
            value: inactiveTeams,
            icon: Power,
            color: "text-amber-600",
            background: "bg-amber-500/10",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="glass glass-border rounded-2xl p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <div
                  className={`flex size-10 items-center justify-center rounded-xl ${stat.background} ${stat.color}`}
                >
                  <Icon className="size-5" />
                </div>
              </div>
              <p className="mt-4 text-3xl font-bold">
                {isLoading ? "—" : stat.value.toLocaleString()}
              </p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <section className="glass-strong glass-border overflow-hidden rounded-2xl shadow-lg shadow-primary/5">
          <div className="flex flex-col gap-3 border-b border-white/50 p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-semibold">
                  <UsersRound className="size-5 text-primary" />
                  Organisation Teams
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create and manage support teams.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsRefreshing(true);
                  setError("");
                  void loadTeams();
                }}
                disabled={isLoading}
                aria-label="Refresh teams"
                className="rounded-xl border border-border/70 bg-background/50 p-2.5 transition hover:bg-background disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-4 ${isLoading ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => {
                  resetTeamForm();
                  setIsCreateOpen(true);
                  setError("");
                  setSuccess("");
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5"
              >
                <Plus className="size-4" />
                Create team
              </button>
            )}

            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search teams..."
                className="w-full rounded-xl border border-border/70 bg-background/60 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
          </div>

          {(isCreateOpen || editingTeamId) && canManage && (
            <form
              onSubmit={handleSaveTeam}
              className="space-y-4 border-b border-white/50 bg-primary/[0.03] p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">
                  {editingTeamId ? "Edit team" : "Create a team"}
                </h3>
                <button
                  type="button"
                  onClick={resetTeamForm}
                  aria-label="Close team form"
                  className="rounded-lg p-1 text-muted-foreground hover:bg-background"
                >
                  <X className="size-4" />
                </button>
              </div>

              <label className="block space-y-1.5 text-xs font-semibold">
                Team name
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={teamName}
                  onChange={(event) => setTeamName(event.target.value)}
                  placeholder="e.g. Technical Support"
                  className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-semibold">
                Description
                <textarea
                  maxLength={500}
                  rows={3}
                  value={teamDescription}
                  onChange={(event) => setTeamDescription(event.target.value)}
                  placeholder="Describe this team's responsibilities..."
                  className="w-full resize-y rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetTeamForm}
                  disabled={isSaving}
                  className="rounded-xl border border-border/70 px-4 py-2.5 text-xs font-semibold hover:bg-background disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-50"
                >
                  {isSaving ? (
                    <RefreshCw className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  {editingTeamId ? "Save changes" : "Create team"}
                </button>
              </div>
            </form>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-3 p-10 text-sm text-muted-foreground">
              <RefreshCw className="size-5 animate-spin text-primary" />
              Loading teams...
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="p-10 text-center">
              <Users className="mx-auto size-9 text-muted-foreground/50" />
              <h3 className="mt-3 font-semibold">
                {teams.length ? "No matching teams" : "No teams created yet"}
              </h3>
              <p className="mt-2 text-xs text-muted-foreground">
                {teams.length
                  ? "Try another search term."
                  : "Create a team to organise your support staff."}
              </p>
            </div>
          ) : (
            <div className="max-h-[620px] space-y-2 overflow-y-auto p-3">
              {filteredTeams.map((team) => {
                const selected = team.id === selectedTeamId;

                return (
                  <div
                    key={team.id}
                    className={`rounded-xl border p-3 transition ${
                      selected
                        ? "border-primary/40 bg-primary/[0.06] shadow-sm"
                        : "border-border/50 bg-background/30 hover:bg-background/60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMemberToAdd("");
                        setSelectedTeamId(team.id);
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-violet-500/10 text-primary">
                          <UsersRound className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold">
                              {team.name}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                team.is_active
                                  ? "bg-emerald-500/10 text-emerald-700"
                                  : "bg-amber-500/10 text-amber-700"
                              }`}
                            >
                              {team.is_active ? "Active" : "Inactive"}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {team.description || "No description provided."}
                          </p>
                        </div>
                      </div>
                    </button>

                    {canManage && (
                      <div className="mt-3 flex justify-end gap-2 border-t border-border/40 pt-2">
                        <button
                          type="button"
                          onClick={() => startEdit(team)}
                          title="Edit team"
                          className="rounded-lg border border-border/60 p-2 text-muted-foreground transition hover:bg-background hover:text-primary"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleTeamStatus(team)}
                          title={
                            team.is_active ? "Deactivate team" : "Activate team"
                          }
                          className="rounded-lg border border-border/60 p-2 text-muted-foreground transition hover:bg-background hover:text-primary disabled:opacity-50"
                        >
                          <Power className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="glass-strong glass-border min-w-0 overflow-hidden rounded-2xl shadow-lg shadow-primary/5">
          {!selectedTeam ? (
            <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
              <Building2 className="size-10 text-muted-foreground/50" />
              <h2 className="mt-3 font-semibold">Select a team</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Choose a team to view its members and leadership.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-white/50 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold">{selectedTeam.name}</h2>
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                          selectedTeam.is_active
                            ? "bg-emerald-500/10 text-emerald-700"
                            : "bg-amber-500/10 text-amber-700"
                        }`}
                      >
                        {selectedTeam.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {selectedTeam.description || "No team description."}
                    </p>
                  </div>
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <UsersRound className="size-6" />
                  </div>
                </div>
              </div>

              <div className="space-y-5 p-5 sm:p-6">
                <div className="rounded-xl border border-primary/15 bg-primary/[0.04] p-4">
                  <div className="flex items-center gap-2">
                    <Crown className="size-4 text-amber-600" />
                    <h3 className="text-sm font-semibold">Team lead</h3>
                  </div>

                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      {teamLead ? (
                        <>
                          <p className="text-sm font-semibold">
                            {teamLead.full_name}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Mail className="size-3" />
                            {teamLead.email}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No team lead assigned.
                        </p>
                      )}
                    </div>

                    {canManage && (
                      <select
                        aria-label="Assign team lead"
                        value={selectedTeam.team_lead_membership_id ?? ""}
                        disabled={isSaving || !selectedTeam.is_active}
                        onChange={(event) =>
                          void handleTeamLeadChange(event.target.value)
                        }
                        className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 text-xs outline-none focus:border-primary disabled:opacity-50 sm:max-w-52"
                      >
                        <option value="">No team lead</option>
                        {eligibleLeads.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.full_name} ({getRoleLabel(member.role)})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  {canManage && (
                    <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                      Only active Owners, Admins and Agents who belong to this
                      team can be team leads.
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <Users className="size-4 text-primary" />
                        Team members
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {teamMembers.length} member
                        {teamMembers.length === 1 ? "" : "s"} in this team
                      </p>
                    </div>
                  </div>

                  {canManage && (
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <select
                        aria-label="Select organisation member to add"
                        value={memberToAdd}
                        onChange={(event) => setMemberToAdd(event.target.value)}
                        disabled={
                          !selectedTeam.is_active ||
                          isLoadingMembers ||
                          availableMembers.length === 0
                        }
                        className="min-w-0 flex-1 rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 text-xs outline-none focus:border-primary disabled:opacity-50"
                      >
                        <option value="">
                          Select an organisation member...
                        </option>
                        {availableMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.full_name} — {member.email}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleAddMember()}
                        disabled={
                          !memberToAdd || isSaving || !selectedTeam.is_active
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <UserPlus className="size-4" />
                        Add member
                      </button>
                    </div>
                  )}

                  {isLoadingMembers ? (
                    <div className="mt-5 flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
                      <RefreshCw className="size-4 animate-spin text-primary" />
                      Loading organisation directory...
                    </div>
                  ) : teamMembers.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-border/70 p-8 text-center">
                      <Users className="mx-auto size-8 text-muted-foreground/50" />
                      <p className="mt-3 text-sm font-semibold">
                        No members in this team
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Add active organisation members to build this team.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 divide-y divide-border/50 rounded-xl border border-border/60">
                      {teamMembers.map((member) => {
                        const busy = busyMemberId === member.id;

                        return (
                          <div
                            key={member.id}
                            className="flex items-center gap-3 p-3 transition hover:bg-primary/[0.025]"
                          >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <UserRound className="size-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                {member.full_name}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                                <Mail className="size-3 shrink-0" />
                                {member.email}
                              </p>
                            </div>
                            <span className="hidden rounded-full border border-border/60 px-2 py-1 text-[10px] font-semibold sm:inline-flex">
                              {getRoleLabel(member.role)}
                            </span>
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveMember(member)}
                                disabled={busy || isSaving}
                                title={`Remove ${member.full_name} from team`}
                                className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100 disabled:opacity-40"
                              >
                                {busy ? (
                                  <RefreshCw className="size-4 animate-spin" />
                                ) : (
                                  <UserMinus className="size-4" />
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {!canManage && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 p-3 text-xs leading-5 text-amber-800">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                    Your {getRoleLabel(currentRole)} role has read-only access
                    to team management.
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <section className="glass-strong glass-border rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h2 className="font-semibold">Team access rules</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Team membership and leadership follow organisation-level
              permissions.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-background/30 p-4">
            <p className="text-sm font-semibold">Owners and Admins</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Can create teams, update team details, manage members and assign
              team leads.
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-background/30 p-4">
            <p className="text-sm font-semibold">Agents and Requesters</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Can view team information but cannot manage teams or memberships.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
