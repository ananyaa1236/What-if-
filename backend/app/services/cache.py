"""Deterministic simulation cache with optional Redis backend and in-memory TTL fallback."""

import hashlib
import json
import time
from typing import Any

from app.config import get_settings

_MEMORY_CACHE: dict[str, tuple[float, Any]] = {}
_REDIS_CLIENT = None
_REDIS_CHECKED = False


def build_cache_key(
    model_id: str,
    model_version: str,
    engine_version: str,
    parameters: dict[str, Any],
    exec_config: dict[str, Any] | None = None,
) -> str:
    """Create a deterministic SHA-256 cache key from canonicalized inputs and versions."""
    canonical = json.dumps(
        {
            "model_id": model_id,
            "model_version": model_version,
            "engine_version": engine_version,
            "parameters": parameters,
            "exec_config": exec_config or {},
        },
        sort_keys=True,
        separators=(",", ":"),
        default=str,
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _get_redis():
    global _REDIS_CLIENT, _REDIS_CHECKED
    if _REDIS_CHECKED:
        return _REDIS_CLIENT
    _REDIS_CHECKED = True
    url = get_settings().redis_url
    if not url:
        return None
    try:
        import redis  # Optional production dependency

        client = redis.Redis.from_url(url, decode_responses=True, socket_connect_timeout=1.5)
        client.ping()
        _REDIS_CLIENT = client
    except Exception:
        _REDIS_CLIENT = None
    return _REDIS_CLIENT


def get_cached(key: str) -> Any | None:
    r = _get_redis()
    if r is not None:
        try:
            raw = r.get(f"whatif:{key}")
            return json.loads(raw) if raw else None
        except Exception:
            pass

    entry = _MEMORY_CACHE.get(key)
    if entry is None:
        return None
    expires_at, value = entry
    if time.monotonic() > expires_at:
        _MEMORY_CACHE.pop(key, None)
        return None
    return value


def set_cached(key: str, value: Any, ttl_seconds: int = 300) -> None:
    r = _get_redis()
    if r is not None:
        try:
            r.setex(f"whatif:{key}", ttl_seconds, json.dumps(value, default=str))
            return
        except Exception:
            pass

    if len(_MEMORY_CACHE) > 512:
        _MEMORY_CACHE.clear()
    _MEMORY_CACHE[key] = (time.monotonic() + ttl_seconds, value)


def cache_backend_status() -> str:
    return "redis" if _get_redis() is not None else "in_memory_ttl"
