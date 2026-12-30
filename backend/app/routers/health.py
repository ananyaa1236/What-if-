"""Health and readiness probe endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.services.cache import cache_backend_status
from app.services.simulation_engine import simulation_engine

router = APIRouter(tags=["Health"])


@router.get("/api/health")
def health_check():
    settings = get_settings()
    db_dialect = "postgresql" if settings.database_url.startswith("postgres") else "sqlite"
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "engine_version": settings.engine_version,
        "database_dialect": db_dialect,
        "cache_backend": cache_backend_status(),
        "ai_mode": "live_ai" if settings.is_live_ai_enabled else "demo_parser",
        "ai_provider": settings.ai_provider if settings.is_live_ai_enabled else "none",
        "simulation_count": len(simulation_engine.list_simulations()),
    }


@router.get("/api/health/ready")
def readiness_check(db: Session = Depends(get_db)):
    settings = get_settings()
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database not ready: {exc}") from exc

    return {
        "ready": db_ok,
        "database": "ok",
        "cache_backend": cache_backend_status(),
        "celery_enabled": settings.is_celery_enabled,
        "engine_version": settings.engine_version,
        "registered_models": len(simulation_engine.list_simulations()),
    }
