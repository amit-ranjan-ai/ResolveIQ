from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.authorization import require_organisation_roles
from app.db.dependencies import get_db
from app.models.knowledge_article import KnowledgeArticle
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.schemas.knowledge_article import (
    KnowledgeArticleCreate,
    KnowledgeArticleResponse,
    KnowledgeArticleUpdate,
)

router = APIRouter(tags=["Knowledge Base"])

EDITOR_ROLES = ("OWNER", "ADMIN", "AGENT")
VIEWER_ROLES = ("OWNER", "ADMIN", "AGENT", "REQUESTER")


def get_active_organisation(
    organisation_id: UUID,
    db: Session,
) -> Organisation:
    organisation = db.get(Organisation, organisation_id)

    if organisation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organisation not found.",
        )

    if organisation.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Knowledge articles cannot be modified for an inactive or suspended organisation.",
        )

    return organisation


def get_article_or_404(
    organisation_id: UUID,
    article_id: UUID,
    db: Session,
) -> KnowledgeArticle:
    article = db.scalar(
        select(KnowledgeArticle).where(
            KnowledgeArticle.id == article_id,
            KnowledgeArticle.organisation_id == organisation_id,
        )
    )

    if article is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Knowledge article not found.",
        )

    return article


@router.post(
    "/organisations/{organisation_id}/knowledge-articles",
    response_model=KnowledgeArticleResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_knowledge_article(
    organisation_id: UUID,
    article_data: KnowledgeArticleCreate,
    db: Annotated[Session, Depends(get_db)],
    current_membership: Annotated[
        OrganisationMembership,
        Depends(require_organisation_roles(*EDITOR_ROLES)),
    ],
):
    get_active_organisation(organisation_id, db)

    article = KnowledgeArticle(
        organisation_id=organisation_id,
        author_membership_id=current_membership.id,
        **article_data.model_dump(),
    )

    db.add(article)
    db.commit()
    db.refresh(article)

    return article


@router.get(
    "/organisations/{organisation_id}/knowledge-articles",
    response_model=list[KnowledgeArticleResponse],
)
def get_knowledge_articles(
    organisation_id: UUID,
    db: Annotated[Session, Depends(get_db)],
    current_membership: Annotated[
        OrganisationMembership,
        Depends(require_organisation_roles(*VIEWER_ROLES)),
    ],
    article_status: str | None = None,
):
    if article_status is not None and article_status not in (
        "DRAFT",
        "PUBLISHED",
        "ARCHIVED",
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Invalid article status.",
        )

    statement = select(KnowledgeArticle).where(
        KnowledgeArticle.organisation_id == organisation_id,
    )

    if current_membership.role == "REQUESTER":
        statement = statement.where(
            KnowledgeArticle.status == "PUBLISHED",
        )
    elif article_status is not None:
        statement = statement.where(
            KnowledgeArticle.status == article_status,
        )

    statement = statement.order_by(
        KnowledgeArticle.updated_at.desc(),
    )

    return db.scalars(statement).all()


@router.get(
    "/organisations/{organisation_id}/knowledge-articles/{article_id}",
    response_model=KnowledgeArticleResponse,
)
def get_knowledge_article(
    organisation_id: UUID,
    article_id: UUID,
    db: Annotated[Session, Depends(get_db)],
    current_membership: Annotated[
        OrganisationMembership,
        Depends(require_organisation_roles(*VIEWER_ROLES)),
    ],
):
    article = get_article_or_404(
        organisation_id,
        article_id,
        db,
    )

    if current_membership.role == "REQUESTER" and article.status != "PUBLISHED":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Knowledge article not found.",
        )

    return article


@router.patch(
    "/organisations/{organisation_id}/knowledge-articles/{article_id}",
    response_model=KnowledgeArticleResponse,
)
def update_knowledge_article(
    organisation_id: UUID,
    article_id: UUID,
    article_data: KnowledgeArticleUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_membership: Annotated[
        OrganisationMembership,
        Depends(require_organisation_roles(*EDITOR_ROLES)),
    ],
):
    get_active_organisation(organisation_id, db)

    article = get_article_or_404(
        organisation_id,
        article_id,
        db,
    )

    update_data = article_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one field must be provided for update.",
        )

    new_status = update_data.get("status")

    if new_status == "PUBLISHED" and article.status != "PUBLISHED":
        article.published_at = datetime.now(UTC)

    for field, value in update_data.items():
        setattr(article, field, value)

    db.commit()
    db.refresh(article)

    return article
