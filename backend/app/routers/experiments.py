"""Experiment management endpoints with versioning, duplication, sharing, and ownership checks."""

import secrets
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_optional_user, write_audit_log
from app.models.entities import (
    Experiment,
    ExperimentVersion,
    ScenarioComparison,
    SharedExperiment,
    Simulation,
    User,
)
from app.schemas import (
    ExperimentCreateRequest,
    ExperimentResponse,
    ExperimentUpdateRequest,
    SavedComparisonCreateRequest,
)
from app.services.simulation_engine import simulation_engine

router = APIRouter(prefix="/api/experiments", tags=["Experiments"])


def _serialize(exp: Experiment) -> dict:
    sim_title = exp.simulation.title if exp.simulation else exp.simulation_id
    sim_cat = exp.simulation.category if exp.simulation else None
    return {
        "id": exp.id,
        "simulation_id": exp.simulation_id,
        "simulation_title": sim_title,
        "simulation_category": sim_cat,
        "model_version": getattr(exp, "model_version", get_settings().engine_version),
        "title": exp.title,
        "input_parameters": exp.input_parameters,
        "output_results": exp.output_results,
        "assumptions": exp.assumptions,
        "created_at": exp.created_at,
        "updated_at": exp.updated_at,
    }


def _check_access(exp: Experiment, user: User | None) -> None:
    """Enforce ownership when an experiment belongs to a registered user."""
    if exp.user_id is not None:
        if user is None or exp.user_id != user.id:
            raise HTTPException(status_code=403, detail="You do not have permission to access this experiment.")


@router.get("", response_model=list[ExperimentResponse])
def list_experiments(
    simulation_id: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    stmt = select(Experiment).order_by(Experiment.updated_at.desc())
    # Authenticated users see only their own experiments; guests see only guest (user_id IS NULL) experiments.
    if user is not None:
        stmt = stmt.where(Experiment.user_id == user.id)
    else:
        stmt = stmt.where(Experiment.user_id.is_(None))
    if simulation_id:
        stmt = stmt.where(Experiment.simulation_id == simulation_id)
    rows = db.scalars(stmt.offset(offset).limit(limit)).all()
    return [_serialize(r) for r in rows]


@router.post("", response_model=ExperimentResponse, status_code=201)
def create_experiment(
    payload: ExperimentCreateRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    try:
        sim = simulation_engine.get_simulation(payload.simulation_id)
        validated_params = sim.validate_inputs(payload.input_parameters)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    db_sim = db.get(Simulation, sim.id)
    if db_sim is None:
        db_sim = Simulation(
            id=sim.id,
            title=sim.title,
            description=sim.description,
            category=sim.category,
            model_type=sim.model_type,
            model_version=settings.engine_version,
            difficulty=sim.difficulty,
        )
        db.add(db_sim)
        db.flush()

    computed = simulation_engine.run(sim.id, validated_params, include_sensitivity=False)
    output_snapshot = {
        "primary_metric": computed["primary_metric"],
        "metrics": computed["metrics"],
        "summary": computed["summary"],
        "timeline": computed["timeline"],
    }
    assumptions_snapshot = computed["reality_check"]

    exp = Experiment(
        user_id=user.id if user else None,
        simulation_id=sim.id,
        model_version=settings.engine_version,
        title=payload.title.strip(),
        input_parameters=validated_params,
        output_results=output_snapshot,
        assumptions=assumptions_snapshot,
    )
    db.add(exp)
    db.flush()

    db.add(
        ExperimentVersion(
            experiment_id=exp.id,
            version_number=1,
            model_version=settings.engine_version,
            engine_version=settings.engine_version,
            input_parameters=validated_params,
            output_results=output_snapshot,
            assumptions=assumptions_snapshot,
            note="Initial saved snapshot",
        )
    )
    db.commit()
    db.refresh(exp)
    write_audit_log(db, "experiment.create", "experiment", exp.id, user_id=user.id if user else None)
    return _serialize(exp)


@router.get("/shared/{token}", response_model=ExperimentResponse)
def get_shared_experiment(token: str, db: Session = Depends(get_db)):
    share = db.scalar(select(SharedExperiment).where(SharedExperiment.share_token == token))
    if share is None:
        raise HTTPException(status_code=404, detail="Shared experiment link not found.")
    share.view_count += 1
    db.commit()
    return _serialize(share.experiment)


@router.get("/{experiment_id}", response_model=ExperimentResponse)
def get_experiment(
    experiment_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    exp = db.get(Experiment, experiment_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    _check_access(exp, user)
    return _serialize(exp)


@router.patch("/{experiment_id}", response_model=ExperimentResponse)
def update_experiment(
    experiment_id: str,
    payload: ExperimentUpdateRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    exp = db.get(Experiment, experiment_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    _check_access(exp, user)
    exp.title = payload.title.strip()
    db.commit()
    db.refresh(exp)
    write_audit_log(db, "experiment.rename", "experiment", exp.id, user_id=user.id if user else None)
    return _serialize(exp)


@router.post("/{experiment_id}/duplicate", response_model=ExperimentResponse, status_code=201)
def duplicate_experiment(
    experiment_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    src = db.get(Experiment, experiment_id)
    if src is None:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    _check_access(src, user)

    copy = Experiment(
        user_id=user.id if user else None,
        simulation_id=src.simulation_id,
        model_version=src.model_version,
        title=f"{src.title} (Copy)",
        input_parameters=dict(src.input_parameters),
        output_results=dict(src.output_results),
        assumptions=dict(src.assumptions),
    )
    db.add(copy)
    db.flush()
    db.add(
        ExperimentVersion(
            experiment_id=copy.id,
            version_number=1,
            model_version=src.model_version,
            engine_version=get_settings().engine_version,
            input_parameters=dict(src.input_parameters),
            output_results=dict(src.output_results),
            assumptions=dict(src.assumptions),
            note=f"Duplicated from {src.id}",
        )
    )
    db.commit()
    db.refresh(copy)
    return _serialize(copy)


@router.get("/{experiment_id}/versions")
def list_experiment_versions(
    experiment_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    exp = db.get(Experiment, experiment_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    _check_access(exp, user)
    rows = db.scalars(
        select(ExperimentVersion)
        .where(ExperimentVersion.experiment_id == experiment_id)
        .order_by(ExperimentVersion.version_number.desc())
    ).all()
    return {
        "experiment_id": experiment_id,
        "versions": [
            {
                "id": r.id,
                "version_number": r.version_number,
                "model_version": r.model_version,
                "engine_version": r.engine_version,
                "input_parameters": r.input_parameters,
                "output_results": r.output_results,
                "note": r.note,
                "created_at": r.created_at,
            }
            for r in rows
        ],
    }


@router.post("/{experiment_id}/share", status_code=201)
def share_experiment(
    experiment_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    exp = db.get(Experiment, experiment_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    _check_access(exp, user)
    token = secrets.token_urlsafe(18)
    share = SharedExperiment(experiment_id=exp.id, share_token=token)
    exp.is_public = True
    db.add(share)
    db.commit()
    write_audit_log(db, "experiment.share", "experiment", exp.id, user_id=user.id if user else None)
    return {"share_token": token, "share_path": f"/api/experiments/shared/{token}"}


@router.delete("/{experiment_id}", status_code=204)
def delete_experiment(
    experiment_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    exp = db.get(Experiment, experiment_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    _check_access(exp, user)
    db.delete(exp)
    db.commit()
    write_audit_log(db, "experiment.delete", "experiment", experiment_id, user_id=user.id if user else None)
    return None


@router.post("/comparisons", status_code=201)
def save_comparison(
    payload: SavedComparisonCreateRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    record = ScenarioComparison(
        user_id=user.id if user else None,
        title=payload.title.strip(),
        experiment_ids=payload.experiment_ids,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "title": record.title,
        "experiment_ids": record.experiment_ids,
        "created_at": record.created_at,
    }
