import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { useOrganisation } from "@/contexts/use-organisation";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences,
  type NotificationPreferencesUpdate,
} from "@/services/notifications";

type PreferenceKey = keyof NotificationPreferencesUpdate;

const preferenceOptions: {
  key: PreferenceKey;
  title: string;
  description: string;
}[] = [
  {
    key: "ticket_assignments",
    title: "Ticket assignments",
    description: "Receive notifications when a ticket is assigned to you.",
  },
  {
    key: "ticket_status_changes",
    title: "Ticket status changes",
    description: "Receive updates when the status of a ticket changes.",
  },
  {
    key: "ticket_comments",
    title: "Ticket comments and replies",
    description: "Receive notifications when comments or replies are added.",
  },
  {
    key: "sla_alerts",
    title: "SLA alerts",
    description:
      "Receive alerts when a ticket is at risk of or has breached its SLA.",
  },
];

export function NotificationPreferencesSection() {
  const { selectedOrganisationId } = useOrganisation();

  const [preferences, setPreferences] =
    useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadPreferences = useCallback(async () => {
    if (!selectedOrganisationId) {
      setPreferences(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await getNotificationPreferences(selectedOrganisationId);
      setPreferences(result);
    } catch {
      setPreferences(null);
      setError("Unable to load notification preferences. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [selectedOrganisationId]);

  useEffect(() => {
    let cancelled = false;

    async function fetchPreferences() {
      if (!selectedOrganisationId) {
        setPreferences(null);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setPreferences(null);
      setError(null);
      setSuccess(null);

      try {
        const result = await getNotificationPreferences(selectedOrganisationId);

        if (!cancelled) {
          setPreferences(result);
        }
      } catch {
        if (!cancelled) {
          setPreferences(null);
          setError(
            "Unable to load notification preferences. Please try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchPreferences();

    return () => {
      cancelled = true;
    };
  }, [selectedOrganisationId]);

  async function handleToggle(key: PreferenceKey, enabled: boolean) {
    if (!selectedOrganisationId || !preferences || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updates: NotificationPreferencesUpdate = {
        [key]: enabled,
      };

      const updatedPreferences = await updateNotificationPreferences(
        selectedOrganisationId,
        updates,
      );

      setPreferences(updatedPreferences);
      setSuccess("Your notification preferences have been saved.");
    } catch {
      setError("Unable to save your preference. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      id="notifications"
      className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-orange-500/10 blur-3xl" />

      <div className="relative">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="size-5 text-orange-500" />
              <h2 className="text-xl font-semibold tracking-tight">
                Notification Preferences
              </h2>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Choose which operational notifications you want to receive. These
              preferences apply to your membership in the selected organisation.
            </p>
          </div>

          {!loading && selectedOrganisationId && (
            <button
              type="button"
              onClick={() => void loadPreferences()}
              disabled={saving}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className="size-4" />
              Refresh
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

        {!selectedOrganisationId ? (
          <div className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-background/30 p-5 text-center">
            <ShieldCheck className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Select an organisation to manage your notification preferences.
            </p>
          </div>
        ) : loading ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-muted-foreground">
            <LoaderCircle className="size-8 animate-spin text-primary" />
            <p className="text-sm">Loading notification preferences...</p>
          </div>
        ) : !preferences ? (
          <div className="flex min-h-36 flex-col items-center justify-center gap-3 text-center">
            <AlertCircle className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Your notification preferences could not be displayed.
            </p>
            <button
              type="button"
              onClick={() => void loadPreferences()}
              className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/15"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {preferenceOptions.map((option) => {
              const enabled = preferences[option.key];

              return (
                <div
                  key={option.key}
                  className="flex items-center justify-between gap-5 rounded-xl border border-white/10 bg-background/30 p-4 backdrop-blur-xl transition-colors hover:bg-background/45"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold">{option.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {option.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={option.title}
                    disabled={saving}
                    onClick={() => void handleToggle(option.key, !enabled)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 ${
                      enabled
                        ? "border-primary bg-primary"
                        : "border-white/20 bg-muted"
                    }`}
                  >
                    <span
                      className={`inline-block size-5 rounded-full bg-white shadow-md transition-transform ${
                        enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            <p className="pt-2 text-xs text-muted-foreground">
              Changes are saved to your account automatically. Notification
              preferences are separate for each organisation.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
