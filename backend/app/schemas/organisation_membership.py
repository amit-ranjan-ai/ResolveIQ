from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, model_validator

MembershipRole = Literal["OWNER", "ADMIN", "AGENT", "REQUESTER"]


class OrganisationMembershipCreate(BaseModel):
    user_id: UUID
    role: MembershipRole


class OrganisationMembershipUpdate(BaseModel):
    role: MembershipRole | None = None
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_update(self):
        if self.role is None and self.is_active is None:
            raise ValueError("At least one field must be provided.")

        return self


class OrganisationMembershipResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organisation_id: UUID
    user_id: UUID
    role: str
    is_active: bool


class OrganisationMemberListResponse(BaseModel):
    id: UUID
    organisation_id: UUID
    user_id: UUID
    full_name: str
    email: str
    user_is_active: bool
    role: str
    is_active: bool
    created_at: datetime
    updated_at: datetime
