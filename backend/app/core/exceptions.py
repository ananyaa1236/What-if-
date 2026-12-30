"""Centralized exception handlers returning consistent, safe error envelopes."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.logging import configure_logging, request_id_ctx

logger = configure_logging()


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.detail,  # preserved for existing frontend client compatibility
                "error": {
                    "code": f"http_{exc.status_code}",
                    "message": str(exc.detail),
                    "request_id": request_id_ctx.get(),
                },
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, exc: RequestValidationError):
        return JSONResponse(
            status_code=422,
            content={
                "detail": "Request validation failed.",
                "error": {
                    "code": "validation_error",
                    "message": "Invalid input parameters.",
                    "fields": exc.errors(),
                    "request_id": request_id_ctx.get(),
                },
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception):
        logger.exception("Unhandled server exception")
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An internal server error occurred.",
                "error": {
                    "code": "internal_error",
                    "message": "An unexpected error occurred.",
                    "request_id": request_id_ctx.get(),
                },
            },
        )
