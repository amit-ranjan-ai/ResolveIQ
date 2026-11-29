import { api } from "./api";

export interface TicketComment {
  id: string;
  organisation_id: string;
  ticket_id: string;
  author_membership_id: string;
  message: string;
  is_internal: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTicketCommentPayload {
  message: string;
  is_internal: boolean;
}

export async function getTicketComments(
  ticketId: string,
): Promise<TicketComment[]> {
  const response = await api.get<TicketComment[]>(
    `/tickets/${ticketId}/comments`,
  );

  return response.data;
}

export async function createTicketComment(
  ticketId: string,
  payload: CreateTicketCommentPayload,
): Promise<TicketComment> {
  const response = await api.post<TicketComment>(
    `/tickets/${ticketId}/comments`,
    payload,
  );

  return response.data;
}
