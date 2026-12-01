import { useEffect, useState, type FormEvent } from "react";

import {
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Building2,
  Bell,
  UserRound,
  Sparkles,
  MonitorCog,
  Mail,
  CalendarDays,
  Save,
  X,
  Pencil,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import { api } from "@/services/api";
import type { CurrentUser } from "@/services/auth";

import { OrganisationSettingsSection } from "@/components/organisation-settings-section";
import { ApplicationPreferencesSection } from "@/components/application-preferences-section";
import { SystemConfigurationSection } from "@/components/system-configuration-section";
import { SecurityAccessSection } from "@/components/security-access-section";
import { NotificationPreferencesSection } from "@/components/notification-preferences-section";

const settingsSections = [
  {
    title: "Application Preferences",
    description:
      "Manage interface preferences and application-wide configuration.",
    icon: SlidersHorizontal,
    color: "text-blue-500",
    gradient: "from-blue-500/15 to-cyan-500/5",
    target: "application-preferences",
  },
  {
    title: "Security & Access",
    description:
      "Explore authentication, access control and security configuration.",
    icon: ShieldCheck,
    color: "text-emerald-500",
    gradient: "from-emerald-500/15 to-teal-500/5",
    target: "security-access",
  },
  {
    title: "Organisation",
    description:
      "Manage organisation information, teams and membership settings.",
    icon: Building2,
    color: "text-violet-500",
    gradient: "from-violet-500/15 to-purple-500/5",
    target: "organisation-settings",
  },
  {
    title: "Notifications",
    description: "Configure notification preferences and operational alerts.",
    icon: Bell,
    color: "text-orange-500",
    gradient: "from-orange-500/15 to-amber-500/5",
    target: "notifications",
  },
  {
    title: "User Profile",
    description: "Review account information and personal profile preferences.",
    icon: UserRound,
    color: "text-pink-500",
    gradient: "from-pink-500/15 to-rose-500/5",
    target: "user-profile",
  },
  {
    title: "System Configuration",
    description:
      "Review application infrastructure and system-level configuration.",
    icon: MonitorCog,
    color: "text-cyan-500",
    gradient: "from-cyan-500/15 to-blue-500/5",
    target: "system-configuration",
  },
];

export function SettingsPage() {
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadProfile() {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await api.get<CurrentUser>("/users/me");

      setProfile(response.data);
      setFullName(response.data.full_name);
    } catch {
      setError("Unable to load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchProfile() {
      try {
        const response = await api.get<CurrentUser>("/users/me");

        if (!cancelled) {
          setProfile(response.data);
          setFullName(response.data.full_name);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load your profile. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = fullName.trim();

    if (trimmedName.length < 2) {
      setError("Your name must contain at least 2 characters.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await api.patch<CurrentUser>("/users/me", {
        full_name: trimmedName,
      });

      setProfile(response.data);
      setFullName(response.data.full_name);
      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch {
      setError("Unable to update your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setFullName(profile?.full_name ?? "");
    setEditing(false);
    setError(null);
    setSuccess(null);
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function scrollToSection(target: string) {
    document
      .getElementById(target)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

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
            <button
              key={section.title}
              type="button"
              onClick={() => scrollToSection(section.target)}
              className="glass glass-hover glass-border group relative w-full overflow-hidden rounded-2xl p-5 text-left shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
            </button>
          );
        })}
      </section>

      <div id="application-preferences">
        <ApplicationPreferencesSection />
      </div>

      <div id="security-access">
        <SecurityAccessSection />
      </div>

      <div id="organisation-settings">
        <OrganisationSettingsSection />
      </div>

      <NotificationPreferencesSection />

      <section
        id="user-profile"
        className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <UserRound className="size-5 text-primary" />
                <h2 className="text-xl font-semibold tracking-tight">
                  User Profile
                </h2>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                View and update your personal account information.
              </p>
            </div>

            {!loading && profile && !editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setError(null);
                  setSuccess(null);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary backdrop-blur-xl transition-colors hover:bg-primary/15"
              >
                <Pencil className="size-4" />
                Edit profile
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

          {loading ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-muted-foreground">
              <LoaderCircle className="size-8 animate-spin text-primary" />
              <p className="text-sm">Loading your profile...</p>
            </div>
          ) : !profile ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-center">
              <AlertCircle className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Your profile could not be displayed.
              </p>
              <button
                type="button"
                onClick={() => void loadProfile()}
                className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/15"
              >
                <RefreshCw className="size-4" />
                Try again
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <div className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl sm:flex-row sm:items-center">
                <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/20 to-violet-500/10 text-2xl font-bold text-primary shadow-lg shadow-primary/10">
                  {profile.full_name.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-semibold">
                    {profile.full_name}
                  </h3>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {profile.email}
                  </p>
                  <div className="mt-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                        profile.is_active
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-destructive/20 bg-destructive/10 text-destructive"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          profile.is_active
                            ? "bg-emerald-500"
                            : "bg-destructive"
                        }`}
                      />
                      {profile.is_active
                        ? "Active account"
                        : "Inactive account"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="profile-full-name"
                    className="text-sm font-medium"
                  >
                    Full name
                  </label>

                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="profile-full-name"
                      type="text"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      disabled={!editing || saving}
                      minLength={2}
                      maxLength={150}
                      required
                      className="w-full rounded-xl border border-white/10 bg-background/50 py-3 pl-10 pr-4 text-sm outline-none backdrop-blur-xl transition-colors placeholder:text-muted-foreground focus:border-primary/50 focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-70"
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="profile-email"
                    className="text-sm font-medium"
                  >
                    Email address
                  </label>

                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="profile-email"
                      type="email"
                      value={profile.email}
                      readOnly
                      className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-background/30 py-3 pl-10 pr-4 text-sm text-muted-foreground outline-none backdrop-blur-xl"
                    />
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Email address cannot currently be changed here.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-background/30 p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <CalendarDays className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Account created
                    </p>
                    <p className="mt-1 truncate text-sm font-medium">
                      {formatDate(profile.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-background/30 p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ShieldCheck className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Email verification
                    </p>
                    <p className="mt-1 truncate text-sm font-medium">
                      {profile.email_verified_at
                        ? `Verified on ${formatDate(profile.email_verified_at)}`
                        : "Not verified"}
                    </p>
                  </div>
                </div>
              </div>

              {editing && (
                <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-background/40 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-background/70 disabled:opacity-50"
                  >
                    <X className="size-4" />
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || fullName.trim().length < 2}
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
          )}
        </div>
      </section>

      <div id="system-configuration">
        <SystemConfigurationSection />
      </div>
    </div>
  );
}
