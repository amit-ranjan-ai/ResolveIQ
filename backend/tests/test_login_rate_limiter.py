from unittest.mock import Mock

import pytest
from valkey.exceptions import ValkeyError

from app.core.config import settings
from app.services import login_rate_limiter as limiter_module
from app.services.login_rate_limiter import (
    INCREMENT_WITH_EXPIRY_SCRIPT,
    LOGIN_KEY_PREFIX,
    RECORD_FAILURE_SCRIPT,
    LoginRateLimiter,
    LoginRateLimiterUnavailable,
    LoginRateLimitExceeded,
    _digest,
    _failure_keys,
    _ip_key,
)


@pytest.fixture
def limiter():
    return LoginRateLimiter()


@pytest.fixture
def mock_client(monkeypatch, limiter):
    client = Mock()
    client.close.return_value = None

    monkeypatch.setattr(
        limiter,
        "_get_client",
        lambda: client,
    )

    return client


def test_digest_is_keyed_and_deterministic():
    first = _digest("192.0.2.10")
    second = _digest("192.0.2.10")

    assert first == second
    assert len(first) == 64
    assert first != "192.0.2.10"


def test_ip_key_does_not_expose_raw_ip():
    key = _ip_key("192.0.2.10")

    assert key.startswith(f"{LOGIN_KEY_PREFIX}:ip:")
    assert "192.0.2.10" not in key


def test_failure_keys_normalize_email():
    first = _failure_keys(
        "192.0.2.10",
        "TEST@example.com",
    )
    second = _failure_keys(
        "192.0.2.10",
        "test@example.com",
    )

    assert first == second


def test_failure_keys_do_not_expose_raw_identifiers():
    failure_key, cooldown_key = _failure_keys(
        "192.0.2.10",
        "test@example.com",
    )

    for key in (failure_key, cooldown_key):
        assert "192.0.2.10" not in key
        assert "test@example.com" not in key
        assert key.startswith(f"{LOGIN_KEY_PREFIX}:failure:")


def test_ip_limit_uses_atomic_increment_script(
    limiter,
    mock_client,
):
    mock_client.eval.return_value = [1, 60]

    limiter.check_ip_limit("192.0.2.10")

    mock_client.eval.assert_called_once_with(
        INCREMENT_WITH_EXPIRY_SCRIPT,
        1,
        _ip_key("192.0.2.10"),
        settings.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    )


def test_ip_limit_allows_configured_request_count(
    limiter,
    mock_client,
):
    mock_client.eval.return_value = [
        settings.LOGIN_RATE_LIMIT_REQUESTS,
        60,
    ]

    limiter.check_ip_limit("192.0.2.10")


def test_ip_limit_rejects_request_above_configured_limit(
    limiter,
    mock_client,
):
    mock_client.eval.return_value = [
        settings.LOGIN_RATE_LIMIT_REQUESTS + 1,
        37,
    ]

    with pytest.raises(LoginRateLimitExceeded) as exc_info:
        limiter.check_ip_limit("192.0.2.10")

    assert exc_info.value.retry_after == 37


def test_ip_limit_never_returns_zero_retry_after(
    limiter,
    mock_client,
):
    mock_client.eval.return_value = [
        settings.LOGIN_RATE_LIMIT_REQUESTS + 1,
        0,
    ]

    with pytest.raises(LoginRateLimitExceeded) as exc_info:
        limiter.check_ip_limit("192.0.2.10")

    assert exc_info.value.retry_after == 1


def test_account_cooldown_uses_ttl(
    limiter,
    mock_client,
):
    mock_client.ttl.return_value = 120

    with pytest.raises(LoginRateLimitExceeded) as exc_info:
        limiter.check_account_cooldown(
            "192.0.2.10",
            "test@example.com",
        )

    _, cooldown_key = _failure_keys(
        "192.0.2.10",
        "test@example.com",
    )

    mock_client.ttl.assert_called_once_with(cooldown_key)
    assert exc_info.value.retry_after == 120


@pytest.mark.parametrize(
    "ttl",
    [
        -2,
        -1,
        0,
    ],
)
def test_account_cooldown_allows_expired_or_missing_key(
    limiter,
    mock_client,
    ttl,
):
    mock_client.ttl.return_value = ttl

    limiter.check_account_cooldown(
        "192.0.2.10",
        "test@example.com",
    )


def test_account_cooldown_rejects_active_cooldown(
    limiter,
    mock_client,
):
    mock_client.ttl.return_value = 300

    with pytest.raises(LoginRateLimitExceeded) as exc_info:
        limiter.check_account_cooldown(
            "192.0.2.10",
            "test@example.com",
        )

    assert exc_info.value.retry_after == 300


def test_record_failure_uses_atomic_script(
    limiter,
    mock_client,
):
    limiter.record_failure(
        "192.0.2.10",
        "test@example.com",
    )

    failure_key, cooldown_key = _failure_keys(
        "192.0.2.10",
        "test@example.com",
    )

    mock_client.eval.assert_called_once_with(
        RECORD_FAILURE_SCRIPT,
        2,
        failure_key,
        cooldown_key,
        settings.LOGIN_FAILURE_WINDOW_SECONDS,
        settings.LOGIN_FAILURE_LIMIT,
        settings.LOGIN_COOLDOWN_SECONDS,
    )


def test_record_failure_script_contains_threshold_and_cooldown_logic():
    assert "INCR" in RECORD_FAILURE_SCRIPT
    assert "EXPIRE" in RECORD_FAILURE_SCRIPT
    assert "tonumber(ARGV[2])" in RECORD_FAILURE_SCRIPT
    assert 'SET", KEYS[2]' in RECORD_FAILURE_SCRIPT
    assert "ARGV[3]" in RECORD_FAILURE_SCRIPT


def test_ip_increment_script_sets_expiry_on_first_request():
    assert "INCR" in INCREMENT_WITH_EXPIRY_SCRIPT
    assert "if count == 1 then" in INCREMENT_WITH_EXPIRY_SCRIPT
    assert "EXPIRE" in INCREMENT_WITH_EXPIRY_SCRIPT
    assert "TTL" in INCREMENT_WITH_EXPIRY_SCRIPT


def test_reset_failures_deletes_both_keys(
    limiter,
    mock_client,
):
    limiter.reset_failures(
        "192.0.2.10",
        "test@example.com",
    )

    failure_key, cooldown_key = _failure_keys(
        "192.0.2.10",
        "test@example.com",
    )

    mock_client.delete.assert_called_once_with(
        failure_key,
        cooldown_key,
    )


def test_client_is_closed_after_successful_operation(
    limiter,
    mock_client,
):
    mock_client.ttl.return_value = -2

    limiter.check_account_cooldown(
        "192.0.2.10",
        "test@example.com",
    )

    mock_client.close.assert_called_once()


def test_client_is_closed_after_valkey_command_failure(
    limiter,
    mock_client,
):
    mock_client.ttl.side_effect = ValkeyError("Connection failed")

    with pytest.raises(LoginRateLimiterUnavailable):
        limiter.check_account_cooldown(
            "192.0.2.10",
            "test@example.com",
        )

    mock_client.close.assert_called_once()


def test_valkey_command_failure_is_converted_to_unavailable(
    limiter,
    mock_client,
):
    mock_client.eval.side_effect = ValkeyError("Connection failed")

    with pytest.raises(LoginRateLimiterUnavailable):
        limiter.check_ip_limit("192.0.2.10")


def test_client_initialization_failure_is_converted_to_unavailable(
    monkeypatch,
):
    def fail_initialization(*args, **kwargs):
        raise OSError("Connection unavailable")

    monkeypatch.setattr(
        limiter_module.Valkey,
        "from_url",
        fail_initialization,
    )

    limiter = LoginRateLimiter()

    with pytest.raises(LoginRateLimiterUnavailable):
        limiter.check_ip_limit("192.0.2.10")


def test_get_client_uses_configured_valkey_url(monkeypatch):
    expected_client = Mock()
    from_url = Mock(return_value=expected_client)

    monkeypatch.setattr(
        limiter_module.Valkey,
        "from_url",
        from_url,
    )

    limiter = LoginRateLimiter()
    client = limiter._get_client()

    assert client is expected_client

    from_url.assert_called_once_with(
        settings.VALKEY_URL,
        decode_responses=True,
        socket_connect_timeout=2,
        socket_timeout=2,
    )
