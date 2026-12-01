import { api } from "./api";

export type ArticleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface KnowledgeArticle {
  id: string;
  organisation_id: string;
  author_membership_id: string;
  title: string;
  summary: string | null;
  content: string;
  status: ArticleStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeArticleCreate {
  title: string;
  summary: string | null;
  content: string;
}

export interface KnowledgeArticleUpdate {
  title?: string;
  summary?: string | null;
  content?: string;
  status?: ArticleStatus;
}

export async function getKnowledgeArticles(
  organisationId: string,
  status?: ArticleStatus,
): Promise<KnowledgeArticle[]> {
  const response = await api.get<KnowledgeArticle[]>(
    `/organisations/${organisationId}/knowledge-articles`,
    { params: status ? { article_status: status } : {} },
  );

  return response.data;
}

export async function getKnowledgeArticle(
  organisationId: string,
  articleId: string,
): Promise<KnowledgeArticle> {
  const response = await api.get<KnowledgeArticle>(
    `/organisations/${organisationId}/knowledge-articles/${articleId}`,
  );

  return response.data;
}

export async function createKnowledgeArticle(
  organisationId: string,
  data: KnowledgeArticleCreate,
): Promise<KnowledgeArticle> {
  const response = await api.post<KnowledgeArticle>(
    `/organisations/${organisationId}/knowledge-articles`,
    data,
  );

  return response.data;
}

export async function updateKnowledgeArticle(
  organisationId: string,
  articleId: string,
  data: KnowledgeArticleUpdate,
): Promise<KnowledgeArticle> {
  const response = await api.patch<KnowledgeArticle>(
    `/organisations/${organisationId}/knowledge-articles/${articleId}`,
    data,
  );

  return response.data;
}
