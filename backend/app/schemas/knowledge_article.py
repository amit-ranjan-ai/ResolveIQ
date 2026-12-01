from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

ArticleStatus = Literal["DRAFT", "PUBLISHED", "ARCHIVED"]


class KnowledgeArticleCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    summary: str | None = Field(default=None, max_length=500)
    content: str = Field(min_length=10)


class KnowledgeArticleUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    summary: str | None = Field(default=None, max_length=500)
    content: str | None = Field(default=None, min_length=10)
    status: ArticleStatus | None = None

    @field_validator("title", "content", "status", mode="before")
    @classmethod
    def reject_null_values(cls, value):
        if value is None:
            raise ValueError("This field cannot be null.")

        return value


class KnowledgeArticleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organisation_id: UUID
    author_membership_id: UUID
    title: str
    summary: str | None
    content: str
    status: ArticleStatus
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime
