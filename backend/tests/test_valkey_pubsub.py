import asyncio
from unittest.mock import AsyncMock
from uuid import uuid4

from app.main import listen_for_notification_events
from app.services.websocket_manager import ConnectionManager


def test_listener_forwards_valkey_notification(monkeypatch):
    membership_id = uuid4()

    notification_payload = {
        "id": str(uuid4()),
        "notification_type": "SLA_BREACHED",
        "title": "SLA deadline breached",
        "message": "A ticket has breached its SLA deadline.",
        "ticket_id": str(uuid4()),
    }

    async def fake_notification_event_stream():
        yield {
            "recipient_membership_id": str(membership_id),
            "notification": notification_payload,
        }

    send_to_member = AsyncMock()

    monkeypatch.setattr(
        "app.main.notification_event_stream",
        fake_notification_event_stream,
    )

    monkeypatch.setattr(
        "app.main.has_active_notification_recipient",
        lambda recipient_id: recipient_id == membership_id,
    )

    monkeypatch.setattr(
        "app.main.manager.send_to_member",
        send_to_member,
    )

    asyncio.run(listen_for_notification_events())

    send_to_member.assert_awaited_once_with(
        membership_id,
        {
            "type": "NEW_NOTIFICATION",
            "notification": notification_payload,
        },
    )


def test_unexpected_websocket_error_does_not_interrupt_other_connections():
    connection_manager = ConnectionManager()
    membership_id = uuid4()

    failed_websocket = AsyncMock()
    failed_websocket.send_json.side_effect = ValueError(
        "Unexpected WebSocket delivery error"
    )

    working_websocket = AsyncMock()

    connection_manager.connect(membership_id, failed_websocket)
    connection_manager.connect(membership_id, working_websocket)

    message = {
        "type": "NEW_NOTIFICATION",
        "notification": {
            "title": "SLA deadline breached",
        },
    }

    asyncio.run(
        connection_manager.send_to_member(
            membership_id,
            message,
        )
    )

    failed_websocket.send_json.assert_awaited_once_with(message)
    working_websocket.send_json.assert_awaited_once_with(message)

    assert connection_manager.active_connections[membership_id] == {working_websocket}

    next_message = {
        "type": "NEW_NOTIFICATION",
        "notification": {
            "title": "Another notification",
        },
    }

    asyncio.run(
        connection_manager.send_to_member(
            membership_id,
            next_message,
        )
    )

    assert working_websocket.send_json.await_count == 2
    working_websocket.send_json.assert_awaited_with(next_message)
