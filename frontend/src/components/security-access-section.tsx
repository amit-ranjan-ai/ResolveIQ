import { useEffect, useState } from "react";
import {
  ShieldCheck,
  LockKeyhole,
  UserRound,
  Building2,
  LogOut,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Shield,
} from "lucide-react";

import { useAuth } from "@/contexts/use-auth";
import { useOrganisation } from "@/contexts/use-organisation";
import {
  getMyOrganisationMembership,
  type OrganisationMembership,
  type MembershipRole,
} from "@/services/organisation-memberships";
import { getAccessToken } from "@/services/auth";

const roleDescriptions: Record<MembershipRole, string> = {
  OWNER: "Full organisation control, including administrative management.",
  ADMIN: "Organisation administration and user and team management.",
  AGENT: "Operational access to assigned tickets and support workflows.",
  REQUESTER: "Access to submit and track your own support requests.",
};

export function SecurityAccessSection() {
  const { user, isAuthenticated, logout } = useAuth();

  const { organisations, selectedOrganisationId, isLoadingOrganisations } =
    useOrganisation();

  const [membership, setMembership] = useState<OrganisationMembership | null>(
    null,
  );
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [membershipError, setMembershipError] = useState<string | null>(null);

  const hasSession = isAuthenticated && Boolean(getAccessToken());

  const selectedOrganisation = organisations.find(
    (organisation) => organisation.id === selectedOrganisationId,
  );

  useEffect(() => {
    let active = true;

    async function loadMembership() {
      if (!selectedOrganisationId || !hasSession) {
        setMembership(null);
        setMembershipError(null);
        return;
      }

      setMembershipLoading(true);
      setMembershipError(null);

      try {
        const result = await getMyOrganisationMembership(
          selectedOrganisationId,
        );

        if (active) {
          setMembership(result);
        }
      } catch {
        if (active) {
          setMembership(null);
          setMembershipError(
            "Unable to retrieve your organisation access information.",
          );
        }
      } finally {
        if (active) {
          setMembershipLoading(false);
        }
      }
    }

    void loadMembership();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId, hasSession]);

  const role = membership?.role;

  return (
    <section
      id="security-access"
      className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <h2 className="text-xl font-semibold tracking-tight">
              Security &amp; Access
            </h2>
          </div>

          <p className="mt-1 text-sm text-muted-foreground">
            Review your authenticated session, account security and organisation
            permissions.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <LockKeyhole className="size-5" />
              </div>

              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  hasSession
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-destructive/20 bg-destructive/10 text-destructive"
                }`}
              >
                {hasSession ? "Authenticated" : "Signed out"}
              </span>
            </div>

            <h3 className="mt-4 font-semibold">Session status</h3>

            <p className="mt-1 text-sm text-muted-foreground">
              {hasSession
                ? "Your current session has an access token."
                : "No active authenticated session was detected."}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound className="size-5" />
            </div>

            <h3 className="mt-4 font-semibold">Account security</h3>

            <p className="mt-1 text-sm text-muted-foreground">
              {user?.is_active
                ? "Your account is active."
                : user
                  ? "Your account is inactive."
                  : "Account information is unavailable."}
            </p>

            {user?.email && (
              <p className="mt-2 break-all text-xs text-muted-foreground">
                {user.email}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Building2 className="size-5 text-primary" />
            <h3 className="font-semibold">Organisation access</h3>
          </div>

          {isLoadingOrganisations || membershipLoading ? (
            <div className="mt-5 flex items-center gap-3 text-sm text-muted-foreground">
              <LoaderCircle className="size-5 animate-spin text-primary" />
              Loading organisation permissions...
            </div>
          ) : membershipError ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{membershipError}</p>
            </div>
          ) : !selectedOrganisationId ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No organisation is currently selected.
            </p>
          ) : membership ? (
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Selected organisation
                </p>
                <p className="mt-1 font-medium">
                  {selectedOrganisation?.name ?? "Current organisation"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {membership.role}
                </span>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    membership.is_active
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-destructive/20 bg-destructive/10 text-destructive"
                  }`}
                >
                  {membership.is_active
                    ? "Active membership"
                    : "Inactive membership"}
                </span>
              </div>

              <p className="text-sm leading-6 text-muted-foreground">
                {role
                  ? roleDescriptions[role]
                  : "Your organisation role is unavailable."}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Organisation membership information is unavailable.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Shield className="size-5 text-primary" />
            <h3 className="font-semibold">Access control</h3>
          </div>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            ResolveIQ uses authenticated API requests and organisation-based
            roles. Your permissions are enforced by the backend.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(
              Object.entries(roleDescriptions) as [MembershipRole, string][]
            ).map(([roleName, description]) => (
              <div
                key={roleName}
                className={`rounded-xl border p-3 ${
                  role === roleName && membership?.is_active
                    ? "border-primary/30 bg-primary/5"
                    : "border-white/10 bg-background/20"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{roleName}</span>

                  {role === roleName && membership?.is_active && (
                    <CheckCircle2 className="size-4 text-primary" />
                  )}
                </div>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-medium">Session management</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign out and clear your current session from this browser.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            disabled={!hasSession}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      </div>
    </section>
  );
}
