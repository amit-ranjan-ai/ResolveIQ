import { api } from "./api";

export interface AssistantChatRequest {
  message: string;
}

export interface AssistantSource {
  article_id: string;
  title: string;
  summary: string | null;
}

export interface AssistantChatResponse {
  message: string;
  answer: string;
  sources: AssistantSource[];
  response_type: "KNOWLEDGE_BASE" | "BUILT_IN_GUIDANCE";
  requires_human_review: boolean;
}

export async function sendAssistantMessage(
  organisationId: string,
  message: string,
): Promise<AssistantChatResponse> {
  const response = await api.post<AssistantChatResponse>(
    `/organisations/${organisationId}/assistant/chat`,
    { message },
    { timeout: 30000 },
  );

  return response.data;
}
