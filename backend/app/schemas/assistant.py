from uuid import UUID

from pydantic import BaseModel, Field


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=2, max_length=2000)


class AssistantSource(BaseModel):
    article_id: UUID
    title: str
    summary: str | None = None


class AssistantChatResponse(BaseModel):
    message: str
    answer: str
    sources: list[AssistantSource] = Field(default_factory=list)
    response_type: str
    requires_human_review: bool = True
