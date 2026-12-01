from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class GlobalSearchTicketResult(BaseModel):
    id: UUID
    ticket_number: str
    subject: str
    status: str
    priority: str


class GlobalSearchUserResult(BaseModel):
    id: UUID
    membership_id: UUID
    full_name: str
    email: str
    role: str


class GlobalSearchArticleResult(BaseModel):
    id: UUID
    title: str
    summary: str | None
    status: str
    updated_at: datetime


class GlobalSearchResponse(BaseModel):
    query: str
    tickets: list[GlobalSearchTicketResult]
    users: list[GlobalSearchUserResult]
    articles: list[GlobalSearchArticleResult]
