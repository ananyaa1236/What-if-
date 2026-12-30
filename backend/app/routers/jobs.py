"""Background job submission & status endpoints (Celery/Redis or local ThreadPool fallback)."""

from concurrent.futures import ThreadPoolExecutor
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_optional_user
from app.models.entities import BackgroundJob, User
from app.workers.celery_app import celery_app
from app.workers.tasks import execute_job_record

router = APIRouter(prefix="/api/jobs", tags=["Background Jobs"])
_executor = ThreadPoolExecutor(max_workers=2)


class JobCreateRequest(BaseModel):
    job_type: str = Field(..., description="monte_carlo | batch_compare")
    payload: dict[str, Any] = Field(default_factory=dict)


@router.post("", status_code=202)
def submit_job(
    body: JobCreateRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if body.job_type not in {"monte_carlo", "batch_compare"}:
        raise HTTPException(status_code=422, detail="Supported job_type values: 'monte_carlo', 'batch_compare'.")

    # Enforce Monte Carlo iteration cap
    if body.job_type == "monte_carlo":
        max_it = get_settings().max_monte_carlo_iterations
        iters = int(body.payload.get("iterations", 5000))
        if iters > max_it:
            raise HTTPException(status_code=422, detail=f"Monte Carlo iterations cannot exceed {max_it}.")

    job = BackgroundJob(
        user_id=user.id if user else None,
        job_type=body.job_type,
        status="queued",
        progress_pct=0,
        payload=body.payload,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    if celery_app is not None:
        from app.workers.tasks import run_simulation_job_task

        run_simulation_job_task.delay(job.id)
        dispatch_mode = "celery"
    else:
        _executor.submit(execute_job_record, job.id)
        dispatch_mode = "local_threadpool"

    return {
        "job_id": job.id,
        "status": job.status,
        "dispatch_mode": dispatch_mode,
        "progress_pct": job.progress_pct,
    }


@router.get("/{job_id}")
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    job = db.get(BackgroundJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found.")
    return {
        "job_id": job.id,
        "job_type": job.job_type,
        "status": job.status,
        "progress_pct": job.progress_pct,
        "error_message": job.error_message,
        "created_at": job.created_at,
        "updated_at": job.updated_at,
    }


@router.get("/{job_id}/result")
def get_job_result(job_id: str, db: Session = Depends(get_db)):
    job = db.get(BackgroundJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.status != "completed":
        return {"job_id": job.id, "status": job.status, "progress_pct": job.progress_pct, "result": None}
    return {"job_id": job.id, "status": job.status, "result": job.result}
