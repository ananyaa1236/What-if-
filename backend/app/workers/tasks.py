"""Background job execution handlers (Celery task + local thread pool fallback)."""

from typing import Any

from app.database import SessionLocal
from app.models.entities import BackgroundJob
from app.services.advanced_engine import run_monte_carlo
from app.services.comparison_engine import compare_scenarios
from app.schemas import ScenarioCompareRequest
from app.workers.celery_app import celery_app


def execute_job_record(job_id: str) -> None:
    """Execute a persisted BackgroundJob safely and update status/progress/result."""
    db = SessionLocal()
    try:
        job = db.get(BackgroundJob, job_id)
        if not job:
            return
        job.status = "running"
        job.progress_pct = 20
        db.commit()

        payload: dict[str, Any] = job.payload or {}
        if job.job_type == "monte_carlo":
            result = run_monte_carlo(
                sim_id=payload["simulation_id"],
                base_parameters=payload.get("parameters", {}),
                variable_key=payload.get("variable_key"),
                min_value=payload.get("min_value"),
                max_value=payload.get("max_value"),
                distribution=payload.get("distribution", "triangular"),
                iterations=int(payload.get("iterations", 5000)),
                seed=int(payload.get("seed", 42)),
            )
        elif job.job_type == "batch_compare":
            req = ScenarioCompareRequest(**payload)
            result = compare_scenarios(req)
        else:
            raise ValueError(f"Unsupported background job_type: '{job.job_type}'")

        job.progress_pct = 100
        job.status = "completed"
        job.result = result
        db.commit()
    except Exception as exc:
        db.rollback()
        job = db.get(BackgroundJob, job_id)
        if job:
            job.status = "failed"
            job.error_message = str(exc)
            db.commit()
    finally:
        db.close()


if celery_app is not None:
    @celery_app.task(bind=True, max_retries=2, default_retry_delay=5)
    def run_simulation_job_task(self, job_id: str) -> str:
        try:
            execute_job_record(job_id)
            return job_id
        except Exception as exc:
            raise self.retry(exc=exc)
