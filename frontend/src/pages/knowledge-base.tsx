import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Search,
  Plus,
  FileText,
  ShieldCheck,
  Lightbulb,
  Sparkles,
  Pencil,
  Archive,
  Send,
  RotateCcw,
  X,
  Loader2,
  Clock,
  Eye,
} from "lucide-react";
import { useOrganisation } from "@/contexts/use-organisation";
import {
  createKnowledgeArticle,
  getKnowledgeArticles,
  updateKnowledgeArticle,
  type ArticleStatus,
  type KnowledgeArticle,
} from "@/services/knowledge-articles";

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

const filters: { label: string; value: ArticleStatus | "ALL" }[] = [
  { label: "All articles", value: "ALL" },
  { label: "Drafts", value: "DRAFT" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Archived", value: "ARCHIVED" },
];

const statusStyles: Record<ArticleStatus, string> = {
  DRAFT: "border-amber-500/20 bg-amber-500/10 text-amber-600",
  PUBLISHED: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600",
  ARCHIVED: "border-muted bg-muted/50 text-muted-foreground",
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function KnowledgeBase() {
  const { selectedOrganisationId } = useOrganisation();

  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [activeFilter, setActiveFilter] = useState<ArticleStatus | "ALL">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadedRequestKey, setLoadedRequestKey] = useState("");
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [viewArticle, setViewArticle] = useState<KnowledgeArticle | null>(null);
  const [editingArticle, setEditingArticle] = useState<KnowledgeArticle | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");

  const requestKey = `${selectedOrganisationId ?? ""}:${activeFilter}:${refreshKey}`;
  const loading =
    Boolean(selectedOrganisationId) && loadedRequestKey !== requestKey;

  useEffect(() => {
    if (!selectedOrganisationId) return;

    let active = true;

    async function loadArticles() {
      try {
        const result = await getKnowledgeArticles(
          selectedOrganisationId,
          activeFilter === "ALL" ? undefined : activeFilter,
        );

        if (!active) return;

        setArticles(result);
        setLoadError("");
      } catch {
        if (!active) return;

        setLoadError("Unable to load knowledge articles. Please try again.");
      } finally {
        if (active) {
          setLoadedRequestKey(requestKey);
        }
      }
    }

    void loadArticles();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId, activeFilter, requestKey]);

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return articles;

    return articles.filter((article) =>
      [article.title, article.summary ?? "", article.content]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [articles, searchQuery]);

  function resetEditor() {
    setTitle("");
    setSummary("");
    setContent("");
    setEditingArticle(null);
    setEditorOpen(false);
  }

  function openCreate() {
    setTitle("");
    setSummary("");
    setContent("");
    setEditingArticle(null);
    setError("");
    setNotice("");
    setEditorOpen(true);
  }

  function openEdit(article: KnowledgeArticle) {
    setTitle(article.title);
    setSummary(article.summary ?? "");
    setContent(article.content);
    setEditingArticle(article);
    setViewArticle(null);
    setError("");
    setNotice("");
    setEditorOpen(true);
  }

  async function handleSave(publish: boolean) {
    if (!selectedOrganisationId) {
      setError("Please select an organisation first.");
      return;
    }

    if (title.trim().length < 3) {
      setError("Title must contain at least 3 characters.");
      return;
    }

    if (content.trim().length < 10) {
      setError("Article content must contain at least 10 characters.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingArticle) {
        await updateKnowledgeArticle(
          selectedOrganisationId,
          editingArticle.id,
          {
            title: title.trim(),
            summary: summary.trim() || null,
            content: content.trim(),
          },
        );

        if (publish && editingArticle.status !== "PUBLISHED") {
          await updateKnowledgeArticle(
            selectedOrganisationId,
            editingArticle.id,
            { status: "PUBLISHED" },
          );
        }

        setNotice(
          publish ? "Article saved and published." : "Article changes saved.",
        );
      } else {
        const created = await createKnowledgeArticle(selectedOrganisationId, {
          title: title.trim(),
          summary: summary.trim() || null,
          content: content.trim(),
        });

        if (publish) {
          await updateKnowledgeArticle(selectedOrganisationId, created.id, {
            status: "PUBLISHED",
          });
        }

        setNotice(publish ? "Article published." : "Draft created.");
      }

      resetEditor();
      setRefreshKey((current) => current + 1);
    } catch {
      setError("Unable to save article. Check your permissions and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(
    article: KnowledgeArticle,
    status: ArticleStatus,
  ) {
    if (!selectedOrganisationId) return;

    setError("");
    setNotice("");

    try {
      await updateKnowledgeArticle(selectedOrganisationId, article.id, {
        status,
      });

      setNotice(
        status === "PUBLISHED"
          ? "Article published successfully."
          : status === "ARCHIVED"
            ? "Article archived."
            : "Article moved to drafts.",
      );

      setViewArticle(null);
      setRefreshKey((current) => current + 1);
    } catch {
      setError("Unable to update article status. Check your permissions.");
    }
  }

  return (
    <div className="relative isolate space-y-6">
      <div className="pointer-events-none absolute -right-12 top-0 -z-10 size-64 rounded-full bg-blue-500/10 blur-[90px] animate-pulse" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 -z-10 size-64 rounded-full bg-violet-500/10 blur-[90px] animate-pulse [animation-delay:2s]" />

      {/* Hero */}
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
              Discover, create and manage IT guides, troubleshooting articles
              and solutions that help teams resolve issues faster.
            </p>

            <button
              onClick={openCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:opacity-90"
            >
              <Plus className="size-4" />
              Create article
            </button>
          </div>

          <div className="flex size-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/20 bg-gradient-to-br from-primary/20 to-violet-500/10 shadow-xl shadow-primary/10 backdrop-blur-2xl sm:size-32 sm:self-center">
            <BookOpen className="size-12 text-primary sm:size-16" />
          </div>
        </div>
      </section>

      {/* Highlights */}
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

      {/* Alerts */}
      {(error || loadError) && (
        <div className="glass-border flex items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          <span>{error || loadError}</span>
          <button
            onClick={() => {
              setError("");
              setLoadError("");
            }}
            aria-label="Dismiss error"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {notice && (
        <div className="glass-border flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-600">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss message">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Article workspace */}
      <section className="glass-strong glass-border overflow-hidden rounded-2xl shadow-lg shadow-primary/5">
        <div className="flex flex-col gap-4 border-b border-border/50 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Articles</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse and manage organisation knowledge.
              </p>
            </div>

            <button
              onClick={() => setRefreshKey((current) => current + 1)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-background/40 px-3 py-2 text-sm transition hover:bg-muted/50 disabled:opacity-50"
            >
              <RotateCcw
                className={`size-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search titles, content or summaries..."
                className="w-full rounded-xl border border-border/60 bg-background/50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`rounded-xl px-3 py-2 text-xs font-medium transition sm:text-sm ${
                    activeFilter === filter.value
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "border border-border/50 bg-background/40 text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mb-3 size-8 animate-spin text-primary" />
              <p className="text-sm">Loading knowledge articles...</p>
            </div>
          ) : !selectedOrganisationId ? (
            <div className="py-16 text-center">
              <BookOpen className="mx-auto mb-3 size-10 text-muted-foreground" />
              <h3 className="font-semibold">Select an organisation</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Select an organisation to access its knowledge base.
              </p>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/5 text-primary">
                <FileText className="size-7" />
              </div>
              <h3 className="font-semibold">No articles found</h3>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                {searchQuery
                  ? "Try another search term."
                  : "Create your first knowledge article to get started."}
              </p>
              {!searchQuery && (
                <button
                  onClick={openCreate}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  <Plus className="size-4" />
                  Create article
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredArticles.map((article) => (
                <article
                  key={article.id}
                  className="glass glass-border group flex flex-col rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FileText className="size-5" />
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${statusStyles[article.status]}`}
                    >
                      {article.status}
                    </span>
                  </div>

                  <h3 className="mt-4 line-clamp-2 font-semibold leading-6">
                    {article.title}
                  </h3>

                  <p className="mt-2 line-clamp-3 min-h-12 text-sm leading-6 text-muted-foreground">
                    {article.summary || article.content}
                  </p>

                  <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="size-3.5" />
                    Updated {formatDate(article.updated_at)}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-border/40 pt-4">
                    <button
                      onClick={() => setViewArticle(article)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs font-medium transition hover:bg-muted/50"
                    >
                      <Eye className="size-3.5" />
                      View
                    </button>

                    <button
                      onClick={() => openEdit(article)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs font-medium transition hover:bg-muted/50"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </button>

                    {article.status === "DRAFT" && (
                      <button
                        onClick={() => void changeStatus(article, "PUBLISHED")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-600 transition hover:bg-emerald-500/20"
                      >
                        <Send className="size-3.5" />
                        Publish
                      </button>
                    )}

                    {article.status === "PUBLISHED" && (
                      <button
                        onClick={() => void changeStatus(article, "ARCHIVED")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted"
                      >
                        <Archive className="size-3.5" />
                        Archive
                      </button>
                    )}

                    {article.status === "ARCHIVED" && (
                      <button
                        onClick={() => void changeStatus(article, "DRAFT")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-600 transition hover:bg-amber-500/20"
                      >
                        <RotateCcw className="size-3.5" />
                        Restore
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Create / Edit modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6">
          <div className="glass-strong glass-border flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/50 p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-semibold">
                  {editingArticle ? "Edit article" : "Create article"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Write useful, clear knowledge for your team.
                </p>
              </div>

              <button
                onClick={resetEditor}
                disabled={saving}
                className="flex size-9 items-center justify-center rounded-xl border border-border/50 bg-background/50 transition hover:bg-muted/50"
                aria-label="Close editor"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Article title
                </label>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={200}
                  placeholder="e.g. Troubleshooting VPN connection issues"
                  className="w-full rounded-xl border border-border/60 bg-background/50 px-4 py-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Summary{" "}
                  <span className="text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="A brief description of this article..."
                  className="w-full resize-y rounded-xl border border-border/60 bg-background/50 px-4 py-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                />
                <p className="mt-1 text-right text-xs text-muted-foreground">
                  {summary.length}/500
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Article content
                </label>
                <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={12}
                  placeholder="Write the detailed guide, troubleshooting steps or documentation here..."
                  className="w-full resize-y rounded-xl border border-border/60 bg-background/50 px-4 py-3 text-sm leading-6 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border/50 p-5 sm:flex-row sm:justify-end sm:p-6">
              <button
                onClick={resetEditor}
                disabled={saving}
                className="rounded-xl border border-border/60 bg-background/50 px-4 py-2.5 text-sm font-medium transition hover:bg-muted/50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={() => void handleSave(false)}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-background/50 px-4 py-2.5 text-sm font-medium transition hover:bg-muted/50 disabled:opacity-50"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                Save draft
              </button>

              <button
                onClick={() => void handleSave(true)}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                {editingArticle ? "Save & publish" : "Publish article"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Article viewer */}
      {viewArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6">
          <div className="glass-strong glass-border flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border/50 p-5 sm:p-6">
              <div className="min-w-0">
                <span
                  className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${statusStyles[viewArticle.status]}`}
                >
                  {viewArticle.status}
                </span>

                <h2 className="mt-3 text-xl font-semibold sm:text-2xl">
                  {viewArticle.title}
                </h2>

                <p className="mt-2 text-xs text-muted-foreground">
                  Updated {formatDate(viewArticle.updated_at)}
                </p>
              </div>

              <button
                onClick={() => setViewArticle(null)}
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-background/50 transition hover:bg-muted/50"
                aria-label="Close article"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              {viewArticle.summary && (
                <div className="mb-5 rounded-xl border border-primary/10 bg-primary/5 p-4 text-sm leading-6 text-muted-foreground">
                  {viewArticle.summary}
                </div>
              )}

              <div className="whitespace-pre-wrap break-words text-sm leading-7">
                {viewArticle.content}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-border/50 p-5 sm:p-6">
              <button
                onClick={() => openEdit(viewArticle)}
                className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-background/50 px-4 py-2.5 text-sm font-medium transition hover:bg-muted/50"
              >
                <Pencil className="size-4" />
                Edit
              </button>

              {viewArticle.status === "DRAFT" && (
                <button
                  onClick={() => void changeStatus(viewArticle, "PUBLISHED")}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-600 transition hover:bg-emerald-500/20"
                >
                  <Send className="size-4" />
                  Publish
                </button>
              )}

              {viewArticle.status === "PUBLISHED" && (
                <button
                  onClick={() => void changeStatus(viewArticle, "ARCHIVED")}
                  className="inline-flex items-center gap-2 rounded-xl bg-muted/60 px-4 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-muted"
                >
                  <Archive className="size-4" />
                  Archive
                </button>
              )}

              {viewArticle.status === "ARCHIVED" && (
                <button
                  onClick={() => void changeStatus(viewArticle, "DRAFT")}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500/10 px-4 py-2.5 text-sm font-medium text-amber-600 transition hover:bg-amber-500/20"
                >
                  <RotateCcw className="size-4" />
                  Restore
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
