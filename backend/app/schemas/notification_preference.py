from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class NotificationPreferenceUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    ticket_assignments: bool = True
    ticket_status_changes: bool = True
    ticket_comments: bool = True
    sla_alerts: bool = True


class NotificationPreferenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organisation_id: UUID
    membership_id: UUID
    ticket_assignments: bool
    ticket_status_changes: bool
    ticket_comments: bool
    sla_alerts: bool
    created_at: datetime
    updated_at: datetime
