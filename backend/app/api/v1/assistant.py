from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.authorization import require_organisation_roles
from app.db.dependencies import get_db
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
)
from app.services.assistant_service import build_assistant_response

router = APIRouter(tags=["AI Assistant"])


@router.post(
    "/organisations/{organisation_id}/assistant/chat",
    response_model=AssistantChatResponse,
    summary="Chat with the ResolveIQ AI Assistant",
    description=(
        "Provides organisation-scoped IT support guidance using published "
        "Knowledge Base articles and built-in troubleshooting guidance. "
        "Does not modify tickets or perform actions automatically."
    ),
)
def chat_with_assistant(
    organisation_id: UUID,
    chat_request: AssistantChatRequest,
    db: Annotated[Session, Depends(get_db)],
    current_membership: Annotated[
        OrganisationMembership,
        Depends(
            require_organisation_roles(
                "OWNER",
                "ADMIN",
                "AGENT",
                "REQUESTER",
            )
        ),
    ],
):
    organisation = db.get(Organisation, organisation_id)

    if organisation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organisation not found.",
        )

    if organisation.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="AI Assistant is unavailable for an inactive or suspended organisation.",
        )

    result = build_assistant_response(
        db=db,
        organisation_id=organisation_id,
        message=chat_request.message.strip(),
    )

    return result
