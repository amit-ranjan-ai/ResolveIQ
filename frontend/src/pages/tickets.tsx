import { useEffect, useRef, useState } from "react";
import {
  Ticket,
  CircleDot,
  Clock,
  CheckCircle2,
  Search,
  Filter,
  Plus,
  X,
  Eye,
  History,
  Activity,
  RefreshCw,
  Sparkles,
  Copy,
  Loader2,
  MessageSquare,
  Send,
  UserRound,
  Users,
  Save,
  UserX,
} from "lucide-react";

import {
  CreateTicketDialog,
  type CreateTicketData,
} from "@/components/layout/create-ticket-dialog";

import { useOrganisation } from "@/contexts/use-organisation";
import {
  getOrganisationTickets,
  createOrganisationTicket,
  updateTicket,
  assignTicket,
  type OrganisationTicket,
} from "@/services/tickets";
import {
  getMyOrganisationMembership,
  getOrganisationMembers,
  type OrganisationMember,
} from "@/services/organisation-memberships";
import {
  getOrganisationTeams,
  getTeamMembers,
  type Team,
} from "@/services/teams";
import {
  getTicketActivities,
  type TicketActivity,
} from "@/services/ticket-activities";
import {
  getTicketComments,
  createTicketComment,
  type TicketComment,
} from "@/services/ticket-comments";
import {
  suggestTicketReply,
  type TicketReplySuggestionResponse,
} from "@/services/ai";

function getPriorityLabel(priority: string) {
  const labels: Record<string, string> = {
    P1: "Critical",
    P2: "High",
    P3: "Medium",
    P4: "Low",
  };

  return labels[priority] ?? priority;
}

function getPriorityStyle(priority: string) {
  switch (priority) {
    case "P1":
      return "text-red-700 font-bold";
    case "P2":
      return "text-red-600";
    case "P3":
      return "text-orange-600";
    case "P4":
      return "text-green-600";
    default:
      return "text-muted-foreground";
  }
}

function getStatusStyle(status: string) {
  switch (status) {
    case "Open":
      return "bg-orange-500/10 text-orange-600";
    case "Assigned":
    case "In Progress":
      return "bg-blue-500/10 text-blue-600";
    case "Pending":
      return "bg-yellow-500/10 text-yellow-700";
    case "Resolved":
      return "bg-green-500/10 text-green-600";
    case "Closed":
      return "bg-muted text-muted-foreground";
    case "Reopened":
      return "bg-purple-500/10 text-purple-600";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const availableStatuses = [
  "Open",
  "Assigned",
  "In Progress",
  "Pending",
  "Resolved",
  "Closed",
  "Reopened",
];

interface OrganisationTicketResult {
  organisationId: string;
  tickets: OrganisationTicket[];
}

interface TicketLoadingState {
  organisationId: string;
  isLoading: boolean;
  error: string;
}

interface MembershipResult {
  organisationId: string;
  id: string;
  role: string;
  error: string;
}

interface AssignmentOptionsResult {
  organisationId: string;
  teams: Team[];
  members: OrganisationMember[];
  teamMemberIds: Record<string, string[]>;
  error: string;
}

export function Tickets() {
  const { selectedOrganisationId } = useOrganisation();
  const [selectedTicket, setSelectedTicket] =
    useState<OrganisationTicket | null>(null);

  const [ticketResult, setTicketResult] =
    useState<OrganisationTicketResult | null>(null);

  const tickets =
    ticketResult?.organisationId === selectedOrganisationId
      ? ticketResult.tickets
      : [];

  const [ticketLoadingState, setTicketLoadingState] =
    useState<TicketLoadingState | null>(null);

  const isLoading = selectedOrganisationId
    ? ticketLoadingState?.organisationId === selectedOrganisationId
      ? ticketLoadingState.isLoading
      : true
    : false;

  const error =
    ticketLoadingState?.organisationId === selectedOrganisationId
      ? ticketLoadingState.error
      : "";

  const [membershipResult, setMembershipResult] =
    useState<MembershipResult | null>(null);

  const currentMembership =
    membershipResult?.organisationId === selectedOrganisationId
      ? membershipResult
      : null;

  const membershipId = currentMembership?.id ?? "";
  const membershipRole = currentMembership?.role ?? "";
  const membershipError = currentMembership?.error ?? "";

  const canManageAssignment = ["OWNER", "ADMIN"].includes(membershipRole);

  const [assignmentOptionsResult, setAssignmentOptionsResult] =
    useState<AssignmentOptionsResult | null>(null);

  const assignmentOptions =
    assignmentOptionsResult?.organisationId === selectedOrganisationId
      ? assignmentOptionsResult
      : null;

  const assignmentTeams = assignmentOptions?.teams ?? [];
  const assignmentMembers = assignmentOptions?.members ?? [];
  const teamMemberIds = assignmentOptions?.teamMemberIds ?? {};
  const assignmentOptionsError = assignmentOptions?.error ?? "";

  const [isLoadingAssignmentOptionsState, setIsLoadingAssignmentOptions] =
    useState(false);

  const isLoadingAssignmentOptions = Boolean(
    selectedOrganisationId &&
    canManageAssignment &&
    isLoadingAssignmentOptionsState,
  );

  const [assignmentTeamId, setAssignmentTeamId] = useState("");
  const [assignmentAgentMembershipId, setAssignmentAgentMembershipId] =
    useState("");
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");
  const [assignmentSuccess, setAssignmentSuccess] = useState("");

  const eligibleAgents =
    assignmentTeamId && teamMemberIds[assignmentTeamId]
      ? assignmentMembers.filter(
          (member) =>
            teamMemberIds[assignmentTeamId].includes(member.id) &&
            member.role === "AGENT" &&
            member.is_active &&
            member.user_is_active,
        )
      : [];

  const selectedAssignmentTeam = assignmentTeams.find(
    (team) => team.id === selectedTicket?.assigned_team_id,
  );

  const selectedAssignmentAgent = assignmentMembers.find(
    (member) => member.id === selectedTicket?.assigned_agent_membership_id,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [dialogOpen, setDialogOpen] = useState(false);

  const selectedTicketId = selectedTicket?.id ?? null;

  const [activityResult, setActivityResult] = useState<{
    ticketId: string;
    activities: TicketActivity[];
  } | null>(null);

  const [commentResult, setCommentResult] = useState<{
    ticketId: string;
    comments: TicketComment[];
  } | null>(null);

  const [isLoadingCommentsState, setIsLoadingComments] = useState(false);

  const isLoadingComments = Boolean(selectedTicketId) && isLoadingCommentsState;

  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [commentsError, setCommentsError] = useState("");

  const comments =
    commentResult?.ticketId === selectedTicketId ? commentResult.comments : [];

  const canAddInternalNote = ["OWNER", "ADMIN", "AGENT"].includes(
    membershipRole,
  );

  const activities =
    activityResult?.ticketId === selectedTicketId
      ? activityResult.activities
      : [];

  const isLoadingActivities =
    selectedTicketId !== null && activityResult?.ticketId !== selectedTicketId;

  const [replySuggestion, setReplySuggestion] =
    useState<TicketReplySuggestionResponse | null>(null);

  const [replyDraft, setReplyDraft] = useState("");
  const [isGeneratingReply, setIsGeneratingReply] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [updatingTicketId, setUpdatingTicketId] = useState("");
  const [actionError, setActionError] = useState("");

  const selectedTicketIdRef = useRef<string | null>(null);

  function handleSelectTicket(ticket: OrganisationTicket) {
    selectedTicketIdRef.current = ticket.id;

    setReplySuggestion(null);
    setReplyDraft("");
    setReplyError("");
    setCopySuccess(false);
    setIsGeneratingReply(false);

    setCommentDraft("");
    setIsInternalNote(false);
    setCommentsError("");

    setActionError("");
    setAssignmentError("");
    setAssignmentSuccess("");

    setAssignmentTeamId(ticket.assigned_team_id ?? "");
    setAssignmentAgentMembershipId(ticket.assigned_agent_membership_id ?? "");

    setSelectedTicket(ticket);
  }

  async function handleGenerateAIReply() {
    if (!selectedTicket || !canGenerateAIReply || isGeneratingReply) {
      return;
    }

    const ticketId = selectedTicket.id;

    setIsGeneratingReply(true);
    setReplyError("");
    setReplySuggestion(null);
    setReplyDraft("");
    setCopySuccess(false);

    try {
      const result = await suggestTicketReply(ticketId);

      if (selectedTicketIdRef.current === ticketId) {
        setReplySuggestion(result);
        setReplyDraft(result.suggested_reply);
      }
    } catch (err) {
      console.error("Failed to generate AI reply:", err);

      if (selectedTicketIdRef.current === ticketId) {
        setReplyError(
          "Unable to generate an AI reply. Check that the backend and Ollama are running, then try again.",
        );
      }
    } finally {
      if (selectedTicketIdRef.current === ticketId) {
        setIsGeneratingReply(false);
      }
    }
  }

  async function handleCopyAIReply() {
    if (!replyDraft.trim()) {
      return;
    }

    try {
      await navigator.clipboard.writeText(replyDraft);
      setCopySuccess(true);
      setReplyError("");
    } catch (err) {
      console.error("Failed to copy AI reply:", err);
      setCopySuccess(false);
      setReplyError("Unable to copy the reply. Please copy it manually.");
    }
  }

  async function handleAddComment() {
    if (!selectedTicket || !commentDraft.trim() || isSubmittingComment) {
      return;
    }

    if (isInternalNote && !canAddInternalNote) {
      return;
    }

    const ticketId = selectedTicket.id;
    const message = commentDraft.trim();

    setIsSubmittingComment(true);
    setCommentsError("");

    try {
      const newComment = await createTicketComment(ticketId, {
        message,
        is_internal: isInternalNote,
      });

      if (selectedTicketIdRef.current === ticketId) {
        setCommentResult((previous) => ({
          ticketId,
          comments:
            previous?.ticketId === ticketId
              ? [...previous.comments, newComment]
              : [newComment],
        }));

        setCommentDraft("");
        setIsInternalNote(false);
      }
    } catch (err) {
      console.error("Failed to add ticket comment:", err);

      if (selectedTicketIdRef.current === ticketId) {
        setCommentsError("Unable to add your comment. Please try again.");
      }
    } finally {
      setIsSubmittingComment(false);
    }
  }

  async function loadTickets(organisationId: string) {
    setTicketLoadingState({
      organisationId,
      isLoading: true,
      error: "",
    });

    try {
      const data = await getOrganisationTickets(organisationId);

      setTicketResult({
        organisationId,
        tickets: data,
      });
    } catch (err) {
      console.error("Failed to load tickets:", err);

      setTicketLoadingState({
        organisationId,
        isLoading: false,
        error: "Unable to load tickets. Please try again.",
      });

      return;
    }

    setTicketLoadingState({
      organisationId,
      isLoading: false,
      error: "",
    });
  }

  useEffect(() => {
    if (!selectedOrganisationId) {
      return;
    }

    const organisationId = selectedOrganisationId;
    let active = true;

    async function fetchTickets() {
      setTicketLoadingState({
        organisationId,
        isLoading: true,
        error: "",
      });

      try {
        const data = await getOrganisationTickets(organisationId);

        if (active) {
          setTicketResult({
            organisationId,
            tickets: data,
          });

          setTicketLoadingState({
            organisationId,
            isLoading: false,
            error: "",
          });
        }
      } catch (err) {
        console.error("Failed to load tickets:", err);

        if (active) {
          setTicketResult({
            organisationId,
            tickets: [],
          });

          setTicketLoadingState({
            organisationId,
            isLoading: false,
            error: "Unable to load tickets. Please try again.",
          });
        }
      }
    }

    void fetchTickets();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId]);

  useEffect(() => {
    if (!selectedOrganisationId) {
      return;
    }

    const organisationId = selectedOrganisationId;
    let active = true;

    async function fetchMembership() {
      try {
        const membership = await getMyOrganisationMembership(organisationId);

        if (active) {
          setMembershipResult({
            organisationId,
            id: membership.id,
            role: membership.role,
            error: "",
          });
        }
      } catch (err) {
        console.error("Failed to load organisation membership:", err);

        if (active) {
          setMembershipResult({
            organisationId,
            id: "",
            role: "",
            error: "Your active organisation membership could not be loaded.",
          });
        }
      }
    }

    void fetchMembership();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId]);

  useEffect(() => {
    if (!selectedOrganisationId || !canManageAssignment) {
      return;
    }

    const organisationId = selectedOrganisationId;
    let active = true;

    async function fetchAssignmentOptions() {
      setIsLoadingAssignmentOptions(true);

      try {
        const [teams, members] = await Promise.all([
          getOrganisationTeams(organisationId),
          getOrganisationMembers(organisationId),
        ]);

        const activeTeams = teams.filter((team) => team.is_active);

        const teamMembershipResults = await Promise.all(
          activeTeams.map(async (team) => ({
            teamId: team.id,
            members: await getTeamMembers(team.id),
          })),
        );

        const membershipMap: Record<string, string[]> = {};

        for (const result of teamMembershipResults) {
          membershipMap[result.teamId] = result.members.map(
            (teamMember) => teamMember.organisation_membership_id,
          );
        }

        if (active) {
          setAssignmentOptionsResult({
            organisationId,
            teams: activeTeams,
            members,
            teamMemberIds: membershipMap,
            error: "",
          });
        }
      } catch (err) {
        console.error("Failed to load assignment options:", err);

        if (active) {
          setAssignmentOptionsResult({
            organisationId,
            teams: [],
            members: [],
            teamMemberIds: {},
            error:
              "Unable to load teams and agents. Refresh the page and try again.",
          });
        }
      } finally {
        if (active) {
          setIsLoadingAssignmentOptions(false);
        }
      }
    }

    void fetchAssignmentOptions();

    return () => {
      active = false;
    };
  }, [selectedOrganisationId, canManageAssignment]);

  useEffect(() => {
    selectedTicketIdRef.current = selectedTicketId;

    if (!selectedTicketId) {
      return;
    }

    const ticketId = selectedTicketId;
    let active = true;

    async function fetchActivities() {
      try {
        const data = await getTicketActivities(ticketId);

        if (active) {
          setActivityResult({
            ticketId,
            activities: data,
          });
        }
      } catch (err) {
        console.error("Failed to load ticket activities:", err);

        if (active) {
          setActivityResult({
            ticketId,
            activities: [],
          });

          setActionError("Unable to load ticket activity history.");
        }
      }
    }

    void fetchActivities();

    return () => {
      active = false;
    };
  }, [selectedTicketId]);

  useEffect(() => {
    if (!selectedTicketId) {
      return;
    }

    const ticketId = selectedTicketId;
    let active = true;

    async function fetchComments() {
      setIsLoadingComments(true);
      setCommentsError("");

      try {
        const data = await getTicketComments(ticketId);

        if (active && selectedTicketIdRef.current === ticketId) {
          setCommentResult({
            ticketId,
            comments: data,
          });
        }
      } catch (err) {
        console.error("Failed to load ticket comments:", err);

        if (active && selectedTicketIdRef.current === ticketId) {
          setCommentsError("Unable to load comments. Please try again.");
        }
      } finally {
        if (active) {
          setIsLoadingComments(false);
        }
      }
    }

    void fetchComments();

    return () => {
      active = false;
    };
  }, [selectedTicketId]);

  async function handleCreateTicket(data: CreateTicketData): Promise<boolean> {
    if (!selectedOrganisationId || !membershipId) {
      return false;
    }

    const organisationId = selectedOrganisationId;

    setIsCreating(true);
    setActionError("");

    try {
      const newTicket = await createOrganisationTicket(organisationId, {
        requester_membership_id: membershipId,
        category_id: data.category_id,
        subject: data.subject,
        description: data.description,
        impact: data.impact,
        urgency: data.urgency,
        source: "WEB",
      });

      setTicketResult((previous) => ({
        organisationId,
        tickets:
          previous?.organisationId === organisationId
            ? [newTicket, ...previous.tickets]
            : [newTicket],
      }));

      setDialogOpen(false);

      return true;
    } catch (err) {
      console.error("Failed to create ticket:", err);
      setActionError(
        "Ticket creation failed. Please check your details and try again.",
      );

      return false;
    } finally {
      setIsCreating(false);
    }
  }

  async function handleStatusChange(ticketId: string, newStatus: string) {
    const currentTicket = tickets.find((ticket) => ticket.id === ticketId);

    if (
      !currentTicket ||
      currentTicket.status === newStatus ||
      updatingTicketId
    ) {
      return;
    }

    setUpdatingTicketId(ticketId);
    setActionError("");

    try {
      const updatedTicket = await updateTicket(ticketId, {
        status: newStatus,
      });

      const organisationId = selectedOrganisationId;

      if (organisationId) {
        setTicketResult((previous) => {
          if (previous?.organisationId !== organisationId) {
            return previous;
          }

          return {
            organisationId,
            tickets: previous.tickets.map((ticket) =>
              ticket.id === ticketId ? updatedTicket : ticket,
            ),
          };
        });
      }

      setSelectedTicket((previous) =>
        previous?.id === ticketId ? updatedTicket : previous,
      );
    } catch (err) {
      console.error("Failed to update ticket:", err);
      setActionError("Unable to update ticket status. Please try again.");
    } finally {
      setUpdatingTicketId("");
    }
  }

  async function handleSaveAssignment() {
    if (!selectedTicket || !canManageAssignment || isSavingAssignment) {
      return;
    }

    if (
      assignmentTeamId &&
      !assignmentTeams.some((team) => team.id === assignmentTeamId)
    ) {
      setAssignmentError("Please select an active team.");
      return;
    }

    if (
      assignmentAgentMembershipId &&
      !eligibleAgents.some((agent) => agent.id === assignmentAgentMembershipId)
    ) {
      setAssignmentError(
        "Please select an active agent who belongs to the selected team.",
      );
      return;
    }

    const ticketId = selectedTicket.id;
    const organisationId = selectedTicket.organisation_id;

    setIsSavingAssignment(true);
    setAssignmentError("");
    setAssignmentSuccess("");

    try {
      const updatedTicket = await assignTicket(ticketId, {
        assigned_team_id: assignmentTeamId || null,
        assigned_agent_membership_id: assignmentAgentMembershipId || null,
      });

      setTicketResult((previous) => {
        if (previous?.organisationId !== organisationId) {
          return previous;
        }

        return {
          organisationId,
          tickets: previous.tickets.map((ticket) =>
            ticket.id === ticketId ? updatedTicket : ticket,
          ),
        };
      });

      if (selectedTicketIdRef.current === ticketId) {
        setSelectedTicket(updatedTicket);
        setAssignmentTeamId(updatedTicket.assigned_team_id ?? "");
        setAssignmentAgentMembershipId(
          updatedTicket.assigned_agent_membership_id ?? "",
        );

        try {
          const updatedActivities = await getTicketActivities(ticketId);

          if (selectedTicketIdRef.current === ticketId) {
            setActivityResult({
              ticketId,
              activities: updatedActivities,
            });
          }
        } catch (activityErr) {
          console.error("Failed to refresh ticket activities:", activityErr);
        }

        setAssignmentSuccess("Ticket assignment updated successfully.");
      }
    } catch (err) {
      console.error("Failed to assign ticket:", err);
      setAssignmentError(
        "Unable to update ticket assignment. Check that the selected agent belongs to the selected team and try again.",
      );
    } finally {
      setIsSavingAssignment(false);
    }
  }

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch = [
      ticket.ticket_number,
      ticket.subject,
      ticket.description,
      ticket.status,
      getPriorityLabel(ticket.priority),
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || ticket.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const summaryCards = [
    {
      label: "Total Tickets",
      value: tickets.length,
      icon: Ticket,
      color: "text-primary",
      background: "bg-primary/10",
    },
    {
      label: "Open Tickets",
      value: tickets.filter((ticket) => ticket.status === "Open").length,
      icon: CircleDot,
      color: "text-orange-600",
      background: "bg-orange-500/10",
    },
    {
      label: "In Progress",
      value: tickets.filter((ticket) => ticket.status === "In Progress").length,
      icon: Clock,
      color: "text-blue-600",
      background: "bg-blue-500/10",
    },
    {
      label: "Resolved",
      value: tickets.filter(
        (ticket) => ticket.status === "Resolved" || ticket.status === "Closed",
      ).length,
      icon: CheckCircle2,
      color: "text-green-600",
      background: "bg-green-500/10",
    },
  ];

  const canGenerateAIReply = ["OWNER", "ADMIN", "AGENT"].includes(
    membershipRole,
  );

  return (
    <div className="tickets-glass relative isolate space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Ticket Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track and manage internal IT support requests.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (selectedOrganisationId) {
                void loadTickets(selectedOrganisationId);
              }
            }}
            disabled={!selectedOrganisationId || isLoading}
            className="glass glass-border inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/5 disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            disabled={!selectedOrganisationId || !membershipId}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-blue-500 px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50"
          >
            <Plus className="size-4" />
            Create Ticket
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 backdrop-blur-xl">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              if (selectedOrganisationId) {
                void loadTickets(selectedOrganisationId);
              }
            }}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {membershipError && (
        <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 px-4 py-3 text-sm text-orange-700 backdrop-blur-xl">
          {membershipError}
        </div>
      )}

      {actionError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 backdrop-blur-xl">
          {actionError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="glass glass-hover group relative overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {card.label}
                </p>

                <div
                  className={`flex size-10 items-center justify-center rounded-xl ${card.background} ${card.color} transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="size-5" />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums transition-all duration-300 group-hover:scale-105">
                {isLoading ? "—" : card.value}
              </p>
            </div>
          );
        })}
      </div>

      <section className="glass-strong glass-border relative overflow-hidden rounded-2xl shadow-xl shadow-primary/5 backdrop-blur-2xl transition-all duration-300">
        <div className="border-b border-white/10 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-semibold">All Tickets</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse, search, filter and update support requests.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="glass-border flex items-center gap-2 rounded-xl border bg-white/10 px-3 backdrop-blur-xl transition-all duration-200 focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/10 dark:bg-white/[0.03]">
                <Search className="size-4 shrink-0 text-muted-foreground" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tickets..."
                  aria-label="Search tickets"
                  className="h-10 min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground sm:w-52"
                />
              </div>

              <div className="glass-border flex items-center gap-2 rounded-xl border bg-white/10 px-3 backdrop-blur-xl transition-all duration-200 focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/10 dark:bg-white/[0.03]">
                <Filter className="size-4 shrink-0 text-muted-foreground" />

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter tickets by status"
                  className="h-10 min-w-0 bg-transparent text-sm outline-none"
                >
                  <option value="All">All</option>
                  {availableStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/20 text-xs uppercase tracking-wider text-muted-foreground backdrop-blur-xl dark:bg-white/[0.03]">
              <tr>
                <th className="px-5 py-4 font-medium">Ticket</th>
                <th className="px-5 py-4 font-medium">Requester</th>
                <th className="px-5 py-4 font-medium">Priority</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium">Created</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/10">
              {filteredTickets.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="group/row transition-all duration-200 hover:bg-primary/[0.04] hover:shadow-[inset_3px_0_0_0_var(--color-primary)]"
                >
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => handleSelectTicket(ticket)}
                      className="text-left"
                    >
                      <span className="font-semibold text-primary transition-colors hover:text-blue-500 hover:underline">
                        {ticket.ticket_number}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {ticket.subject}
                      </span>
                    </button>
                  </td>

                  <td className="px-5 py-4 font-medium">
                    {ticket.requester_membership_id === membershipId
                      ? "You"
                      : "Organisation member"}
                  </td>

                  <td className="px-5 py-4">
                    <span className={getPriorityStyle(ticket.priority)}>
                      {getPriorityLabel(ticket.priority)}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <select
                      value={ticket.status}
                      disabled={updatingTicketId === ticket.id}
                      onChange={(event) =>
                        void handleStatusChange(ticket.id, event.target.value)
                      }
                      aria-label={`Update status for ${ticket.ticket_number}`}
                      className={`rounded-full border-0 px-3 py-1.5 text-xs font-semibold outline-none transition-all duration-200 focus:ring-2 focus:ring-primary/30 disabled:opacity-50 ${getStatusStyle(ticket.status)}`}
                    >
                      {availableStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-5 py-4 text-muted-foreground">
                    {formatDate(ticket.created_at)}
                  </td>
                </tr>
              ))}

              {!isLoading && filteredTickets.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-muted-foreground"
                  >
                    {tickets.length === 0
                      ? "No tickets exist in this organisation yet."
                      : "No tickets match your search or filter."}
                  </td>
                </tr>
              )}

              {isLoading && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-muted-foreground"
                  >
                    Loading tickets from ResolveIQ...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-white/10 px-5 py-4 text-xs text-muted-foreground">
          Showing {filteredTickets.length} of {tickets.length} tickets
        </div>
      </section>

      <CreateTicketDialog
        open={dialogOpen}
        isCreating={isCreating}
        organisationId={selectedOrganisationId ?? ""}
        onClose={() => setDialogOpen(false)}
        onCreate={handleCreateTicket}
      />

      {selectedTicket && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              selectedTicketIdRef.current = null;
              setSelectedTicket(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticket-details-title"
            className="glass-strong glass-border max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl shadow-2xl shadow-black/20 backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ticket Details
                </p>
                <h2
                  id="ticket-details-title"
                  className="mt-1 text-xl font-bold"
                >
                  {selectedTicket.ticket_number}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  selectedTicketIdRef.current = null;
                  setSelectedTicket(null);
                }}
                aria-label="Close ticket details"
                className="rounded-xl p-2 text-muted-foreground transition-all duration-200 hover:rotate-90 hover:bg-primary/10 hover:text-primary"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div>
                <h3 className="text-lg font-semibold">
                  {selectedTicket.subject}
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {selectedTicket.description}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="glass glass-border rounded-xl p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-muted-foreground">Requester</p>
                  <p className="mt-1 font-semibold">
                    {selectedTicket.requester_membership_id === membershipId
                      ? "You"
                      : "Organisation member"}
                  </p>
                </div>

                <div className="glass glass-border rounded-xl p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-muted-foreground">Priority</p>
                  <p
                    className={`mt-1 font-semibold ${getPriorityStyle(selectedTicket.priority)}`}
                  >
                    {getPriorityLabel(selectedTicket.priority)}
                  </p>
                </div>

                <div className="glass glass-border rounded-xl p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-muted-foreground">Impact</p>
                  <p className="mt-1 font-semibold">{selectedTicket.impact}</p>
                </div>

                <div className="glass glass-border rounded-xl p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-muted-foreground">Urgency</p>
                  <p className="mt-1 font-semibold">{selectedTicket.urgency}</p>
                </div>

                <div className="glass glass-border rounded-xl p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Created Date</p>
                  <p className="mt-1 font-semibold">
                    {formatDateTime(selectedTicket.created_at)}
                  </p>
                </div>
              </div>

              {canManageAssignment && (
                <section className="glass glass-border space-y-4 rounded-2xl p-5 shadow-lg shadow-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Users className="size-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Ticket Assignment</h3>
                      <p className="text-xs text-muted-foreground">
                        Assign this ticket to an active support team and agent.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label
                        htmlFor="assignment-team"
                        className="text-sm font-medium"
                      >
                        Assign to team
                      </label>

                      <select
                        id="assignment-team"
                        value={assignmentTeamId}
                        disabled={
                          isLoadingAssignmentOptions || isSavingAssignment
                        }
                        onChange={(event) => {
                          setAssignmentTeamId(event.target.value);
                          setAssignmentAgentMembershipId("");
                          setAssignmentError("");
                          setAssignmentSuccess("");
                        }}
                        className="w-full rounded-xl border border-white/10 bg-white/20 px-3 py-2.5 text-sm outline-none backdrop-blur-xl transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/20 disabled:opacity-50 dark:bg-white/[0.03]"
                      >
                        <option value="">Unassigned team</option>
                        {assignmentTeams.map((team) => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="assignment-agent"
                        className="text-sm font-medium"
                      >
                        Assign to agent
                      </label>

                      <select
                        id="assignment-agent"
                        value={assignmentAgentMembershipId}
                        disabled={
                          !assignmentTeamId ||
                          isLoadingAssignmentOptions ||
                          isSavingAssignment
                        }
                        onChange={(event) => {
                          setAssignmentAgentMembershipId(event.target.value);
                          setAssignmentError("");
                          setAssignmentSuccess("");
                        }}
                        className="w-full rounded-xl border border-white/10 bg-white/20 px-3 py-2.5 text-sm outline-none backdrop-blur-xl transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/20 disabled:opacity-50 dark:bg-white/[0.03]"
                      >
                        <option value="">Unassigned agent</option>

                        {assignmentAgentMembershipId &&
                          !eligibleAgents.some(
                            (agent) => agent.id === assignmentAgentMembershipId,
                          ) && (
                            <option value={assignmentAgentMembershipId}>
                              Current agent (not eligible)
                            </option>
                          )}

                        {eligibleAgents.map((agent) => (
                          <option key={agent.id} value={agent.id}>
                            {agent.full_name} ({agent.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {isLoadingAssignmentOptions && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" />
                      Loading teams and agents...
                    </div>
                  )}

                  {assignmentOptionsError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600"
                    >
                      {assignmentOptionsError}
                    </p>
                  )}

                  {!isLoadingAssignmentOptions &&
                    !assignmentOptionsError &&
                    assignmentTeamId &&
                    eligibleAgents.length === 0 && (
                      <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                        No active agents are available in this team. Add an
                        active AGENT member to the team before assigning it.
                      </p>
                    )}

                  {!isLoadingAssignmentOptions &&
                    !assignmentOptionsError &&
                    assignmentTeams.length === 0 && (
                      <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                        There are no active teams in this organisation yet.
                      </p>
                    )}

                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Current assignment
                    </p>

                    <div className="mt-2 space-y-1 text-sm">
                      <p className="flex items-center gap-2">
                        <Users className="size-4 text-muted-foreground" />
                        <span>
                          {selectedAssignmentTeam?.name ??
                            (selectedTicket.assigned_team_id
                              ? "Previously assigned team"
                              : "No team assigned")}
                        </span>
                      </p>

                      <p className="flex items-center gap-2">
                        <UserRound className="size-4 text-muted-foreground" />
                        <span>
                          {selectedAssignmentAgent?.full_name ??
                            (selectedTicket.assigned_agent_membership_id
                              ? "Previously assigned agent"
                              : "No agent assigned")}
                        </span>
                      </p>
                    </div>
                  </div>

                  {assignmentError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600"
                    >
                      {assignmentError}
                    </p>
                  )}

                  {assignmentSuccess && (
                    <p
                      role="status"
                      className="rounded-xl border border-green-500/20 bg-green-500/5 p-3 text-sm text-green-700 dark:text-green-400"
                    >
                      {assignmentSuccess}
                    </p>
                  )}

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAssignmentTeamId("");
                        setAssignmentAgentMembershipId("");
                        setAssignmentError("");
                        setAssignmentSuccess("");
                      }}
                      disabled={
                        isSavingAssignment ||
                        (!assignmentTeamId && !assignmentAgentMembershipId)
                      }
                      className="glass glass-border inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all hover:bg-primary/5 disabled:opacity-50"
                    >
                      <UserX className="size-4" />
                      Clear selection
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSaveAssignment()}
                      disabled={
                        isSavingAssignment ||
                        isLoadingAssignmentOptions ||
                        Boolean(assignmentOptionsError)
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-blue-500 px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSavingAssignment ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Save className="size-4" />
                      )}
                      {isSavingAssignment ? "Saving..." : "Save Assignment"}
                    </button>
                  </div>
                </section>
              )}

              <div className="glass glass-border rounded-xl p-4">
                <label
                  htmlFor="details-ticket-status"
                  className="text-sm font-semibold"
                >
                  Ticket Status
                </label>

                <select
                  id="details-ticket-status"
                  value={selectedTicket.status}
                  disabled={updatingTicketId === selectedTicket.id}
                  onChange={(event) =>
                    void handleStatusChange(
                      selectedTicket.id,
                      event.target.value,
                    )
                  }
                  className={`mt-2 w-full rounded-xl border bg-white/10 px-3 py-2 text-sm font-semibold outline-none backdrop-blur-xl focus:ring-2 focus:ring-primary/30 dark:bg-white/[0.03] ${getStatusStyle(selectedTicket.status)}`}
                >
                  {availableStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {actionError && (
                <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600">
                  {actionError}
                </p>
              )}

              {canGenerateAIReply && (
                <section className="glass glass-border relative space-y-4 overflow-hidden rounded-2xl p-5 shadow-lg shadow-primary/5">
                  <div className="flex items-center gap-2">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Sparkles className="size-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold">AI Suggested Reply</h3>
                      <p className="text-xs text-muted-foreground">
                        Generate a customer-facing reply using local Ollama AI.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleGenerateAIReply()}
                    disabled={isGeneratingReply}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-blue-500 px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isGeneratingReply ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Sparkles className="size-4" />
                    )}
                    {isGeneratingReply
                      ? "Generating Reply..."
                      : "Generate AI Reply"}
                  </button>

                  {replyError && (
                    <p className="text-sm text-red-600">{replyError}</p>
                  )}

                  {replySuggestion && (
                    <div className="space-y-3">
                      <textarea
                        value={replyDraft}
                        onChange={(event) => {
                          setReplyDraft(event.target.value);
                          setCopySuccess(false);
                        }}
                        rows={7}
                        aria-label="Editable AI suggested reply"
                        className="w-full resize-y rounded-xl border border-white/10 bg-white/20 p-3 text-sm leading-6 outline-none backdrop-blur-xl transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/20 dark:bg-white/[0.03]"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-muted-foreground">
                          Model: {replySuggestion.model} · Context comments:{" "}
                          {replySuggestion.context_comment_count}
                        </p>

                        <button
                          type="button"
                          onClick={() => void handleCopyAIReply()}
                          disabled={!replyDraft.trim()}
                          className="glass glass-border inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 hover:bg-primary/10 disabled:opacity-50"
                        >
                          <Copy className="size-4" />
                          {copySuccess ? "Copied!" : "Copy Reply"}
                        </button>
                      </div>

                      <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                        Human review required. Check and edit this draft before
                        sending it to the requester. ResolveIQ will not send it
                        automatically.
                      </p>
                    </div>
                  )}
                </section>
              )}

              <section className="glass glass-border space-y-4 rounded-2xl p-5 shadow-lg shadow-primary/5">
                <div className="flex items-center gap-2">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MessageSquare className="size-5" />
                  </div>

                  <div>
                    <h3 className="font-semibold">
                      Comments &amp; Internal Notes
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Discuss this ticket and keep relevant updates together.
                    </p>
                  </div>
                </div>

                {commentsError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600"
                  >
                    {commentsError}
                  </div>
                )}

                <div className="space-y-3">
                  {isLoadingComments ? (
                    <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" />
                      Loading comments...
                    </div>
                  ) : comments.length > 0 ? (
                    comments.map((comment) => (
                      <article
                        key={comment.id}
                        className={`rounded-xl border p-4 backdrop-blur-xl ${
                          comment.is_internal
                            ? "border-amber-500/20 bg-amber-500/5"
                            : "border-white/10 bg-white/10 dark:bg-white/[0.03]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">
                              {comment.author_membership_id === membershipId
                                ? "You"
                                : "Organisation member"}
                            </span>

                            {comment.is_internal && (
                              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                Internal note
                              </span>
                            )}
                          </div>

                          <time
                            dateTime={comment.created_at}
                            className="text-xs text-muted-foreground"
                          >
                            {formatDateTime(comment.created_at)}
                          </time>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                          {comment.message}
                        </p>
                      </article>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-6 text-center">
                      <MessageSquare className="mx-auto size-6 text-muted-foreground/60" />
                      <p className="mt-2 text-sm font-medium">
                        No comments yet
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Add the first comment to this ticket.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-white/10 pt-4">
                  <label
                    htmlFor="ticket-comment"
                    className="text-sm font-semibold"
                  >
                    Add a comment
                  </label>

                  <textarea
                    id="ticket-comment"
                    value={commentDraft}
                    onChange={(event) => {
                      setCommentDraft(event.target.value);
                      if (commentsError) {
                        setCommentsError("");
                      }
                    }}
                    placeholder="Write your comment..."
                    rows={4}
                    maxLength={10000}
                    disabled={isSubmittingComment}
                    className="w-full resize-y rounded-xl border border-white/10 bg-white/20 p-3 text-sm leading-6 outline-none backdrop-blur-xl transition-all placeholder:text-muted-foreground/70 focus:border-primary/40 focus:ring-2 focus:ring-primary/20 disabled:opacity-60 dark:bg-white/[0.03]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-2">
                      {canAddInternalNote && (
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                          <input
                            type="checkbox"
                            checked={isInternalNote}
                            onChange={(event) =>
                              setIsInternalNote(event.target.checked)
                            }
                            disabled={isSubmittingComment}
                            className="size-4 rounded border-white/20 accent-primary focus:ring-primary/30"
                          />
                          Internal note
                        </label>
                      )}

                      <p className="text-xs text-muted-foreground">
                        {commentDraft.length}/10000 characters
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleAddComment()}
                      disabled={
                        !commentDraft.trim() ||
                        isSubmittingComment ||
                        (isInternalNote && !canAddInternalNote)
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-blue-500 px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/30 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSubmittingComment ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      {isSubmittingComment
                        ? "Posting..."
                        : isInternalNote
                          ? "Post Internal Note"
                          : "Post Comment"}
                    </button>
                  </div>

                  {isInternalNote && (
                    <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">
                      Internal notes are visible to authorised support staff and
                      are not shown to requesters.
                    </p>
                  )}
                </div>
              </section>

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <History className="size-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Activity History</h3>
                    <p className="text-xs text-muted-foreground">
                      Actual events recorded by ResolveIQ
                    </p>
                  </div>
                </div>

                {isLoadingActivities ? (
                  <p className="text-sm text-muted-foreground">
                    Loading activity history...
                  </p>
                ) : (
                  <div className="relative space-y-5 border-l-2 border-muted pl-5">
                    {activities.map((activity) => (
                      <div key={activity.id} className="relative">
                        <span className="absolute -left-[27px] top-1 flex size-4 items-center justify-center rounded-full border-2 border-background bg-primary">
                          <Activity className="size-2 text-primary-foreground" />
                        </span>

                        <p className="text-sm font-medium">
                          {activity.description}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDateTime(activity.created_at)}
                        </p>
                      </div>
                    ))}

                    {activities.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        No activity recorded yet.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-white/10 p-5">
              <button
                type="button"
                onClick={() => {
                  selectedTicketIdRef.current = null;
                  setSelectedTicket(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-blue-500 px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
              >
                <Eye className="size-4" />
                Close Details
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
