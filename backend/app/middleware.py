"""
backend/app/middleware.py — Request ID, structured logging, and error handling middleware
"""
import uuid
import time
import logging
from typing import Callable

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger("clinicalai")


class RequestIDMiddleware(BaseHTTPMiddleware):
    """
    Attach a unique X-Request-ID to every request.
    If the client sends one, propagate it; otherwise generate a new UUID.
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        req_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = req_id

        start = time.perf_counter()
        try:
            response = await call_next(request)
            duration_ms = round((time.perf_counter() - start) * 1000, 1)

            logger.info(
                "request_completed",
                extra={
                    "request_id": req_id,
                    "method": request.method,
                    "path": str(request.url.path),
                    "status_code": response.status_code,
                    "duration_ms": duration_ms,
                },
            )
            response.headers["X-Request-ID"] = req_id
            return response

        except Exception as exc:
            duration_ms = round((time.perf_counter() - start) * 1000, 1)
            logger.error(
                "request_error",
                extra={
                    "request_id": req_id,
                    "method": request.method,
                    "path": str(request.url.path),
                    "duration_ms": duration_ms,
                    "error": str(exc),
                },
                exc_info=True,
            )
            return JSONResponse(
                status_code=500,
                content={
                    "error": {
                        "code": "INTERNAL_ERROR",
                        "message": "An unexpected error occurred. Please try again.",
                        "request_id": req_id,
                    }
                },
                headers={"X-Request-ID": req_id},
            )


def setup_logging(log_level: str = "INFO") -> None:
    """Configure structured logging for the application."""
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    # Reduce noise from third-party libraries
    logging.getLogger("sentence_transformers").setLevel(logging.WARNING)
    logging.getLogger("transformers").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logger.info("Logging configured", extra={"log_level": log_level})


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers that return clean JSON errors."""

    from fastapi import HTTPException
    from fastapi.exceptions import RequestValidationError
    from starlette.requests import Request as StarletteRequest

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: StarletteRequest, exc: HTTPException):
        req_id = getattr(request.state, "request_id", "unknown")
        logger.warning(
            "http_exception",
            extra={
                "request_id": req_id,
                "status_code": exc.status_code,
                "detail": exc.detail,
                "path": str(request.url.path),
            },
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": f"HTTP_{exc.status_code}",
                    "message": exc.detail if isinstance(exc.detail, str) else str(exc.detail),
                    "request_id": req_id,
                }
            },
            headers={"X-Request-ID": req_id},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: StarletteRequest, exc: RequestValidationError):
        req_id = getattr(request.state, "request_id", "unknown")
        errors = exc.errors()
        first_error = errors[0] if errors else {}
        field = " → ".join(str(loc) for loc in first_error.get("loc", []))

        logger.warning(
            "validation_error",
            extra={
                "request_id": req_id,
                "path": str(request.url.path),
                "field": field,
                "error_count": len(errors),
            },
        )
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": f"Request validation failed: {first_error.get('msg', 'invalid input')}",
                    "field": field or None,
                    "request_id": req_id,
                }
            },
            headers={"X-Request-ID": req_id},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: StarletteRequest, exc: Exception):
        req_id = getattr(request.state, "request_id", "unknown")
        logger.error(
            "unhandled_exception",
            extra={
                "request_id": req_id,
                "path": str(request.url.path),
                "error_type": type(exc).__name__,
                "error": str(exc),
            },
            exc_info=True,
        )
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected error occurred. Please try again.",
                    "request_id": req_id,
                }
            },
            headers={"X-Request-ID": req_id},
        )
