import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Server,
  ShieldCheck,
  Clock3,
  Globe,
} from "lucide-react";

import { api } from "@/services/api";

interface SystemStatus {
  status: string;
  version: string;
  message: string;
}

interface SystemStatusResult {
  status: SystemStatus | null;
  error: string | null;
  lastChecked: Date;
}

const STATUS_ERROR =
  "Unable to connect to the ResolveIQ API. Check the backend service and try again.";

export function SystemConfigurationSection() {
  const [result, setResult] = useState<SystemStatusResult | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loading = result === null;

  useEffect(() => {
    const controller = new AbortController();
    let isCurrent = true;

    const checkSystemStatus = async () => {
      try {
        const response = await api.get<SystemStatus>("/status", {
          signal: controller.signal,
        });

        if (!isCurrent) {
          return;
        }

        setResult({
          status: response.data,
          error: null,
          lastChecked: new Date(),
        });
      } catch {
        if (!isCurrent || controller.signal.aborted) {
          return;
        }

        setResult({
          status: null,
          error: STATUS_ERROR,
          lastChecked: new Date(),
        });
      }
    };

    void checkSystemStatus();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [refreshKey]);

  const refreshStatus = useCallback(() => {
    setResult(null);
    setRefreshKey((current) => current + 1);
  }, []);

  const systemStatus = result?.status ?? null;
  const error = result?.error ?? null;
  const lastChecked = result?.lastChecked ?? null;

  const isHealthy = systemStatus?.status?.toLowerCase() === "healthy";

  return (
    <section
      id="system-configuration"
      className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="relative space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Server className="size-5 text-primary" />
              <h2 className="text-xl font-semibold tracking-tight">
                Centralised Configuration
              </h2>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Monitor your ResolveIQ application and backend service.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshStatus}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            Refresh status
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Activity className="size-5" />
              </div>

              {loading ? (
                <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    isHealthy
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-destructive/20 bg-destructive/10 text-destructive"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      isHealthy ? "bg-emerald-500" : "bg-destructive"
                    }`}
                  />
                  {isHealthy ? "Healthy" : "Unavailable"}
                </span>
              )}
            </div>

            <h3 className="mt-4 font-semibold">Backend API</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading
                ? "Checking backend connection..."
                : (systemStatus?.message ?? "Backend connection unavailable")}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
            <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
              <Globe className="size-5" />
            </div>

            <h3 className="mt-4 font-semibold">API Version</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading
                ? "Retrieving version..."
                : (systemStatus?.version ?? "Not available")}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <ShieldCheck className="size-5" />
            </div>

            <h3 className="mt-4 font-semibold">Application Security</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Authenticated API requests use session access tokens.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-background/30 p-5 backdrop-blur-xl">
            <div className="flex size-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500">
              <Clock3 className="size-5" />
            </div>

            <h3 className="mt-4 font-semibold">Last Status Check</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {lastChecked ? lastChecked.toLocaleString() : "Not checked yet"}
            </p>
          </div>
        </div>

        {!loading && !error && isHealthy && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="size-5 shrink-0" />
            ResolveIQ backend is responding successfully.
          </div>
        )}
      </div>
    </section>
  );
}
