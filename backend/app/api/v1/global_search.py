from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.authorization import check_membership_roles
from app.core.dependencies import get_current_user
from app.db.dependencies import get_db
from app.models.knowledge_article import KnowledgeArticle
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.team_membership import TeamMembership
from app.models.ticket import Ticket
from app.models.user import User
from app.schemas.global_search import (
    GlobalSearchArticleResult,
    GlobalSearchResponse,
    GlobalSearchTicketResult,
    GlobalSearchUserResult,
)

router = APIRouter(tags=["Global Search"])

RESULT_LIMIT = 5


@router.get(
    "/organisations/{organisation_id}/search",
    response_model=GlobalSearchResponse,
)
def global_search(
    organisation_id: UUID,
    q: Annotated[str, Query(min_length=2, max_length=100)],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> GlobalSearchResponse:
    """Search tickets, organisation users, and knowledge articles."""

    organisation = db.get(Organisation, organisation_id)

    if organisation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organisation not found.",
        )

    current_membership = check_membership_roles(
        organisation_id,
        current_user,
        db,
        ("OWNER", "ADMIN", "AGENT", "REQUESTER"),
    )

    search_term = f"%{q.strip()}%"

    if len(q.strip()) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Search query must contain at least 2 non-whitespace characters.",
        )

    # ---------------------------------------------------------
    # Ticket search with existing ticket visibility rules
    # ---------------------------------------------------------

    ticket_query = select(Ticket).where(
        Ticket.organisation_id == organisation_id,
        or_(
            Ticket.ticket_number.ilike(search_term),
            Ticket.subject.ilike(search_term),
            Ticket.description.ilike(search_term),
        ),
    )

    if current_membership.role == "REQUESTER":
        ticket_query = ticket_query.where(
            Ticket.requester_membership_id == current_membership.id
        )

    elif current_membership.role == "AGENT":
        team_ids = select(TeamMembership.team_id).where(
            TeamMembership.organisation_id == organisation_id,
            TeamMembership.organisation_membership_id == current_membership.id,
        )

        ticket_query = ticket_query.where(
            or_(
                Ticket.assigned_agent_membership_id == current_membership.id,
                Ticket.assigned_team_id.in_(team_ids),
            )
        )

    ticket_records = db.scalars(
        ticket_query.order_by(Ticket.updated_at.desc()).limit(RESULT_LIMIT)
    ).all()

    tickets = [
        GlobalSearchTicketResult(
            id=ticket.id,
            ticket_number=ticket.ticket_number,
            subject=ticket.subject,
            status=ticket.status,
            priority=ticket.priority,
        )
        for ticket in ticket_records
    ]

    # ---------------------------------------------------------
    # Organisation user search
    # ---------------------------------------------------------

    user_query = (
        select(OrganisationMembership, User)
        .join(
            User,
            User.id == OrganisationMembership.user_id,
        )
        .where(
            OrganisationMembership.organisation_id == organisation_id,
            OrganisationMembership.is_active.is_(True),
            User.is_active.is_(True),
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
            ),
        )
    )

    if current_membership.role == "REQUESTER":
        user_query = user_query.where(
            OrganisationMembership.id == current_membership.id
        )

    user_records = db.execute(
        user_query.order_by(User.full_name.asc()).limit(RESULT_LIMIT)
    ).all()

    users = [
        GlobalSearchUserResult(
            id=user.id,
            membership_id=membership.id,
            full_name=user.full_name,
            email=user.email,
            role=membership.role,
        )
        for membership, user in user_records
    ]

    # ---------------------------------------------------------
    # Knowledge article search with visibility restrictions
    # ---------------------------------------------------------

    article_query = select(KnowledgeArticle).where(
        KnowledgeArticle.organisation_id == organisation_id,
        or_(
            KnowledgeArticle.title.ilike(search_term),
            KnowledgeArticle.summary.ilike(search_term),
            KnowledgeArticle.content.ilike(search_term),
        ),
    )

    if current_membership.role == "REQUESTER":
        article_query = article_query.where(KnowledgeArticle.status == "PUBLISHED")

    article_records = db.scalars(
        article_query.order_by(KnowledgeArticle.updated_at.desc()).limit(RESULT_LIMIT)
    ).all()

    articles = [
        GlobalSearchArticleResult(
            id=article.id,
            title=article.title,
            summary=article.summary,
            status=article.status,
            updated_at=article.updated_at,
        )
        for article in article_records
    ]

    return GlobalSearchResponse(
        query=q.strip(),
        tickets=tickets,
        users=users,
        articles=articles,
    )
