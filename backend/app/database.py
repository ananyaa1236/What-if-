"""SQLAlchemy database engine and session management.

Supports PostgreSQL (with native JSONB columns) as the primary target database,
and gracefully supports SQLite for local MVP development when PostgreSQL is not configured.
"""

from sqlalchemy import create_engine, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import get_settings

settings = get_settings()

# Portable JSON type: uses native JSONB on PostgreSQL, standard JSON elsewhere.
PortableJSON = JSON().with_variant(JSONB(), "postgresql")

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    future=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


class Base(DeclarativeBase):
    """Declarative base for all ORM entities."""


def get_db():
    """FastAPI dependency yielding a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
