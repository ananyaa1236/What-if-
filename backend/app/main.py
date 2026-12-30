"""FastAPI application entrypoint for WHAT IF? v2 Production Backend."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import ObservabilityAndSecurityMiddleware
from app.database import Base, SessionLocal, engine
from app.routers import (
    advanced,
    ai_api,
    auth,
    experiments,
    health,
    jobs,
    models_api,
    scenarios,
    simulations,
)
from app.services.model_registry import sync_registry_to_db

settings = get_settings()
logger = configure_logging()


def _ensure_backward_compat_columns() -> None:
    """Safely add newly introduced columns on existing local SQLite databases."""
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    alters = [
        ("users", "is_active", "BOOLEAN NOT NULL DEFAULT 1"),
        ("simulations", "model_version", "VARCHAR(24) NOT NULL DEFAULT '1.2.0'"),
        ("experiments", "model_version", "VARCHAR(24) NOT NULL DEFAULT '1.2.0'"),
        ("experiments", "is_public", "BOOLEAN NOT NULL DEFAULT 0"),
    ]
    for table, col, ddl in alters:
        if table in tables:
            existing_cols = {c["name"] for c in inspector.get_columns(table)}
            if col not in existing_cols:
                with engine.begin() as conn:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}"))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_backward_compat_columns()
    db = SessionLocal()
    try:
        sync_registry_to_db(db)
    finally:
        db.close()
    logger.info(f"Started {settings.app_name} v{settings.app_version} (engine {settings.engine_version})")
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Production-grade deterministic multi-domain simulation API powering WHAT IF?. "
        "Features NetworkX DAG validation, SciPy reverse solvers, NumPy Monte Carlo, "
        "Argon2/JWT authentication, immutable experiment versioning, caching, and Celery workers."
    ),
    lifespan=lifespan,
)

app.add_middleware(ObservabilityAndSecurityMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_exception_handlers(app)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(models_api.router)
app.include_router(simulations.router)
app.include_router(scenarios.router)
app.include_router(ai_api.router)
app.include_router(experiments.router)
app.include_router(jobs.router)
app.include_router(advanced.router)


@app.get("/", tags=["Root"])
def root():
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "engine_version": settings.engine_version,
        "docs": "/docs",
        "health": "/api/health",
        "ready": "/api/health/ready",
    }
