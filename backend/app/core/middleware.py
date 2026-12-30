"""Request ID, latency tracking, body size limit, and sliding-window rate limiter."""

import time
from collections import defaultdict, deque
from uuid import uuid4

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import get_settings
from app.core.logging import configure_logging, request_id_ctx

logger = configure_logging()

# Lightweight in-memory sliding window limiter (Redis-backed limiter used in multi-worker prod)
_REQUEST_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


class ObservabilityAndSecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        settings = get_settings()
        req_id = request.headers.get("X-Request-ID") or str(uuid4())
        token = request_id_ctx.set(req_id)
        start = time.perf_counter()

        try:
            # 1. Request body size limit
            content_length = request.headers.get("content-length")
            if content_length and int(content_length) > settings.max_request_bytes:
                return JSONResponse(
                    status_code=413,
                    content={
                        "error": {
                            "code": "payload_too_large",
                            "message": f"Request exceeds maximum size of {settings.max_request_bytes} bytes.",
                            "request_id": req_id,
                        }
                    },
                )

            # 2. Per-IP sliding-window rate limit (skipped for health checks & unit test client)
            client_ip = request.client.host if request.client else "local"
            if (
                not request.url.path.startswith("/api/health")
                and client_ip != "testclient"
                and settings.rate_limit_per_min > 0
            ):
                now = time.monotonic()
                bucket = _REQUEST_BUCKETS[client_ip]
                while bucket and now - bucket[0] > 60.0:
                    bucket.popleft()
                if len(bucket) >= settings.rate_limit_per_min:
                    return JSONResponse(
                        status_code=429,
                        content={
                            "error": {
                                "code": "rate_limited",
                                "message": "Rate limit exceeded. Please retry shortly.",
                                "request_id": req_id,
                            }
                        },
                    )
                bucket.append(now)

            response = await call_next(request)
            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
            response.headers["X-Request-ID"] = req_id
            response.headers["X-Process-Time-Ms"] = str(elapsed_ms)
            response.headers["X-Content-Type-Options"] = "nosniff"
            response.headers["X-Frame-Options"] = "DENY"

            logger.info(
                f"{request.method} {request.url.path} status={response.status_code} duration_ms={elapsed_ms}"
            )
            return response
        finally:
            request_id_ctx.reset(token)
