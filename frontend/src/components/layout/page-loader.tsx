import { LoaderCircle, Sparkles } from "lucide-react";

interface PageLoaderProps {
  message?: string;
}

export function PageLoader({
  message = "Loading, please wait...",
}: PageLoaderProps) {
  return (
    <div
      className="relative isolate flex min-h-[300px] items-center justify-center overflow-hidden rounded-3xl p-4"
      role="status"
      aria-live="polite"
    >
      {/* Ambient background */}
      <div className="pointer-events-none absolute -left-16 top-0 -z-10 size-56 rounded-full bg-blue-500/10 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 -z-10 size-56 rounded-full bg-violet-500/10 blur-[90px]" />

      <div className="glass-strong glass-border relative flex w-full max-w-md flex-col items-center overflow-hidden rounded-3xl px-7 py-10 text-center shadow-xl shadow-primary/5">
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 size-48 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-lg shadow-primary/10">
          <LoaderCircle className="size-8 animate-spin" />

          <span className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-lg border border-white/20 bg-background text-primary shadow-md">
            <Sparkles className="size-3.5" />
          </span>
        </div>

        <div className="relative">
          <p className="text-sm font-semibold tracking-tight text-foreground">
            {message}
          </p>

          <p className="mt-2 text-xs text-muted-foreground">
            This should only take a moment.
          </p>
        </div>

        <div className="relative mt-6 h-1 w-40 overflow-hidden rounded-full bg-primary/10">
          <div className="h-full w-1/2 animate-[loading-slide_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500" />
        </div>
      </div>
    </div>
  );
}
