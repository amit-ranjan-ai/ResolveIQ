import asyncio
import uuid
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker
from starlette.websockets import WebSocket, WebSocketDisconnect

import app.main as main_module
import app.models
from app.api.v1 import notification_websocket as websocket_module
from app.core.jwt import create_access_token
from app.db.base import Base
from app.db.dependencies import get_db
from app.main import app
from app.models.organisation import Organisation
from app.models.organisation_membership import OrganisationMembership
from app.models.user import User


@pytest.fixture
def db_session_factory(tmp_path):
    test_engine = create_engine(
        URL.create(
            "sqlite+pysqlite",
            database=str(tmp_path / "test.db"),
        ),
        connect_args={"check_same_thread": False},
    )

    Base.metadata.create_all(bind=test_engine)

    testing_session_local = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    def override_get_db():
        db = testing_session_local()

        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    yield testing_session_local

    app.dependency_overrides.clear()
    test_engine.dispose()


@pytest.fixture
def client(db_session_factory):
    with TestClient(app) as test_client:
        yield test_client


def create_websocket_context(db_session_factory):
    with db_session_factory() as db:
        organisation = Organisation(
            name="WebSocket Security Organisation",
            slug=f"websocket-security-{uuid.uuid4().hex[:8]}",
            status="ACTIVE",
        )
        db.add(organisation)
        db.flush()

        user = User(
            full_name="WebSocket Security User",
            email=f"websocket-security-{uuid.uuid4()}@example.com",
            password_hash="test-password-hash",
        )
        db.add(user)
        db.flush()

        membership = OrganisationMembership(
            organisation_id=organisation.id,
            user_id=user.id,
            role="OWNER",
            is_active=True,
        )
        db.add(membership)
        db.commit()

        return {
            "organisation_id": str(organisation.id),
            "user_id": str(user.id),
            "membership_id": str(membership.id),
            "access_token": create_access_token(str(user.id)),
        }


def assert_websocket_disconnect(websocket: WebSocket) -> None:
    with pytest.raises(WebSocketDisconnect):
        websocket.receive_json()


@pytest.mark.parametrize("organisation_status", ["INACTIVE", "SUSPENDED"])
def test_websocket_rejects_non_active_organisation(
    client,
    db_session_factory,
    organisation_status,
):
    context = create_websocket_context(db_session_factory)

    with db_session_factory() as db:
        organisation = db.get(
            Organisation,
            uuid.UUID(context["organisation_id"]),
        )
        organisation.status = organisation_status
        db.commit()

    with client.websocket_connect(
        f"/api/v1/organisations/{context['organisation_id']}/notifications/ws"
    ) as websocket:
        websocket.send_json({"token": context["access_token"]})
        assert_websocket_disconnect(websocket)


def test_websocket_rejects_missing_authentication_with_timeout(
    client,
    db_session_factory,
    monkeypatch,
):
    context = create_websocket_context(db_session_factory)

    monkeypatch.setattr(
        websocket_module,
        "AUTHENTICATION_TIMEOUT_SECONDS",
        0.01,
    )

    with client.websocket_connect(
        f"/api/v1/organisations/{context['organisation_id']}/notifications/ws"
    ) as websocket:
        assert_websocket_disconnect(websocket)


@pytest.mark.parametrize(
    "access_to_revoke",
    ["organisation", "user", "membership"],
)
def test_websocket_closes_when_access_is_revoked(
    client,
    db_session_factory,
    monkeypatch,
    access_to_revoke,
):
    context = create_websocket_context(db_session_factory)

    monkeypatch.setattr(
        websocket_module,
        "ACCESS_REVALIDATION_INTERVAL_SECONDS",
        0.01,
    )

    with client.websocket_connect(
        f"/api/v1/organisations/{context['organisation_id']}/notifications/ws"
    ) as websocket:
        websocket.send_json({"token": context["access_token"]})

        assert websocket.receive_json() == {
            "type": "CONNECTED",
            "message": "Connected to live notifications.",
        }

        with db_session_factory() as db:
            if access_to_revoke == "organisation":
                organisation = db.get(
                    Organisation,
                    uuid.UUID(context["organisation_id"]),
                )
                organisation.status = "SUSPENDED"

            elif access_to_revoke == "user":
                user = db.get(
                    User,
                    uuid.UUID(context["user_id"]),
                )
                user.is_active = False

            else:
                membership = db.get(
                    OrganisationMembership,
                    uuid.UUID(context["membership_id"]),
                )
                membership.is_active = False

            db.commit()

        assert_websocket_disconnect(websocket)


def run_notification_listener(
    monkeypatch,
    db_session_factory,
    membership_id,
    notification_payload,
):
    async def fake_notification_event_stream():
        yield {
            "recipient_membership_id": str(membership_id),
            "notification": notification_payload,
        }

    send_to_member = AsyncMock()

    monkeypatch.setattr(
        main_module,
        "SessionLocal",
        db_session_factory,
    )
    monkeypatch.setattr(
        main_module,
        "notification_event_stream",
        fake_notification_event_stream,
    )
    monkeypatch.setattr(
        main_module.manager,
        "send_to_member",
        send_to_member,
    )

    asyncio.run(main_module.listen_for_notification_events())

    return send_to_member


def test_notification_listener_delivers_to_active_recipient(
    db_session_factory,
    monkeypatch,
):
    context = create_websocket_context(db_session_factory)
    membership_id = uuid.UUID(context["membership_id"])

    notification_payload = {
        "id": str(uuid.uuid4()),
        "notification_type": "SLA_BREACHED",
        "title": "SLA deadline breached",
    }

    send_to_member = run_notification_listener(
        monkeypatch,
        db_session_factory,
        membership_id,
        notification_payload,
    )

    send_to_member.assert_awaited_once_with(
        membership_id,
        {
            "type": "NEW_NOTIFICATION",
            "notification": notification_payload,
        },
    )


@pytest.mark.parametrize(
    ("access_to_revoke", "organisation_status"),
    [
        ("user", None),
        ("membership", None),
        ("organisation", "INACTIVE"),
        ("organisation", "SUSPENDED"),
    ],
)
def test_notification_listener_skips_revoked_recipient(
    db_session_factory,
    monkeypatch,
    access_to_revoke,
    organisation_status,
):
    context = create_websocket_context(db_session_factory)

    with db_session_factory() as db:
        if access_to_revoke == "user":
            user = db.get(
                User,
                uuid.UUID(context["user_id"]),
            )
            user.is_active = False

        elif access_to_revoke == "membership":
            membership = db.get(
                OrganisationMembership,
                uuid.UUID(context["membership_id"]),
            )
            membership.is_active = False

        else:
            organisation = db.get(
                Organisation,
                uuid.UUID(context["organisation_id"]),
            )
            organisation.status = organisation_status

        db.commit()

    notification_payload = {
        "id": str(uuid.uuid4()),
        "notification_type": "SLA_BREACHED",
        "title": "SLA deadline breached",
    }

    send_to_member = run_notification_listener(
        monkeypatch,
        db_session_factory,
        uuid.UUID(context["membership_id"]),
        notification_payload,
    )

    send_to_member.assert_not_awaited()
