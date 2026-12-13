import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  Building2,
  CheckCircle2,
  LoaderCircle,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";

import { useOrganisation } from "@/contexts/use-organisation";

import {
  getMyOrganisationMembership,
  type OrganisationMembership,
} from "@/services/organisation-memberships";

import {
  getOrganisationSettings,
  updateOrganisationSettings,
  type OrganisationSettings,
  type OrganisationStatus,
} from "@/services/organisation-settings";

function getErrorMessage(error: unknown): string {
  const apiError = error as {
    response?: {
      status?: number;
      data?: {
        detail?: string | { msg?: string }[];
      };
    };
    message?: string;
  };

  const status = apiError.response?.status;
  const detail = apiError.response?.data?.detail;

  if (status === 409) {
    return "This organisation slug is already in use. Please choose another one.";
  }

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg ?? "Invalid input").join(", ");
  }

  return apiError.message || "Something went wrong. Please try again.";
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function OrganisationSettingsSection() {
  const {
    selectedOrganisationId,
    isLoadingOrganisations,
    refreshOrganisations,
  } = useOrganisation();

  const [organisation, setOrganisation] = useState<OrganisationSettings | null>(
    null,
  );

  const [membership, setMembership] = useState<OrganisationMembership | null>(
    null,
  );

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<OrganisationStatus>("ACTIVE");

  const [loading, setLoading] = useState(true);
  const [loadedOrganisationId, setLoadedOrganisationId] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const requestIdRef = useRef(0);

  const isWorkspaceLoading =
    isLoadingOrganisations ||
    (Boolean(selectedOrganisationId) &&
      (loading || loadedOrganisationId !== selectedOrganisationId));

  const canManage =
    membership?.role === "OWNER" || membership?.role === "ADMIN";

  const loadWorkspace = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!selectedOrganisationId) {
      setOrganisation(null);
      setMembership(null);
      setLoading(false);
      setEditing(false);
      setError("");
      setSuccess("");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setEditing(false);

    try {
      const [organisationData, membershipData] = await Promise.all([
        getOrganisationSettings(selectedOrganisationId),
        getMyOrganisationMembership(selectedOrganisationId),
      ]);

      if (requestId !== requestIdRef.current) return;

      setOrganisation(organisationData);
      setMembership(membershipData);

      setName(organisationData.name);
      setSlug(organisationData.slug);
      setEmail(organisationData.email ?? "");
      setStatus(organisationData.status);

      setLoadedOrganisationId(selectedOrganisationId);
    } catch (loadError) {
      if (requestId !== requestIdRef.current) return;

      setOrganisation(null);
      setMembership(null);
      setError(getErrorMessage(loadError));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [selectedOrganisationId]);

  useEffect(() => {
    if (!selectedOrganisationId) {
      return;
    }

    let active = true;

    // Invalidate any previous manual workspace request.
    requestIdRef.current += 1;

    const fetchWorkspace = async () => {
      try {
        const [organisationData, membershipData] = await Promise.all([
          getOrganisationSettings(selectedOrganisationId),
          getMyOrganisationMembership(selectedOrganisationId),
        ]);

        if (!active) return;

        setOrganisation(organisationData);
        setMembership(membershipData);

        setName(organisationData.name);
        setSlug(organisationData.slug);
        setEmail(organisationData.email ?? "");
        setStatus(organisationData.status);

        setError("");
        setSuccess("");
        setEditing(false);
      } catch (loadError) {
        if (!active) return;

        setOrganisation(null);
        setMembership(null);
        setError(getErrorMessage(loadError));
      } finally {
        if (active) {
          setLoadedOrganisationId(selectedOrganisationId);
          setLoading(false);
        }
      }
    };

    void fetchWorkspace();

    return () => {
      active = false;
      requestIdRef.current += 1;
    };
  }, [selectedOrganisationId]);

  function startEditing() {
    if (!organisation || !canManage) return;

    setName(organisation.name);
    setSlug(organisation.slug);
    setEmail(organisation.email ?? "");
    setStatus(organisation.status);

    setEditing(true);
    setError("");
    setSuccess("");
  }

  function cancelEditing() {
    if (organisation) {
      setName(organisation.name);
      setSlug(organisation.slug);
      setEmail(organisation.email ?? "");
      setStatus(organisation.status);
    }

    setEditing(false);
    setError("");
    setSuccess("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!organisation || !selectedOrganisationId || !canManage) return;

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim().toLowerCase();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2 || trimmedName.length > 150) {
      setError("Organisation name must contain between 2 and 150 characters.");
      return;
    }

    if (trimmedSlug.length < 2 || trimmedSlug.length > 100) {
      setError("Organisation slug must contain between 2 and 100 characters.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updatedOrganisation = await updateOrganisationSettings(
        selectedOrganisationId,
        {
          name: trimmedName,
          slug: trimmedSlug,
          email: trimmedEmail || null,
          status,
        },
      );

      setOrganisation(updatedOrganisation);

      setName(updatedOrganisation.name);
      setSlug(updatedOrganisation.slug);
      setEmail(updatedOrganisation.email ?? "");
      setStatus(updatedOrganisation.status);

      setEditing(false);

      await refreshOrganisations();

      setSuccess("Organisation settings have been updated successfully.");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (isWorkspaceLoading) {
    return (
      <section
        id="organisation-settings"
        className="glass-strong glass-border rounded-2xl p-8"
      >
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-muted-foreground">
          <LoaderCircle className="size-8 animate-spin text-primary" />
          <p className="text-sm">Loading organisation settings...</p>
        </div>
      </section>
    );
  }

  if (!selectedOrganisationId) {
    return (
      <section
        id="organisation-settings"
        className="glass-strong glass-border rounded-2xl p-8 text-center"
      >
        <Building2 className="mx-auto size-10 text-muted-foreground" />
        <h2 className="mt-3 font-semibold">No organisation selected</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Select an organisation to view its settings.
        </p>
      </section>
    );
  }

  if (!organisation || !membership) {
    return (
      <section
        id="organisation-settings"
        className="glass-strong glass-border rounded-2xl p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />

          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">
              Unable to load organisation settings
            </h2>

            <p className="mt-2 break-words text-sm text-muted-foreground">
              {error || "Organisation information could not be loaded."}
            </p>

            <button
              type="button"
              onClick={() => void loadWorkspace()}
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
    <section
      id="organisation-settings"
      className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="size-5 text-primary" />
              <h2 className="text-xl font-semibold tracking-tight">
                Organisation Settings
              </h2>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              View and manage your organisation information.
            </p>
          </div>

          {canManage && !editing && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary backdrop-blur-xl transition-colors hover:bg-primary/15"
            >
              <Pencil className="size-4" />
              Edit organisation
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl sm:flex-row sm:items-center">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/20 to-violet-500/10 text-primary shadow-lg shadow-primary/10">
            <Building2 className="size-7" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-semibold">
              {organisation.name}
            </h3>

            <p className="mt-1 truncate text-sm text-muted-foreground">
              {organisation.slug}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  organisation.status === "ACTIVE"
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : organisation.status === "SUSPENDED"
                      ? "border-destructive/20 bg-destructive/10 text-destructive"
                      : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                {organisation.status}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <ShieldCheck className="size-3.5" />
                Your role: {membership.role}
              </span>
            </div>
          </div>
        </div>

        {!canManage && (
          <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-400">
            Your {membership.role} role has read-only access to organisation
            settings. Contact an Owner or Admin if you need to make changes.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="organisation-name"
                className="text-sm font-medium"
              >
                Organisation name
              </label>

              <input
                id="organisation-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={!editing || saving}
                minLength={2}
                maxLength={150}
                required
                className="w-full rounded-xl border border-white/10 bg-background/50 px-4 py-3 text-sm outline-none backdrop-blur-xl transition-colors focus:border-primary/50 focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-70"
                placeholder="Enter organisation name"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="organisation-slug"
                className="text-sm font-medium"
              >
                Organisation slug
              </label>

              <input
                id="organisation-slug"
                type="text"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                disabled={!editing || saving}
                minLength={2}
                maxLength={100}
                required
                className="w-full rounded-xl border border-white/10 bg-background/50 px-4 py-3 text-sm outline-none backdrop-blur-xl transition-colors focus:border-primary/50 focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-70"
                placeholder="organisation-slug"
              />

              <p className="text-xs text-muted-foreground">
                Must be unique across organisations.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="organisation-email"
                className="text-sm font-medium"
              >
                Organisation email
              </label>

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="organisation-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={!editing || saving}
                  maxLength={255}
                  className="w-full rounded-xl border border-white/10 bg-background/50 py-3 pl-10 pr-4 text-sm outline-none backdrop-blur-xl transition-colors focus:border-primary/50 focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-70"
                  placeholder="organisation@example.com"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Optional contact email address.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="organisation-status"
                className="text-sm font-medium"
              >
                Organisation status
              </label>

              <select
                id="organisation-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as OrganisationStatus)
                }
                disabled={!editing || saving}
                className="w-full rounded-xl border border-white/10 bg-background/50 px-4 py-3 text-sm outline-none backdrop-blur-xl transition-colors focus:border-primary/50 focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-background/30 p-4">
              <p className="text-xs text-muted-foreground">
                Organisation created
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatDate(organisation.created_at)}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-background/30 p-4">
              <p className="text-xs text-muted-foreground">Last updated</p>
              <p className="mt-1 text-sm font-medium">
                {formatDate(organisation.updated_at)}
              </p>
            </div>
          </div>

          {editing && canManage && (
            <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={cancelEditing}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-background/40 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-background/70 disabled:opacity-50"
              >
                <X className="size-4" />
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  saving || name.trim().length < 2 || slug.trim().length < 2
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}

                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
