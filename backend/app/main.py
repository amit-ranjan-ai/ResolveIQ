import asyncio
import logging
from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError

from app.api.v1.router import api_router
from app.core.config import settings
from app.db.session import SessionLocal
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User
from app.services.valkey_pubsub import notification_event_stream
from app.services.websocket_manager import manager

logger = logging.getLogger(__name__)


def has_active_notification_recipient(
    membership_id: UUID,
) -> bool:
    """Check whether a notification recipient still has active access."""

    try:
        with SessionLocal() as db:
            recipient = db.scalar(
                select(OrganisationMembership.id)
                .join(
                    User,
                    User.id == OrganisationMembership.user_id,
                )
                .join(
                    Organisation,
                    Organisation.id == OrganisationMembership.organisation_id,
                )
                .where(
                    OrganisationMembership.id == membership_id,
                    OrganisationMembership.is_active.is_(True),
                    User.is_active.is_(True),
                    Organisation.status == "ACTIVE",
                )
            )

            return recipient is not None

    except SQLAlchemyError:
        logger.exception(
            "Could not verify notification recipient access for membership %s.",
            membership_id,
        )
        return False


async def listen_for_notification_events() -> None:
    """Forward Valkey notification events to authorised WebSocket members."""

    async for event in notification_event_stream():
        try:
            recipient_membership_id = UUID(event["recipient_membership_id"])
            notification = event["notification"]

            if not isinstance(notification, dict):
                logger.warning("Invalid notification payload received.")
                continue

            if not has_active_notification_recipient(recipient_membership_id):
                logger.info(
                    "Skipping notification delivery to inactive or "
                    "unauthorised membership %s.",
                    recipient_membership_id,
                )
                continue

            await manager.send_to_member(
                recipient_membership_id,
                {
                    "type": "NEW_NOTIFICATION",
                    "notification": notification,
                },
            )

        except (KeyError, ValueError, TypeError):
            logger.warning("Received an invalid notification event from Valkey.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start and stop the Valkey notification listener."""

    notification_task = asyncio.create_task(listen_for_notification_events())

    logger.info("ResolveIQ notification listener started.")

    try:
        yield
    finally:
        notification_task.cancel()

        try:
            await notification_task
        except asyncio.CancelledError:
            pass

        logger.info("ResolveIQ notification listener stopped.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered Support and IT Operations Intelligence Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "https://resolve-iq-tau.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    api_router,
    prefix=settings.API_V1_PREFIX,
)


@app.get("/")
def root():
    return {
        "message": "Welcome to ResolveIQ API",
        "status": "running",
        "version": settings.APP_VERSION,
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": settings.APP_NAME,
    }
