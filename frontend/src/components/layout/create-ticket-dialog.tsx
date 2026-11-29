import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Ticket,
  X,
  Zap,
  ShieldCheck,
  BrainCircuit,
} from "lucide-react";

import {
  classifyTicket,
  type TicketClassificationResponse,
} from "../../services/ai";

export interface CreateTicketData {
  subject: string;
  description: string;
  impact: "LOW" | "MEDIUM" | "HIGH";
  urgency: "LOW" | "MEDIUM" | "HIGH";
  category_id: string | null;
}

interface CreateTicketDialogProps {
  open: boolean;
  isCreating: boolean;
  organisationId: string;
  onClose: () => void;
  onCreate: (ticket: CreateTicketData) => Promise<boolean> | boolean;
}

function getConfidenceColor(confidence: number) {
  if (confidence >= 70) return "text-emerald-600 dark:text-emerald-400";
  if (confidence >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-slate-500 dark:text-slate-400";
}

function ConfidenceLabel({ confidence }: { confidence: number }) {
  return (
    <span className={`text-xs font-semibold ${getConfidenceColor(confidence)}`}>
      {confidence}% confidence
    </span>
  );
}

function ResultCard({
  label,
  value,
  confidence,
  explanation,
  icon,
}: {
  label: string;
  value: string;
  confidence?: number;
  explanation: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="group rounded-xl border border-white/60 bg-white/45 p-3 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-200/70 hover:bg-white/65 hover:shadow-md dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]">
      <div className="flex items-center gap-2">
        {icon && (
          <div className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            {icon}
          </div>
        )}
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </p>
      </div>

      <p className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
        {value}
      </p>

      {confidence !== undefined && (
        <div className="mt-1">
          <ConfidenceLabel confidence={confidence} />
        </div>
      )}

      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {explanation}
      </p>
    </div>
  );
}

export function CreateTicketDialog({
  open,
  isCreating,
  organisationId,
  onClose,
  onCreate,
}: CreateTicketDialogProps) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [impact, setImpact] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [urgency, setUrgency] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const [classification, setClassification] =
    useState<TicketClassificationResponse | null>(null);

  const [isClassifying, setIsClassifying] = useState(false);
  const [classificationError, setClassificationError] = useState("");
  const [suggestionsApplied, setSuggestionsApplied] = useState(false);

  if (!open) return null;

  function resetClassification() {
    setClassification(null);
    setClassificationError("");
    setSuggestionsApplied(false);
    setCategoryId(null);
  }

  async function handleClassify() {
    if (
      !organisationId ||
      subject.trim().length < 3 ||
      description.trim().length < 5 ||
      isClassifying ||
      isCreating
    ) {
      return;
    }

    setIsClassifying(true);
    setClassificationError("");
    setSuggestionsApplied(false);
    setClassification(null);
    setCategoryId(null);

    try {
      const result = await classifyTicket(organisationId, {
        subject: subject.trim(),
        description: description.trim(),
      });

      setClassification(result);
    } catch (error) {
      console.error("AI ticket classification failed:", error);

      setClassificationError(
        "Unable to classify this ticket. You can still create it manually.",
      );
    } finally {
      setIsClassifying(false);
    }
  }

  function handleApplySuggestions() {
    if (!classification) return;

    if (
      classification.impact.value === "LOW" ||
      classification.impact.value === "MEDIUM" ||
      classification.impact.value === "HIGH"
    ) {
      setImpact(classification.impact.value);
    }

    if (
      classification.urgency.value === "LOW" ||
      classification.urgency.value === "MEDIUM" ||
      classification.urgency.value === "HIGH"
    ) {
      setUrgency(classification.urgency.value);
    }

    setCategoryId(classification.category.category_id);
    setSuggestionsApplied(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isCreating || isClassifying) return;

    const success = await onCreate({
      subject: subject.trim(),
      description: description.trim(),
      impact,
      urgency,
      category_id: categoryId,
    });

    if (!success) return;

    setSubject("");
    setDescription("");
    setImpact("MEDIUM");
    setUrgency("MEDIUM");
    setCategoryId(null);
    setClassification(null);
    setClassificationError("");
    setSuggestionsApplied(false);
  }

  const priority = classification?.priority;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-md sm:p-5"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isCreating &&
          !isClassifying
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/60 bg-white/75 shadow-2xl shadow-slate-950/20 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/85"
      >
        {/* Decorative glass gradients */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden">
          <div className="absolute -left-16 -top-24 size-64 rounded-full bg-blue-400/15 blur-3xl" />
          <div className="absolute -right-16 -top-20 size-64 rounded-full bg-violet-400/15 blur-3xl" />
        </div>

        {/* Dialog header */}
        <div className="relative flex items-center justify-between border-b border-white/60 px-5 py-5 dark:border-white/10 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="ambient-glow flex size-11 items-center justify-center rounded-xl border border-blue-200/40 bg-gradient-to-br from-blue-500/15 via-indigo-500/10 to-violet-500/15 text-blue-600 shadow-sm dark:border-blue-400/20 dark:text-blue-400">
              <Ticket className="size-5" />
            </div>

            <div>
              <h2
                id="create-ticket-title"
                className="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg"
              >
                Create New Ticket
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Submit a new internal IT support request.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isCreating || isClassifying}
            aria-label="Close dialog"
            className="flex size-9 items-center justify-center rounded-xl border border-white/60 bg-white/50 text-slate-500 shadow-sm transition-all hover:bg-white/90 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative space-y-5 p-5 sm:p-6">
          {/* Subject */}
          <div className="space-y-2">
            <label
              htmlFor="ticket-subject"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Ticket Subject
              <span className="ml-1 text-red-500">*</span>
            </label>

            <input
              id="ticket-subject"
              required
              minLength={3}
              maxLength={200}
              disabled={isCreating || isClassifying}
              value={subject}
              onChange={(event) => {
                setSubject(event.target.value);
                resetClassification();
              }}
              placeholder="Briefly describe your issue"
              className="h-11 w-full rounded-xl border border-white/70 bg-white/55 px-3.5 text-sm text-slate-800 shadow-sm outline-none backdrop-blur-xl transition-all placeholder:text-slate-400 hover:border-blue-200/70 focus:border-blue-400/70 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-400/50"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label
              htmlFor="ticket-description"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Description
              <span className="ml-1 text-red-500">*</span>
            </label>

            <textarea
              id="ticket-description"
              required
              minLength={5}
              rows={4}
              disabled={isCreating || isClassifying}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                resetClassification();
              }}
              placeholder="Provide details about the issue..."
              className="w-full resize-y rounded-xl border border-white/70 bg-white/55 px-3.5 py-3 text-sm leading-relaxed text-slate-800 shadow-sm outline-none backdrop-blur-xl transition-all placeholder:text-slate-400 hover:border-blue-200/70 focus:border-blue-400/70 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-400/50"
            />
          </div>

          {/* AI Classification */}
          <section className="relative overflow-hidden rounded-2xl border border-blue-200/40 bg-gradient-to-br from-blue-50/80 via-white/60 to-violet-50/70 p-4 shadow-sm backdrop-blur-xl dark:border-blue-400/15 dark:from-blue-500/[0.09] dark:via-indigo-500/[0.05] dark:to-violet-500/[0.09] sm:p-5">
            <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-blue-400/10 blur-3xl" />

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/40 bg-white/70 text-blue-600 shadow-sm dark:border-blue-400/20 dark:bg-blue-500/10 dark:text-blue-400">
                  <BrainCircuit className="size-5" />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      AI Ticket Classification
                    </h3>
                    <span className="rounded-full border border-blue-200/50 bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blue-600 dark:border-blue-400/20 dark:text-blue-400">
                      AI powered
                    </span>
                  </div>

                  <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Analyze the issue and get category, impact, urgency,
                    priority and team recommendations.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleClassify()}
                disabled={
                  isCreating ||
                  isClassifying ||
                  subject.trim().length < 3 ||
                  description.trim().length < 5 ||
                  !organisationId
                }
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-400/30 bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/15 transition-all duration-300 hover:-translate-y-0.5 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {isClassifying ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {isClassifying ? "Analyzing..." : "Suggest with AI"}
              </button>
            </div>

            {classificationError && (
              <div
                role="alert"
                className="relative mt-4 flex items-start gap-2 rounded-xl border border-red-200/60 bg-red-50/70 p-3 text-xs text-red-700 backdrop-blur-lg dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-400"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                {classificationError}
              </div>
            )}

            {classification && (
              <div className="relative mt-5 space-y-4 border-t border-blue-200/40 pt-5 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Classification Results
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Overall heuristic confidence:{" "}
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {classification.overall_confidence}%
                      </span>
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-50/80 px-3 py-1.5 text-[10px] font-semibold text-amber-700 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-400">
                    <ShieldCheck className="size-3.5" />
                    Human review required
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <ResultCard
                    label="Category"
                    value={
                      classification.category.category_name ?? "No suggestion"
                    }
                    confidence={classification.category.confidence}
                    explanation={classification.category.explanation}
                    icon={<Ticket className="size-3.5" />}
                  />

                  <ResultCard
                    label="Priority"
                    value={priority ?? "Unavailable"}
                    explanation="Calculated from suggested impact and urgency."
                    icon={<Zap className="size-3.5" />}
                  />

                  <ResultCard
                    label="Impact"
                    value={classification.impact.value ?? "No suggestion"}
                    confidence={classification.impact.confidence}
                    explanation={classification.impact.explanation}
                  />

                  <ResultCard
                    label="Urgency"
                    value={classification.urgency.value ?? "No suggestion"}
                    confidence={classification.urgency.confidence}
                    explanation={classification.urgency.explanation}
                  />

                  <div className="rounded-xl border border-white/60 bg-white/45 p-3 shadow-sm backdrop-blur-xl transition-all hover:border-blue-200/70 dark:border-white/10 dark:bg-white/[0.04] sm:col-span-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Recommended Team
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                      {classification.team.team_name ??
                        "No team recommendation"}
                    </p>
                    <ConfidenceLabel
                      confidence={classification.team.confidence}
                    />
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {classification.team.explanation}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                      This is a recommendation only. No team will be assigned
                      automatically.
                    </p>
                  </div>
                </div>

                {classification.fields_requiring_review.length > 0 && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Review recommended for:{" "}
                    {classification.fields_requiring_review.join(", ")}.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleApplySuggestions}
                  disabled={isCreating || !classification}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-300/50 bg-blue-500/10 px-4 py-3 text-xs font-semibold text-blue-700 shadow-sm transition-all hover:bg-blue-500/15 hover:shadow-md disabled:opacity-50 dark:border-blue-400/20 dark:text-blue-400"
                >
                  <CheckCircle2 className="size-4" />
                  Apply AI Suggestions
                </button>

                {suggestionsApplied && (
                  <p className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" />
                    Suggestions applied. You can still edit the values below.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Impact and urgency */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="ticket-impact"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Impact
              </label>

              <select
                id="ticket-impact"
                value={impact}
                disabled={isCreating || isClassifying}
                onChange={(event) => {
                  setImpact(event.target.value as "LOW" | "MEDIUM" | "HIGH");
                  setSuggestionsApplied(false);
                }}
                className="h-11 w-full rounded-xl border border-white/70 bg-white/55 px-3 text-sm text-slate-800 shadow-sm outline-none backdrop-blur-xl transition-all hover:border-blue-200/70 focus:border-blue-400/70 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="ticket-urgency"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Urgency
              </label>

              <select
                id="ticket-urgency"
                value={urgency}
                disabled={isCreating || isClassifying}
                onChange={(event) => {
                  setUrgency(event.target.value as "LOW" | "MEDIUM" | "HIGH");
                  setSuggestionsApplied(false);
                }}
                className="h-11 w-full rounded-xl border border-white/70 bg-white/55 px-3 text-sm text-slate-800 shadow-sm outline-none backdrop-blur-xl transition-all hover:border-blue-200/70 focus:border-blue-400/70 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          {categoryId && (
            <p className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />
              AI category suggestion will be included when creating this ticket.
            </p>
          )}

          <div className="rounded-xl border border-white/60 bg-white/35 p-3.5 backdrop-blur-lg dark:border-white/10 dark:bg-white/[0.03]">
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Ticket priority is calculated automatically by the backend based
              on the final impact and urgency values you select.
            </p>
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/60 pt-5 dark:border-white/10 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating || isClassifying}
              className="rounded-xl border border-white/70 bg-white/45 px-5 py-2.5 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur-lg transition-all hover:bg-white/80 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isCreating || isClassifying}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/15 transition-all duration-300 hover:-translate-y-0.5 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isCreating && <Loader2 className="size-4 animate-spin" />}
              {isCreating ? "Creating..." : "Create Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
