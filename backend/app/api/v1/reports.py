from datetime import UTC, date, datetime, timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.authorization import check_membership_roles
from app.core.dependencies import get_current_user
from app.db.dependencies import get_db
from app.models.organisation import Organisation
from app.models.user import User
from app.schemas.reports import ReportsResponse
from app.services.reports import build_reports

router = APIRouter(tags=["Reports"])


@router.get(
    "/organisations/{organisation_id}/reports",
    response_model=ReportsResponse,
)
def get_organisation_reports(
    organisation_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    days: Annotated[int | None, Query(ge=1)] = None,
    start_date: date | None = None,
    end_date: date | None = None,
) -> ReportsResponse:
    """Get organisation-wide reports and insights."""

    check_membership_roles(
        organisation_id=organisation_id,
        current_user=current_user,
        db=db,
        allowed_roles=("OWNER", "ADMIN"),
    )

    organisation = db.get(Organisation, organisation_id)

    if organisation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organisation not found.",
        )

    if organisation.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organisation is not active.",
        )

    if days is not None and days not in (7, 30, 90):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Days must be 7, 30, or 90.",
        )

    if (start_date is None) != (end_date is None):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Both start_date and end_date are required for a custom range.",
        )

    if days is not None and start_date is not None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Use either days or a custom date range, not both.",
        )

    if start_date is None and end_date is None:
        selected_days = days or 30
        end_date = datetime.now(UTC).date()
        start_date = end_date - timedelta(days=selected_days - 1)

    if start_date is None or end_date is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="A valid reporting date range is required.",
        )

    if end_date < start_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="end_date must be on or after start_date.",
        )

    if (end_date - start_date).days > 365:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Custom reporting range cannot exceed 366 days.",
        )

    return build_reports(
        organisation_id=organisation_id,
        db=db,
        start_date=start_date,
        end_date=end_date,
    )
