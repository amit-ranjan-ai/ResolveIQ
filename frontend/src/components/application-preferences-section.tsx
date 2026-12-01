import { useEffect, useState } from "react";
import {
  Monitor,
  Sun,
  Moon,
  Laptop,
  SlidersHorizontal,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";

import { useTheme } from "@/contexts/use-theme";

type Density = "comfortable" | "compact";

const DENSITY_STORAGE_KEY = "resolveiq-density";

const themeOptions = [
  {
    value: "light" as const,
    label: "Light",
    description: "Bright, clean appearance",
    icon: Sun,
  },
  {
    value: "dark" as const,
    label: "Dark",
    description: "Comfortable in low light",
    icon: Moon,
  },
  {
    value: "system" as const,
    label: "System",
    description: "Follow your device settings",
    icon: Laptop,
  },
];

function getInitialDensity(): Density {
  try {
    const saved = localStorage.getItem(DENSITY_STORAGE_KEY);

    if (saved === "compact" || saved === "comfortable") {
      return saved;
    }
  } catch {
    // Use the default density if browser storage is unavailable.
  }

  return "comfortable";
}

export function ApplicationPreferencesSection() {
  const { theme, setTheme } = useTheme();
  const [density, setDensity] = useState<Density>(getInitialDensity);

  useEffect(() => {
    document.documentElement.classList.toggle("compact", density === "compact");

    try {
      localStorage.setItem(DENSITY_STORAGE_KEY, density);
    } catch {
      // Density remains active for the current session.
    }
  }, [density]);

  function restoreDefaults() {
    setTheme("system");
    setDensity("comfortable");
  }

  return (
    <section
      id="application-preferences"
      className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="relative space-y-8">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-5 text-primary" />
            <h2 className="text-xl font-semibold tracking-tight">
              Application Preferences
            </h2>
          </div>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Personalise the appearance and layout of your ResolveIQ workspace.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="font-medium">Appearance</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose how ResolveIQ looks on your device.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const selected = theme === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTheme(option.value)}
                  className={`group relative flex flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                    selected
                      ? "border-primary/50 bg-primary/10 shadow-lg shadow-primary/5"
                      : "border-white/10 bg-background/30 hover:border-primary/30 hover:bg-background/50"
                  }`}
                >
                  <div
                    className={`flex size-11 items-center justify-center rounded-xl ${
                      selected
                        ? "bg-primary/15 text-primary"
                        : "bg-muted/70 text-muted-foreground"
                    }`}
                  >
                    <Icon className="size-5" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2 font-semibold">
                      {option.label}

                      {selected && (
                        <CheckCircle2 className="size-4 text-primary" />
                      )}
                    </div>

                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="font-medium">Interface density</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Adjust the spacing of your workspace.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                value: "comfortable" as const,
                label: "Comfortable",
                description: "More space between interface elements",
              },
              {
                value: "compact" as const,
                label: "Compact",
                description: "Less spacing for a denser workspace",
              },
            ].map((option) => {
              const selected = density === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDensity(option.value)}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                    selected
                      ? "border-primary/50 bg-primary/10 shadow-lg shadow-primary/5"
                      : "border-white/10 bg-background/30 hover:border-primary/30 hover:bg-background/50"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${
                      selected
                        ? "bg-primary/15 text-primary"
                        : "bg-muted/70 text-muted-foreground"
                    }`}
                  >
                    <Monitor className="size-5" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold">
                      {option.label}

                      {selected && (
                        <CheckCircle2 className="size-4 text-primary" />
                      )}
                    </div>

                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-medium">Restore defaults</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Reset appearance to System and density to Comfortable.
            </p>
          </div>

          <button
            type="button"
            onClick={restoreDefaults}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-background/40 px-4 py-2.5 text-sm font-medium backdrop-blur-xl transition-colors hover:bg-background/70"
          >
            <RotateCcw className="size-4" />
            Restore defaults
          </button>
        </div>
      </div>
    </section>
  );
}
