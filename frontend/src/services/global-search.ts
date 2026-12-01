import { api } from "./api";

export interface GlobalSearchTicketResult {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
}

export interface GlobalSearchUserResult {
  id: string;
  membership_id: string;
  full_name: string;
  email: string;
  role: string;
}

export interface GlobalSearchArticleResult {
  id: string;
  title: string;
  summary: string | null;
  status: string;
  updated_at: string;
}

export interface GlobalSearchResponse {
  query: string;
  tickets: GlobalSearchTicketResult[];
  users: GlobalSearchUserResult[];
  articles: GlobalSearchArticleResult[];
}

export async function searchOrganisation(
  organisationId: string,
  query: string,
): Promise<GlobalSearchResponse> {
  const response = await api.get<GlobalSearchResponse>(
    `/organisations/${organisationId}/search`,
    {
      params: { q: query },
    },
  );

  return response.data;
}
