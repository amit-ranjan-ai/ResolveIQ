import hashlib
import hmac
import logging

from valkey import Valkey
from valkey.exceptions import ValkeyError

from app.core.config import settings

logger = logging.getLogger(__name__)

LOGIN_KEY_PREFIX = "resolveiq:login"

INCREMENT_WITH_EXPIRY_SCRIPT = """
local count = redis.call("INCR", KEYS[1])

if count == 1 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
end

local ttl = redis.call("TTL", KEYS[1])

return {count, ttl}
"""

RECORD_FAILURE_SCRIPT = """
local count = redis.call("INCR", KEYS[1])

if count == 1 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
end

local ttl = redis.call("TTL", KEYS[1])

if count >= tonumber(ARGV[2]) then
    redis.call("SET", KEYS[2], "1", "EX", ARGV[3])
    return {count, redis.call("TTL", KEYS[2])}
end

return {count, ttl}
"""


class LoginRateLimiterUnavailable(Exception):
    """Raised when Redis cannot enforce login protection."""


class LoginRateLimitExceeded(Exception):
    """Raised when a login request must be temporarily rejected."""

    def __init__(self, retry_after: int) -> None:
        self.retry_after = max(1, retry_after)
        super().__init__("Login rate limit exceeded.")


def _digest(value: str) -> str:
    """Create a keyed digest without exposing raw identifiers in Redis."""

    return hmac.new(
        settings.JWT_SECRET_KEY.encode("utf-8"),
        value.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _ip_key(client_ip: str) -> str:
    return f"{LOGIN_KEY_PREFIX}:ip:{_digest(client_ip)}"


def _failure_keys(client_ip: str, email: str) -> tuple[str, str]:
    ip_digest = _digest(client_ip)
    email_digest = _digest(email.strip().lower())

    base = f"{LOGIN_KEY_PREFIX}:failure:{ip_digest}:{email_digest}"

    return f"{base}:count", f"{base}:cooldown"


class LoginRateLimiter:
    """Redis-backed, shared login protection for all backend workers."""

    def _get_client(self) -> Valkey:
        redis_url = settings.LOGIN_RATE_LIMIT_REDIS_URL or settings.VALKEY_URL

        try:
            return Valkey.from_url(
                redis_url,
                decode_responses=True,
                socket_connect_timeout=2,
                socket_timeout=2,
            )
        except (ValkeyError, OSError, TimeoutError) as exc:
            logger.error("Could not initialise login rate limiter.")
            raise LoginRateLimiterUnavailable from exc

    def _execute(self, operation):
        client = self._get_client()

        try:
            return operation(client)
        except (ValkeyError, OSError, TimeoutError) as exc:
            logger.exception("Login rate limiter operation failed.")
            raise LoginRateLimiterUnavailable from exc
        finally:
            try:
                client.close()
            except (ValkeyError, OSError):
                logger.warning("Could not close login rate limiter client.")

    def check_ip_limit(self, client_ip: str) -> None:
        """Allow only the configured number of login requests per IP."""

        key = _ip_key(client_ip)

        def operation(client):
            result = client.eval(
                INCREMENT_WITH_EXPIRY_SCRIPT,
                1,
                key,
                settings.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
            )

            count, ttl = int(result[0]), int(result[1])

            if count > settings.LOGIN_RATE_LIMIT_REQUESTS:
                raise LoginRateLimitExceeded(ttl)

        self._execute(operation)

    def check_account_cooldown(
        self,
        client_ip: str,
        email: str,
    ) -> None:
        """Reject attempts currently in cooldown for this IP/email pair."""

        _, cooldown_key = _failure_keys(client_ip, email)

        def operation(client):
            ttl = client.ttl(cooldown_key)

            if ttl > 0:
                raise LoginRateLimitExceeded(ttl)

        self._execute(operation)

    def record_failure(
        self,
        client_ip: str,
        email: str,
    ) -> None:
        """Record a failed login and start a cooldown at the threshold."""

        failure_key, cooldown_key = _failure_keys(client_ip, email)

        def operation(client):
            client.eval(
                RECORD_FAILURE_SCRIPT,
                2,
                failure_key,
                cooldown_key,
                settings.LOGIN_FAILURE_WINDOW_SECONDS,
                settings.LOGIN_FAILURE_LIMIT,
                settings.LOGIN_COOLDOWN_SECONDS,
            )

        self._execute(operation)

    def reset_failures(
        self,
        client_ip: str,
        email: str,
    ) -> None:
        """Clear failure and cooldown keys after successful authentication."""

        failure_key, cooldown_key = _failure_keys(client_ip, email)

        def operation(client):
            client.delete(failure_key, cooldown_key)

        self._execute(operation)


login_rate_limiter = LoginRateLimiter()
