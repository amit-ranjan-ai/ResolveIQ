import { AlertCircle, RefreshCw, Sparkles } from "lucide-react";

interface PageErrorProps {
  message?: string;
  onRetry?: () => void;
}

export function PageError({
  message = "Something went wrong while loading this page.",
  onRetry,
}: PageErrorProps) {
  return (
    <div
      className="relative isolate flex min-h-[320px] items-center justify-center overflow-hidden rounded-3xl p-4"
      role="alert"
    >
      {/* Ambient background */}
      <div className="pointer-events-none absolute -left-16 top-0 -z-10 size-56 rounded-full bg-red-500/10 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 -z-10 size-56 rounded-full bg-violet-500/10 blur-[90px]" />

      <div className="glass-strong glass-border relative w-full max-w-lg overflow-hidden rounded-3xl p-7 text-center shadow-xl shadow-primary/5 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-destructive/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative">
          <div className="relative mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl border border-destructive/15 bg-destructive/10 text-destructive shadow-lg shadow-destructive/5">
            <AlertCircle className="size-8" />

            <span className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-lg border border-white/20 bg-background text-muted-foreground shadow-md">
              <Sparkles className="size-3.5" />
            </span>
          </div>

          <h2 className="text-xl font-bold tracking-tight">
            Unable to load content
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {message}
          </p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-blue-600 px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 active:translate-y-0"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
