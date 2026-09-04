"""
backend/app/main.py — FastAPI Application Entry Point
======================================================
Versioned API under /api/v1/, with:
- Request ID middleware
- Structured logging
- Centralized error handling
- Health & readiness endpoints
"""
import logging

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config import get_settings
from backend.app.middleware import RequestIDMiddleware, setup_logging, register_exception_handlers
from backend.app.db.init_db import init_db
from backend.app.api import (
    trial_routes,
    patient_routes,
    matching_routes,
    enrollment_routes,
    followup_routes,
    analysis_routes,
    research_routes,
    communication_routes,
)

settings = get_settings()
setup_logging(settings.log_level)
logger = logging.getLogger("clinicalai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables on startup
    init_db()
    yield


def create_app() -> FastAPI:
    # Ensure tables exist immediately upon app creation
    init_db()

    app = FastAPI(
        title="ClinicalAI Research Platform API",
        description=(
            "Backend services for deterministic patient-trial matching, "
            "protocol execution, RAG-powered research assistance, and "
            "experimental clinical outcome analytics. "
            "⚠️ Research prototype — not for clinical use."
        ),
        version=settings.app_version,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # ── Middleware ───────────────────────────────────────────────────────────
    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Global Exception Handlers ────────────────────────────────────────────
    register_exception_handlers(app)

    # ── Versioned API Routers ────────────────────────────────────────────────
    v1 = settings.api_prefix  # /api/v1

    app.include_router(trial_routes.router,      prefix=f"{v1}/trials",    tags=["Trials"])
    app.include_router(patient_routes.router,    prefix=f"{v1}/patients",  tags=["Patients"])
    app.include_router(matching_routes.router,   prefix=f"{v1}/matching",  tags=["Matching"])
    app.include_router(enrollment_routes.router, prefix=f"{v1}/enrollment",tags=["Enrollment"])
    app.include_router(followup_routes.router,   prefix=f"{v1}/followup",  tags=["Follow-up"])
    app.include_router(analysis_routes.router,   prefix=f"{v1}/analysis",  tags=["Analysis"])
    app.include_router(research_routes.router,   prefix=f"{v1}/research",  tags=["Research"])
    app.include_router(communication_routes.router, prefix=f"{v1}/communications", tags=["Communications"])

    # ── Backward-compat unversioned aliases (existing frontend still works) ──
    app.include_router(trial_routes.router,      prefix="/api/trials",    tags=["Trials (compat)"], include_in_schema=False)
    app.include_router(patient_routes.router,    prefix="/api/patients",  tags=["Patients (compat)"], include_in_schema=False)
    app.include_router(matching_routes.router,   prefix="/api/matching",  tags=["Matching (compat)"], include_in_schema=False)
    app.include_router(enrollment_routes.router, prefix="/api/enrollment",tags=["Enrollment (compat)"], include_in_schema=False)
    app.include_router(followup_routes.router,   prefix="/api/followup",  tags=["Follow-up (compat)"], include_in_schema=False)
    app.include_router(analysis_routes.router,   prefix="/api/analysis",  tags=["Analysis (compat)"], include_in_schema=False)
    app.include_router(research_routes.router,   prefix="/api/research",  tags=["Research (compat)"], include_in_schema=False)
    app.include_router(communication_routes.router, prefix="/api/communications", tags=["Communications (compat)"], include_in_schema=False)

    # ── Health & Readiness Endpoints ─────────────────────────────────────────
    @app.get("/health", tags=["Health"], summary="Liveness probe")
    def health():
        """Returns 200 when the application process is alive."""
        return {"status": "ok", "version": settings.app_version}

    @app.get("/ready", tags=["Health"], summary="Readiness probe")
    def ready():
        """
        Verifies critical dependencies are available.
        Returns 200 when the service is ready to handle requests.
        """
        checks = {}

        # Check configuration
        checks["config"] = "ok"

        # Check trial registry accessible
        try:
            from backend.app.services.clinical_trials_gov_service import ClinicalTrialsGovService
            svc = ClinicalTrialsGovService()
            trials = svc.list_available_trials()
            checks["trial_registry"] = f"ok ({len(trials)} trials)"
        except Exception as exc:
            checks["trial_registry"] = f"error: {exc}"

        # Check models directory
        import os
        checks["models_dir"] = "ok" if os.path.isdir(settings.model_path) else "missing"

        all_ok = all("error" not in v for v in checks.values())
        return {
            "status": "ready" if all_ok else "degraded",
            "checks": checks,
            "version": settings.app_version,
            "environment": settings.environment,
        }

    @app.get("/", include_in_schema=False)
    def read_root():
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "api_docs": "/docs",
            "health": "/health",
            "ready": "/ready",
        }

    logger.info(
        "ClinicalAI API started",
        extra={
            "version": settings.app_version,
            "environment": settings.environment,
            "api_prefix": v1,
        },
    )

    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.environment == "development",
    )
