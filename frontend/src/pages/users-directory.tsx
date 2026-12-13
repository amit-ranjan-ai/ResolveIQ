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
  UserRound,
  ShieldCheck,
  UserCog,
  Building2,
  Sparkles,
  UserPlus,
  KeyRound,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Mail,
  UserCheck,
  UserX,
  Plus,
} from "lucide-react";

import { useOrganisation } from "@/contexts/use-organisation";
import {
  addExistingOrganisationMember,
  createOrganisationUser,
  getMyOrganisationMembership,
  getOrganisationMembers,
  updateOrganisationMember,
  type MembershipRole,
  type OrganisationMember,
  type OrganisationMembership,
} from "@/services/organisation-memberships";

type AddMode = "new" | "existing";

const roleDetails = [
  {
    role: "OWNER",
    title: "Owner",
    description: "Organisation ownership and administrative authority.",
    icon: KeyRound,
    color: "text-amber-600",
    background: "bg-amber-500/10",
  },
  {
    role: "ADMIN",
    title: "Admin",
    description: "Organisation administration and management.",
    icon: ShieldCheck,
    color: "text-violet-600",
    background: "bg-violet-500/10",
  },
  {
    role: "AGENT",
    title: "Agent",
    description: "IT support operations and ticket handling.",
    icon: UserCog,
    color: "text-blue-600",
    background: "bg-blue-500/10",
  },
  {
    role: "REQUESTER",
    title: "Requester",
    description: "Submit and track personal support requests.",
    icon: UserRound,
    color: "text-emerald-600",
    background: "bg-emerald-500/10",
  },
] as const;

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

function getRoleBadge(role: MembershipRole): string {
  switch (role) {
    case "OWNER":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "ADMIN":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "AGENT":
      return "border-blue-200 bg-blue-50 text-blue-700";
    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
}

export function UsersPage() {
  const { selectedOrganisationId, organisations, isLoadingOrganisations } =
    useOrganisation();

  const [membership, setMembership] = useState<OrganisationMembership | null>(
    null,
  );

  const [members, setMembers] = useState<OrganisationMember[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadedOrganisationId, setLoadedOrganisationId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>("new");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState<MembershipRole>("REQUESTER");
  const [existingUserId, setExistingUserId] = useState("");

  const isOwner = membership?.role === "OWNER";
  const canManageMembers =
    membership?.role === "OWNER" || membership?.role === "ADMIN";

  const selectedOrganisation = organisations.find(
    (organisation) => organisation.id === selectedOrganisationId,
  );

  const isWorkspaceLoading =
    isLoadingOrganisations ||
    (Boolean(selectedOrganisationId) &&
      (isLoading || loadedOrganisationId !== selectedOrganisationId));

  const loadMembers = useCallback(async () => {
    if (!selectedOrganisationId) {
      setMembership(null);
      setMembers([]);
      setIsLoading(false);
      setLoadedOrganisationId("");
      return;
    }

    try {
      setIsLoading(true);
      setError("");
      setSuccess("");

      const currentMembership = await getMyOrganisationMembership(
        selectedOrganisationId,
      );

      setMembership(currentMembership);

      if (
        currentMembership.role === "OWNER" ||
        currentMembership.role === "ADMIN"
      ) {
        const organisationMembers = await getOrganisationMembers(
          selectedOrganisationId,
        );

        setMembers(organisationMembers);
      } else {
        setMembers([]);
      }

      setLoadedOrganisationId(selectedOrganisationId);
    } catch (loadError) {
      setMembership(null);
      setMembers([]);
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [selectedOrganisationId]);

  useEffect(() => {
    if (!selectedOrganisationId) {
      return;
    }

    let active = true;

    const fetchMembers = async () => {
      try {
        const currentMembership = await getMyOrganisationMembership(
          selectedOrganisationId,
        );

        if (!active) return;

        setMembership(currentMembership);

        if (
          currentMembership.role === "OWNER" ||
          currentMembership.role === "ADMIN"
        ) {
          const organisationMembers = await getOrganisationMembers(
            selectedOrganisationId,
          );

          if (!active) return;

          setMembers(organisationMembers);
        } else {
          setMembers([]);
        }

        setError("");
        setSuccess("");
      } catch (loadError) {
        if (!active) return;

        setMembership(null);
        setMembers([]);
        setError(getErrorMessage(loadError));
      } finally {
        if (active) {
          setLoadedOrganisationId(selectedOrganisationId);
          setIsLoading(false);
        }
      }
    };

    void fetchMembers();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return members;
    }

    return members.filter(
      (member) =>
        member.full_name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query),
    );
  }, [members, search]);

  const activeMembers = members.filter(
    (member) => member.is_active && member.user_is_active,
  ).length;

  const inactiveMembers = members.length - activeMembers;

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setNewRole("REQUESTER");
    setExistingUserId("");
    setAddMode("new");
    setIsAddOpen(false);
  };

  const handleAddMember = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedOrganisationId) {
      setError("Please select an organisation first.");
      return;
    }

    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      if (addMode === "new") {
        await createOrganisationUser(selectedOrganisationId, {
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role: newRole,
        });

        setSuccess("New user added to the organisation successfully.");
      } else {
        await addExistingOrganisationMember(
          selectedOrganisationId,
          existingUserId.trim(),
          newRole,
        );

        setSuccess("Existing user added to the organisation successfully.");
      }

      resetForm();
      await loadMembers();
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRoleChange = async (
    member: OrganisationMember,
    role: MembershipRole,
  ) => {
    if (!selectedOrganisationId || role === member.role) {
      return;
    }

    try {
      setBusyMemberId(member.id);
      setError("");
      setSuccess("");

      await updateOrganisationMember(selectedOrganisationId, member.id, {
        role,
      });

      setSuccess(`${member.full_name}'s role was updated.`);
      await loadMembers();
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setBusyMemberId("");
    }
  };

  const handleStatusChange = async (member: OrganisationMember) => {
    if (!selectedOrganisationId) {
      return;
    }

    const nextStatus = !member.is_active;

    try {
      setBusyMemberId(member.id);
      setError("");
      setSuccess("");

      await updateOrganisationMember(selectedOrganisationId, member.id, {
        is_active: nextStatus,
      });

      setSuccess(
        nextStatus
          ? `${member.full_name}'s membership was activated.`
          : `${member.full_name}'s membership was deactivated.`,
      );

      await loadMembers();
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setBusyMemberId("");
    }
  };

  const canEditMember = (member: OrganisationMember) => {
    if (!canManageMembers) {
      return false;
    }

    if (member.role === "OWNER" && !isOwner) {
      return false;
    }

    return true;
  };

  return (
    <div className="relative isolate space-y-6 pb-8">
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
              Manage organisation members, support responsibilities and
              role-based access from one central workspace.
            </p>

            {selectedOrganisation && (
              <p className="mt-4 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Building2 className="size-4" />
                {selectedOrganisation.name}
              </p>
            )}
          </div>

          <div className="flex size-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/20 bg-gradient-to-br from-primary/20 to-violet-500/10 shadow-xl shadow-primary/10 backdrop-blur-2xl sm:size-32 sm:self-center">
            <Users className="size-12 text-primary sm:size-16" />
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/80 p-4 shadow-sm backdrop-blur-xl">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-rose-800">
              Unable to complete the operation
            </p>
            <p className="mt-1 break-words text-xs leading-relaxed text-rose-700">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100"
            aria-label="Dismiss error"
          >
            <XCircle className="size-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-4 shadow-sm backdrop-blur-xl">
          <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
          <p className="text-sm font-medium text-emerald-800">{success}</p>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto rounded-lg p-1 text-emerald-600 transition hover:bg-emerald-100"
            aria-label="Dismiss success message"
          >
            <XCircle className="size-4" />
          </button>
        </div>
      )}

      {!isLoadingOrganisations && !selectedOrganisationId && (
        <section className="glass-strong glass-border rounded-2xl p-8 text-center">
          <Building2 className="mx-auto size-10 text-muted-foreground" />
          <h2 className="mt-3 font-semibold">No organisation selected</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Select an organisation to manage its members.
          </p>
        </section>
      )}

      {selectedOrganisationId && (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total members",
                value: members.length,
                icon: Users,
                color: "text-blue-600",
                background: "bg-blue-500/10",
              },
              {
                label: "Active memberships",
                value: activeMembers,
                icon: UserCheck,
                color: "text-emerald-600",
                background: "bg-emerald-500/10",
              },
              {
                label: "Inactive memberships",
                value: inactiveMembers,
                icon: UserX,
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
                  <p className="mt-4 text-3xl font-bold tracking-tight">
                    {isWorkspaceLoading ? "—" : stat.value.toLocaleString()}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="glass-strong glass-border overflow-hidden rounded-2xl shadow-lg shadow-primary/5">
            <div className="flex flex-col gap-4 border-b border-white/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <h2 className="flex items-center gap-2 font-semibold">
                  <UsersRound className="size-5 text-primary" />
                  Organisation Directory
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  View and manage people who belong to this organisation.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void loadMembers()}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-background/50 px-3 py-2.5 text-xs font-semibold transition hover:bg-background disabled:opacity-50"
                >
                  <RefreshCw
                    className={`size-4 ${isLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>

                {canManageMembers && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setIsAddOpen((open) => !open);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    <UserPlus className="size-4" />
                    Add member
                  </button>
                )}
              </div>
            </div>

            {isAddOpen && canManageMembers && (
              <form
                onSubmit={handleAddMember}
                className="border-b border-white/50 bg-primary/[0.03] p-5 sm:p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold">Add organisation member</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Create a new account or add an existing user.
                    </p>
                  </div>

                  <div className="flex rounded-xl border border-border/70 bg-background/60 p-1">
                    <button
                      type="button"
                      onClick={() => setAddMode("new")}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        addMode === "new"
                          ? "bg-primary text-primary-foreground shadow"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      New user
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddMode("existing")}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        addMode === "existing"
                          ? "bg-primary text-primary-foreground shadow"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Existing user
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {addMode === "new" ? (
                    <>
                      <label className="space-y-1.5 text-xs font-semibold">
                        Full name
                        <input
                          required
                          minLength={2}
                          maxLength={150}
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          placeholder="Enter full name"
                          className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                      </label>

                      <label className="space-y-1.5 text-xs font-semibold">
                        Email address
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="user@example.com"
                          className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                      </label>

                      <label className="space-y-1.5 text-xs font-semibold">
                        Temporary password
                        <input
                          required
                          type="password"
                          minLength={8}
                          maxLength={128}
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder="At least 8 characters"
                          className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                      </label>
                    </>
                  ) : (
                    <label className="space-y-1.5 text-xs font-semibold sm:col-span-2">
                      Existing user ID
                      <input
                        required
                        value={existingUserId}
                        onChange={(event) =>
                          setExistingUserId(event.target.value)
                        }
                        placeholder="Paste the user's UUID"
                        className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                      <span className="block font-normal text-muted-foreground">
                        Enter the UUID of an existing ResolveIQ user who is not
                        already a member of this organisation.
                      </span>
                    </label>
                  )}

                  <label className="space-y-1.5 text-xs font-semibold">
                    Organisation role
                    <select
                      value={newRole}
                      onChange={(event) =>
                        setNewRole(event.target.value as MembershipRole)
                      }
                      className="w-full rounded-xl border border-border/70 bg-background/70 px-3 py-3 text-sm font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                    >
                      {isOwner && <option value="OWNER">Owner</option>}
                      <option value="ADMIN">Admin</option>
                      <option value="AGENT">Agent</option>
                      <option value="REQUESTER">Requester</option>
                    </select>
                  </label>
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isSaving}
                    className="rounded-xl border border-border/70 px-4 py-2.5 text-xs font-semibold transition hover:bg-background disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving ? (
                      <RefreshCw className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                    {isSaving ? "Adding member..." : "Add member"}
                  </button>
                </div>
              </form>
            )}

            {!isWorkspaceLoading && !canManageMembers && membership && (
              <div className="m-5 flex items-start gap-3 rounded-xl border border-amber-200/70 bg-amber-50/70 p-4">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    Read-only access
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-700">
                    Your organisation role is {getRoleLabel(membership.role)}.
                    Only Owners and Admins can view the complete directory and
                    manage organisation memberships.
                  </p>
                </div>
              </div>
            )}

            {canManageMembers && (
              <div className="border-b border-white/50 p-4 sm:px-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name, email or role..."
                    className="w-full rounded-xl border border-border/70 bg-background/60 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
              </div>
            )}

            {isWorkspaceLoading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-muted-foreground">
                <RefreshCw className="size-5 animate-spin text-primary" />
                Loading organisation members...
              </div>
            ) : canManageMembers && filteredMembers.length === 0 ? (
              <div className="p-12 text-center">
                <Users className="mx-auto size-10 text-muted-foreground/50" />
                <h3 className="mt-4 font-semibold">
                  {members.length === 0
                    ? "No organisation members found"
                    : "No matching members"}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {members.length === 0
                    ? "Add a user to start building your organisation directory."
                    : "Try a different name, email address or role."}
                </p>
              </div>
            ) : canManageMembers ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead>
                    <tr className="border-b border-white/50 bg-background/30 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <th className="px-6 py-4 font-semibold">Member</th>
                      <th className="px-4 py-4 font-semibold">Role</th>
                      <th className="px-4 py-4 font-semibold">User status</th>
                      <th className="px-4 py-4 font-semibold">
                        Membership status
                      </th>
                      <th className="px-6 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMembers.map((member) => {
                      const editable = canEditMember(member);
                      const busy = busyMemberId === member.id;

                      return (
                        <tr
                          key={member.id}
                          className="border-b border-white/40 transition hover:bg-primary/[0.025]"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-violet-500/10 text-primary">
                                <UserRound className="size-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold">
                                  {member.full_name}
                                </p>
                                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                  <Mail className="size-3 shrink-0" />
                                  {member.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${getRoleBadge(member.role)}`}
                            >
                              {getRoleLabel(member.role)}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                member.user_is_active
                                  ? "text-emerald-700"
                                  : "text-rose-600"
                              }`}
                            >
                              <span
                                className={`size-2 rounded-full ${
                                  member.user_is_active
                                    ? "bg-emerald-500"
                                    : "bg-rose-500"
                                }`}
                              />
                              {member.user_is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                member.is_active
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              <span
                                className={`size-2 rounded-full ${
                                  member.is_active
                                    ? "bg-emerald-500"
                                    : "bg-amber-500"
                                }`}
                              />
                              {member.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <select
                                aria-label={`Change role for ${member.full_name}`}
                                value={member.role}
                                disabled={!editable || busy}
                                onChange={(event) =>
                                  void handleRoleChange(
                                    member,
                                    event.target.value as MembershipRole,
                                  )
                                }
                                className="max-w-28 rounded-lg border border-border/70 bg-background/60 px-2 py-2 text-xs font-medium outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {member.role === "OWNER" && (
                                  <option value="OWNER">Owner</option>
                                )}
                                {isOwner && member.role !== "OWNER" && (
                                  <option value="OWNER">Owner</option>
                                )}
                                <option value="ADMIN">Admin</option>
                                <option value="AGENT">Agent</option>
                                <option value="REQUESTER">Requester</option>
                              </select>

                              <button
                                type="button"
                                disabled={!editable || busy}
                                onClick={() => void handleStatusChange(member)}
                                title={
                                  member.is_active
                                    ? "Deactivate membership"
                                    : "Activate membership"
                                }
                                className={`rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                  member.is_active
                                    ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                              >
                                {busy ? (
                                  <RefreshCw className="size-4 animate-spin" />
                                ) : member.is_active ? (
                                  <UserX className="size-4" />
                                ) : (
                                  <UserCheck className="size-4" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}

            {canManageMembers && members.length > 0 && (
              <div className="border-t border-white/50 px-5 py-3 sm:px-6">
                <p className="text-xs text-muted-foreground">
                  Showing {filteredMembers.length} of {members.length} members
                </p>
              </div>
            )}
          </section>
        </>
      )}

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h2 className="font-semibold">Role-Based Access Control</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The four organisation roles supported by ResolveIQ.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {roleDetails.map((role) => {
            const Icon = role.icon;

            return (
              <div
                key={role.role}
                className="glass glass-border rounded-xl p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className={`mb-3 flex size-10 items-center justify-center rounded-xl ${role.background} ${role.color}`}
                >
                  <Icon className="size-5" />
                </div>
                <h3 className="font-semibold">{role.title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {role.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass-strong glass-border rounded-2xl p-6 shadow-lg shadow-primary/5">
        <div className="flex flex-col items-center py-5 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-lg shadow-primary/10">
            <Building2 className="size-7" />
          </div>

          <h2 className="text-lg font-semibold">
            Organisation People Workspace
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Manage organisation access and keep your support team organised
            through one central directory.
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <CheckCircle2 className="size-3.5" />
            Connected to ResolveIQ backend
          </div>
        </div>
      </section>
    </div>
  );
}
