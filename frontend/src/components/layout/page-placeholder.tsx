import type { ReactNode } from "react";

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: ReactNode;
}

export function PagePlaceholder({
  title,
  description,
  icon,
}: PagePlaceholderProps) {
  return (
    <div className="relative isolate space-y-6">
      {/* Ambient background */}
      <div className="pointer-events-none absolute -right-12 top-0 -z-10 size-64 rounded-full bg-blue-500/10 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 -z-10 size-64 rounded-full bg-violet-500/10 blur-[90px]" />

      <section className="glass glass-border relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary shadow-sm backdrop-blur-xl">
            {icon}
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>

            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
        </div>
      </section>

      <section className="glass-strong glass-border relative overflow-hidden rounded-3xl p-6 shadow-xl shadow-primary/5 sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 size-56 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative mx-auto flex max-w-lg flex-col items-center py-8 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/15 to-violet-500/10 text-primary shadow-lg shadow-primary/10 backdrop-blur-xl">
            {icon}
          </div>

          <h2 className="mt-6 text-xl font-bold tracking-tight">
            {title} workspace
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            This section is being prepared. Its functionality will be added in
            the upcoming development stages.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <span className="size-1.5 animate-pulse rounded-full bg-primary" />
            Under development
          </div>
        </div>
      </section>
    </div>
  );
}
