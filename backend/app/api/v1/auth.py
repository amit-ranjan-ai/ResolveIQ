from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.jwt import create_access_token
from app.core.security import verify_password
from app.db.dependencies import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, TokenResponse
from app.services.login_rate_limiter import (
    LoginRateLimiterUnavailable,
    LoginRateLimitExceeded,
    login_rate_limiter,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


def enforce_login_protection(client_ip: str, email: str) -> None:
    """Apply IP rate limits and account cooldowns."""

    try:
        login_rate_limiter.check_ip_limit(client_ip)
        login_rate_limiter.check_account_cooldown(client_ip, email)

    except LoginRateLimitExceeded as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts. Please try again later.",
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc

    except LoginRateLimiterUnavailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service temporarily unavailable.",
        ) from exc


def record_failed_login(client_ip: str, email: str) -> None:
    """Record failed credentials without exposing account information."""

    try:
        login_rate_limiter.record_failure(client_ip, email)

    except LoginRateLimiterUnavailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service temporarily unavailable.",
        ) from exc


def clear_failed_logins(client_ip: str, email: str) -> None:
    """Clear the failure counter after successful authentication."""

    try:
        login_rate_limiter.reset_failures(client_ip, email)

    except LoginRateLimiterUnavailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service temporarily unavailable.",
        ) from exc


@router.post(
    "/login",
    response_model=TokenResponse,
    responses={
        401: {"description": "Invalid email or password."},
        403: {"description": "User account is inactive."},
        429: {"description": "Too many login attempts."},
        503: {"description": "Authentication service temporarily unavailable."},
    },
)
def login(
    login_data: LoginRequest,
    request: Request,
    db: Annotated[Session, Depends(get_db)],
):
    client = request.client

    if client is None or not client.host:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service temporarily unavailable.",
        )

    client_ip = client.host
    normalized_email = str(login_data.email).strip().lower()

    enforce_login_protection(client_ip, normalized_email)

    user = db.scalar(
        select(User).where(
            func.lower(User.email) == normalized_email,
        )
    )

    if user is None:
        record_failed_login(client_ip, normalized_email)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not verify_password(
        login_data.password,
        user.password_hash,
    ):
        record_failed_login(client_ip, normalized_email)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )

    clear_failed_logins(client_ip, normalized_email)

    access_token = create_access_token(str(user.id))

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=30 * 60,
    )
