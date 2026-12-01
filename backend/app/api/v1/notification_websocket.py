import asyncio
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.jwt import verify_access_token
from app.db.dependencies import get_db
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User
from app.services.websocket_manager import manager

router = APIRouter(tags=["Notification WebSocket"])

AUTHENTICATION_TIMEOUT_SECONDS = 10
ACCESS_REVALIDATION_INTERVAL_SECONDS = 30


def has_active_websocket_access(
    db: Session,
    organisation_id: UUID,
    user_id: UUID,
    membership_id: UUID,
) -> bool:
    """Check whether an established WebSocket still has valid access."""

    db.expire_all()

    organisation = db.get(Organisation, organisation_id)

    if organisation is None or organisation.status != "ACTIVE":
        return False

    user = db.get(User, user_id)

    if user is None or not user.is_active:
        return False

    membership = db.scalar(
        select(OrganisationMembership).where(
            OrganisationMembership.id == membership_id,
            OrganisationMembership.organisation_id == organisation_id,
            OrganisationMembership.user_id == user_id,
            OrganisationMembership.is_active.is_(True),
            OrganisationMembership.role.in_(("OWNER", "ADMIN", "AGENT", "REQUESTER")),
        )
    )

    return membership is not None


@router.websocket("/organisations/{organisation_id}/notifications/ws")
async def notification_websocket(
    websocket: WebSocket,
    organisation_id: UUID,
    db: Annotated[Session, Depends(get_db)],
) -> None:
    """Authenticate and connect a member to live notifications."""

    await websocket.accept()

    membership_id = None

    try:
        try:
            authentication = await asyncio.wait_for(
                websocket.receive_json(),
                timeout=AUTHENTICATION_TIMEOUT_SECONDS,
            )
        except TimeoutError:
            await websocket.close(code=1008)
            return

        if not isinstance(authentication, dict):
            await websocket.close(code=1008)
            return

        token = authentication.get("token")

        if not isinstance(token, str) or not token:
            await websocket.close(code=1008)
            return

        user_id = verify_access_token(token)

        if user_id is None:
            await websocket.close(code=1008)
            return

        try:
            parsed_user_id = UUID(user_id)
        except ValueError:
            await websocket.close(code=1008)
            return

        db.expire_all()

        organisation = db.get(Organisation, organisation_id)
        user = db.get(User, parsed_user_id)

        if (
            organisation is None
            or organisation.status != "ACTIVE"
            or user is None
            or not user.is_active
        ):
            await websocket.close(code=1008)
            return

        membership = db.scalar(
            select(OrganisationMembership).where(
                OrganisationMembership.organisation_id == organisation_id,
                OrganisationMembership.user_id == parsed_user_id,
                OrganisationMembership.is_active.is_(True),
                OrganisationMembership.role.in_(
                    ("OWNER", "ADMIN", "AGENT", "REQUESTER")
                ),
            )
        )

        if membership is None:
            await websocket.close(code=1008)
            return

        membership_id = membership.id

        manager.connect(membership_id, websocket)

        await websocket.send_json(
            {
                "type": "CONNECTED",
                "message": "Connected to live notifications.",
            }
        )

        while True:
            try:
                await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=ACCESS_REVALIDATION_INTERVAL_SECONDS,
                )
            except TimeoutError:
                pass

            if not has_active_websocket_access(
                db,
                organisation_id,
                parsed_user_id,
                membership_id,
            ):
                await websocket.close(
                    code=1008,
                    reason="Organisation access is no longer active.",
                )
                return

    except WebSocketDisconnect:
        pass

    finally:
        if membership_id is not None:
            manager.disconnect(membership_id, websocket)
