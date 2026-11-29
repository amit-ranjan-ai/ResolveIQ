import {
  BookOpen,
  Sparkles,
  Search,
  FileText,
  ShieldCheck,
  Lightbulb,
} from "lucide-react";
import { PagePlaceholder } from "@/components/layout/page-placeholder";

const knowledgeHighlights = [
  {
    title: "IT Guides",
    description: "Step-by-step guides for common IT tasks and workflows.",
    icon: BookOpen,
    gradient: "from-blue-500/15 to-cyan-500/5",
    iconColor: "text-blue-500",
  },
  {
    title: "Troubleshooting",
    description: "Find practical solutions to common technical problems.",
    icon: Lightbulb,
    gradient: "from-violet-500/15 to-purple-500/5",
    iconColor: "text-violet-500",
  },
  {
    title: "Best Practices",
    description: "Explore security, maintenance and operational guidance.",
    icon: ShieldCheck,
    gradient: "from-emerald-500/15 to-teal-500/5",
    iconColor: "text-emerald-500",
  },
];

export function KnowledgeBase() {
  return (
    <div className="relative isolate space-y-6">
      <div className="pointer-events-none absolute -right-12 top-0 -z-10 size-64 rounded-full bg-blue-500/10 blur-[90px] animate-pulse" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 -z-10 size-64 rounded-full bg-violet-500/10 blur-[90px] animate-pulse [animation-delay:2s]" />

      <section className="glass-strong glass-border relative overflow-hidden rounded-3xl p-6 shadow-xl shadow-primary/5 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary backdrop-blur-xl">
              <Sparkles className="size-3.5" />
              ResolveIQ Knowledge Center
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Knowledge <span className="text-gradient">Base</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
              Your central place for IT guides, troubleshooting articles and
              practical solutions that help teams resolve issues faster.
            </p>
          </div>

          <div className="flex size-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/20 bg-gradient-to-br from-primary/20 to-violet-500/10 shadow-xl shadow-primary/10 backdrop-blur-2xl sm:size-32 sm:self-center">
            <BookOpen className="size-12 text-primary sm:size-16" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {knowledgeHighlights.map((item, index) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="glass glass-hover glass-border group relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-60 transition-opacity duration-300 group-hover:opacity-100`}
              />

              <div className="relative">
                <div
                  className={`mb-4 flex size-11 items-center justify-center rounded-xl bg-background/60 ${item.iconColor} shadow-sm backdrop-blur-xl transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="size-5" />
                </div>

                <h2 className="font-semibold">{item.title}</h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl p-6 shadow-lg shadow-primary/5 sm:p-8">
        <div className="flex flex-col items-center py-8 text-center">
          <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-lg shadow-primary/10">
            <FileText className="size-8" />
          </div>

          <h2 className="text-xl font-semibold tracking-tight">
            Knowledge management workspace
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Access and manage your organisation's IT knowledge, documentation
            and troubleshooting resources.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
            <Search className="size-3.5" />
            Knowledge workspace
          </div>
        </div>
      </section>

      <PagePlaceholder
        title="Knowledge Base"
        description="Access and manage IT guides, troubleshooting articles and solutions."
        icon={<BookOpen className="size-6" />}
      />
    </div>
  );
}
