"""Normalized PostgreSQL-ready SQLAlchemy 2.0 ORM schema for WHAT IF? v2.

Includes all core & advanced platform tables:
  1. users
  2. simulations (simulation catalog)
  3. model_versions (immutable published versions)
  4. model_parameters (normalized parameter specs)
  5. model_dependencies (directed causal DAG edges)
  6. experiments
  7. experiment_versions (immutable history snapshots)
  8. simulation_runs (execution provenance & cache hits)
  9. simulation_results (stored deterministic outputs)
 10. scenario_comparisons
 11. ai_requests
 12. shared_experiments
 13. audit_logs
 14. background_jobs
"""

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base, PortableJSON


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    experiments: Mapped[list["Experiment"]] = relationship(back_populates="user")
    comparisons: Mapped[list["ScenarioComparison"]] = relationship(back_populates="user")
    ai_requests: Mapped[list["AIRequest"]] = relationship(back_populates="user")


class Simulation(Base):
    __tablename__ = "simulations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    model_type: Mapped[str] = mapped_column(String(64), nullable=False)
    model_version: Mapped[str] = mapped_column(String(24), default="1.2.0", nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), default="Beginner", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    experiments: Mapped[list["Experiment"]] = relationship(back_populates="simulation")
    versions: Mapped[list["ModelVersion"]] = relationship(back_populates="simulation", cascade="all, delete-orphan")


class ModelVersion(Base):
    __tablename__ = "model_versions"
    __table_args__ = (UniqueConstraint("simulation_id", "version", name="uq_model_version"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    simulation_id: Mapped[str] = mapped_column(ForeignKey("simulations.id", ondelete="CASCADE"), index=True, nullable=False)
    version: Mapped[str] = mapped_column(String(24), nullable=False)
    formula_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    assumptions: Mapped[list] = mapped_column(PortableJSON, default=list, nullable=False)
    limitations: Mapped[list] = mapped_column(PortableJSON, default=list, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    simulation: Mapped[Simulation] = relationship(back_populates="versions")
    parameters: Mapped[list["ModelParameter"]] = relationship(back_populates="model_version", cascade="all, delete-orphan")
    dependencies: Mapped[list["ModelDependency"]] = relationship(back_populates="model_version", cascade="all, delete-orphan")


class ModelParameter(Base):
    __tablename__ = "model_parameters"
    __table_args__ = (UniqueConstraint("model_version_id", "key", name="uq_model_param_key"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    model_version_id: Mapped[str] = mapped_column(ForeignKey("model_versions.id", ondelete="CASCADE"), index=True, nullable=False)
    key: Mapped[str] = mapped_column(String(80), nullable=False)
    label: Mapped[str] = mapped_column(String(120), nullable=False)
    param_type: Mapped[str] = mapped_column(String(32), nullable=False)
    unit: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    default_value: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    min_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    step_value: Mapped[float | None] = mapped_column(Float, nullable=True)

    model_version: Mapped[ModelVersion] = relationship(back_populates="parameters")


class ModelDependency(Base):
    __tablename__ = "model_dependencies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    model_version_id: Mapped[str] = mapped_column(ForeignKey("model_versions.id", ondelete="CASCADE"), index=True, nullable=False)
    source_node: Mapped[str] = mapped_column(String(80), nullable=False)
    target_node: Mapped[str] = mapped_column(String(80), nullable=False)
    rule_label: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    evidence_type: Mapped[str] = mapped_column(String(64), default="Illustrative assumption", nullable=False)

    model_version: Mapped[ModelVersion] = relationship(back_populates="dependencies")


class Experiment(Base):
    __tablename__ = "experiments"
    __table_args__ = (Index("ix_experiments_simulation_created", "simulation_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    simulation_id: Mapped[str] = mapped_column(ForeignKey("simulations.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    model_version: Mapped[str] = mapped_column(String(24), default="1.2.0", nullable=False)
    input_parameters: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    output_results: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    assumptions: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user: Mapped[User | None] = relationship(back_populates="experiments")
    simulation: Mapped[Simulation] = relationship(back_populates="experiments")
    versions: Mapped[list["ExperimentVersion"]] = relationship(back_populates="experiment", cascade="all, delete-orphan")
    shares: Mapped[list["SharedExperiment"]] = relationship(back_populates="experiment", cascade="all, delete-orphan")


class ExperimentVersion(Base):
    __tablename__ = "experiment_versions"
    __table_args__ = (UniqueConstraint("experiment_id", "version_number", name="uq_exp_version_num"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id", ondelete="CASCADE"), index=True, nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    model_version: Mapped[str] = mapped_column(String(24), default="1.2.0", nullable=False)
    engine_version: Mapped[str] = mapped_column(String(24), default="1.2.0", nullable=False)
    input_parameters: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    output_results: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    assumptions: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    note: Mapped[str] = mapped_column(String(240), default="Saved snapshot", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    experiment: Mapped[Experiment] = relationship(back_populates="versions")


class SimulationRun(Base):
    __tablename__ = "simulation_runs"
    __table_args__ = (Index("ix_sim_runs_cache_key", "cache_key"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    simulation_id: Mapped[str] = mapped_column(ForeignKey("simulations.id", ondelete="CASCADE"), index=True, nullable=False)
    model_version: Mapped[str] = mapped_column(String(24), nullable=False)
    engine_version: Mapped[str] = mapped_column(String(24), nullable=False)
    cache_key: Mapped[str] = mapped_column(String(64), nullable=False)
    input_parameters: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    random_seed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cache_hit: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    duration_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    result: Mapped["SimulationResult | None"] = relationship(back_populates="run", uselist=False, cascade="all, delete-orphan")


class SimulationResult(Base):
    __tablename__ = "simulation_results"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    run_id: Mapped[str] = mapped_column(ForeignKey("simulation_runs.id", ondelete="CASCADE"), unique=True, nullable=False)
    primary_metric_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    summary: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    run: Mapped[SimulationRun] = relationship(back_populates="result")


class ScenarioComparison(Base):
    __tablename__ = "scenario_comparisons"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    experiment_ids: Mapped[list] = mapped_column(PortableJSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    user: Mapped[User | None] = relationship(back_populates="comparisons")


class AIRequest(Base):
    __tablename__ = "ai_requests"
    __table_args__ = (Index("ix_ai_requests_status_created", "status", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    generated_configuration: Mapped[dict] = mapped_column(PortableJSON, nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    user: Mapped[User | None] = relationship(back_populates="ai_requests")


class SharedExperiment(Base):
    __tablename__ = "shared_experiments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id", ondelete="CASCADE"), index=True, nullable=False)
    share_token: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    experiment: Mapped[Experiment] = relationship(back_populates="shares")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_logs_action_created", "action", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(64), nullable=False)
    resource_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[dict] = mapped_column(PortableJSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class BackgroundJob(Base):
    __tablename__ = "background_jobs"
    __table_args__ = (Index("ix_bg_jobs_status", "status"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    job_type: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="queued", nullable=False)  # queued|running|completed|failed
    progress_pct: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    payload: Mapped[dict] = mapped_column(PortableJSON, default=dict, nullable=False)
    result: Mapped[dict | None] = mapped_column(PortableJSON, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
