import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest

from app.core.config import settings
from app.services.login_rate_limiter import (
    LoginRateLimitExceeded,
    _failure_keys,
    _ip_key,
    login_rate_limiter,
)

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_VALKEY_INTEGRATION_TESTS") != "1",
    reason="Set RUN_VALKEY_INTEGRATION_TESTS=1 to run real Valkey integration tests.",
)


@pytest.fixture
def unique_login_identity():
    """Provide isolated identifiers and clean up their Valkey keys."""

    client_ip = f"valkey-integration-{uuid4().hex}"
    email = f"valkey-integration-{uuid4().hex}@resolveiq.local"

    yield client_ip, email

    client = login_rate_limiter._get_client()

    try:
        client.delete(
            _ip_key(client_ip),
            *_failure_keys(client_ip, email),
        )
    finally:
        client.close()


def test_real_valkey_allows_first_20_requests_and_blocks_21st(
    unique_login_identity,
):
    client_ip, _ = unique_login_identity

    for _ in range(settings.LOGIN_RATE_LIMIT_REQUESTS):
        login_rate_limiter.check_ip_limit(client_ip)

    with pytest.raises(LoginRateLimitExceeded) as exc_info:
        login_rate_limiter.check_ip_limit(client_ip)

    assert exc_info.value.retry_after > 0


def test_real_valkey_starts_cooldown_after_five_failed_attempts(
    unique_login_identity,
):
    client_ip, email = unique_login_identity

    login_rate_limiter.check_account_cooldown(client_ip, email)

    for _ in range(settings.LOGIN_FAILURE_LIMIT):
        login_rate_limiter.record_failure(client_ip, email)

    with pytest.raises(LoginRateLimitExceeded) as exc_info:
        login_rate_limiter.check_account_cooldown(client_ip, email)

    assert exc_info.value.retry_after > 0
    assert exc_info.value.retry_after <= settings.LOGIN_COOLDOWN_SECONDS


def test_real_valkey_successful_login_reset_clears_failures(
    unique_login_identity,
):
    client_ip, email = unique_login_identity

    for _ in range(settings.LOGIN_FAILURE_LIMIT):
        login_rate_limiter.record_failure(client_ip, email)

    with pytest.raises(LoginRateLimitExceeded):
        login_rate_limiter.check_account_cooldown(client_ip, email)

    login_rate_limiter.reset_failures(client_ip, email)

    login_rate_limiter.check_account_cooldown(client_ip, email)


def test_real_valkey_concurrent_requests_enforce_ip_limit_atomically(
    unique_login_identity,
):
    client_ip, _ = unique_login_identity

    total_requests = settings.LOGIN_RATE_LIMIT_REQUESTS + 5

    def make_request():
        try:
            login_rate_limiter.check_ip_limit(client_ip)
            return True
        except LoginRateLimitExceeded:
            return False

    with ThreadPoolExecutor(max_workers=10) as executor:
        results = list(
            executor.map(
                lambda _: make_request(),
                range(total_requests),
            )
        )

    allowed_requests = sum(results)
    rejected_requests = total_requests - allowed_requests

    assert allowed_requests == settings.LOGIN_RATE_LIMIT_REQUESTS
    assert rejected_requests == 5
