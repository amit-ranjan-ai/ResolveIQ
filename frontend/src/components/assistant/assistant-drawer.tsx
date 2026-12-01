import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bot,
  LoaderCircle,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";

import { useContext } from "react";
import { OrganisationContext } from "@/contexts/organisation-context-value";
import { sendAssistantMessage } from "@/services/assistant";

interface AssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  responseType?: "KNOWLEDGE_BASE" | "BUILT_IN_GUIDANCE";
  sources?: {
    article_id: string;
    title: string;
    summary: string | null;
  }[];
}

const suggestions = [
  "How do I create and manage a ticket?",
  "How can I reset my password?",
  "What should I do when a ticket is urgent?",
];

export function AssistantDrawer({ open, onClose }: AssistantDrawerProps) {
  const organisationContext = useContext(OrganisationContext);
  const selectedOrganisationId =
    organisationContext?.selectedOrganisationId ?? "";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messageEndRef = useRef<HTMLDivElement>(null);
  const nextMessageId = useRef(1);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();

    if (!message || loading) return;

    if (!selectedOrganisationId) {
      setError("Please select an organisation before using the assistant.");
      return;
    }

    const userMessage: ChatMessage = {
      id: nextMessageId.current++,
      role: "user",
      content: message,
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await sendAssistantMessage(
        selectedOrganisationId,
        message,
      );

      const assistantMessage: ChatMessage = {
        id: nextMessageId.current++,
        role: "assistant",
        content: response.answer.replace(/\*\*/g, ""),
        responseType: response.response_type,
        sources: response.sources,
      };

      setMessages((previous) => [...previous, assistantMessage]);
    } catch {
      setError(
        "I couldn't process your request. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSuggestionClick(suggestion: string) {
    setInput(suggestion);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-slate-950/35 backdrop-blur-[3px]"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-title"
        className="flex h-full w-full max-w-[460px] flex-col border-l border-white/15 bg-background/95 shadow-2xl backdrop-blur-2xl animate-in slide-in-from-right duration-300"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <header className="relative flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-blue-500/10 via-violet-500/10 to-cyan-500/10"
          />

          <div className="relative flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-violet-500/20 shadow-inner">
              <Sparkles className="size-5 text-blue-500" />
            </div>

            <div>
              <h2 id="assistant-title" className="font-semibold tracking-tight">
                ResolveIQ Assistant
              </h2>
              <p className="text-xs text-muted-foreground">
                Knowledge and support guidance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI assistant"
            className="relative flex size-9 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </header>

        {/* Conversation */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5">
          {messages.length === 0 && (
            <div className="flex min-h-full flex-col justify-center">
              <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-3xl border border-blue-400/20 bg-gradient-to-br from-blue-500/15 to-violet-500/15">
                <Bot className="size-8 text-blue-500" />
              </div>

              <div className="text-center">
                <h3 className="text-xl font-semibold tracking-tight">
                  How can I help?
                </h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                  Ask about tickets, troubleshooting, or your organisation's
                  published Knowledge Base articles.
                </p>
              </div>

              <div className="mt-7 space-y-2">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Suggested questions
                </p>

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/60 px-4 py-3 text-left text-sm transition hover:border-blue-400/40 hover:bg-blue-500/5"
                  >
                    <span>{suggestion}</span>
                    <span className="text-muted-foreground">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === "user" ? "flex-row-reverse" : ""
              }`}
            >
              <div
                className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "border border-blue-400/20 bg-blue-500/10 text-blue-500"
                }`}
              >
                {message.role === "user" ? (
                  <User className="size-4" />
                ) : (
                  <Sparkles className="size-4" />
                )}
              </div>

              <div
                className={`min-w-0 max-w-[85%] space-y-3 ${
                  message.role === "user" ? "text-right" : ""
                }`}
              >
                <div
                  className={`inline-block rounded-2xl px-4 py-3 text-left text-sm leading-6 ${
                    message.role === "user"
                      ? "rounded-tr-sm bg-primary text-primary-foreground"
                      : "rounded-tl-sm border border-border/70 bg-card/80"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>

                {message.role === "assistant" && (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {message.responseType === "KNOWLEDGE_BASE"
                          ? "Knowledge Base"
                          : "Built-in guidance"}
                      </span>

                      <span className="text-[10px] text-muted-foreground">
                        · Verify important actions with your support team
                      </span>
                    </div>

                    {message.sources && message.sources.length > 0 && (
                      <div className="space-y-2">
                        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                          <BookOpen className="size-3.5" />
                          Related articles
                        </p>

                        {message.sources.map((source) => (
                          <Link
                            key={source.article_id}
                            to="/knowledge-base"
                            onClick={onClose}
                            className="block rounded-xl border border-border/70 bg-card/60 p-3 text-left transition hover:border-blue-400/40 hover:bg-blue-500/5"
                          >
                            <p className="text-sm font-medium">
                              {source.title}
                            </p>

                            {source.summary && (
                              <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                {source.summary}
                              </p>
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 text-blue-500">
                <Sparkles className="size-4" />
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" />
                Searching for helpful information...
              </div>
            </div>
          )}

          <div ref={messageEndRef} />
        </div>

        {/* Input */}
        <footer className="border-t border-border/60 bg-background/80 p-4 sm:p-5">
          {error && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="relative">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask ResolveIQ anything..."
              rows={2}
              maxLength={2000}
              disabled={loading}
              className="w-full resize-none rounded-2xl border border-border/80 bg-card/70 py-3 pl-4 pr-14 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/10 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              aria-label="Send message"
              className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </button>
          </form>

          <p className="mt-2 text-center text-[10px] text-muted-foreground">
            AI-generated guidance can be incomplete. Verify critical decisions
            with your support team.
          </p>
        </footer>
      </section>
    </div>
  );
}
