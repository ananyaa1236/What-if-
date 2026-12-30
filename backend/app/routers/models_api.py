"""Dynamic Model Registry and NetworkX Graph endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import ModelVersion
from app.services.dependency_engine import get_model_graph_mapping
from app.services.model_registry import get_model_descriptor, list_registered_models

router = APIRouter(prefix="/api/models", tags=["Models"])


@router.get("")
def list_models(domain: str | None = Query(default=None)):
    items = list_registered_models(domain=domain)
    return {"items": items, "total": len(items)}


@router.get("/{model_id}")
def get_model(model_id: str):
    try:
        return get_model_descriptor(model_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/{model_id}/versions")
def list_model_versions(model_id: str, db: Session = Depends(get_db)):
    rows = db.scalars(
        select(ModelVersion)
        .where(ModelVersion.simulation_id == model_id)
        .order_by(ModelVersion.created_at.desc())
    ).all()
    if not rows:
        raise HTTPException(status_code=404, detail=f"No published versions found for model '{model_id}'.")
    return {
        "model_id": model_id,
        "versions": [
            {
                "id": r.id,
                "version": r.version,
                "formula_summary": r.formula_summary,
                "assumptions": r.assumptions,
                "limitations": r.limitations,
                "is_published": r.is_published,
                "created_at": r.created_at,
            }
            for r in rows
        ],
    }


@router.get("/{model_id}/graph")
def get_model_graph(model_id: str):
    try:
        return get_model_graph_mapping(model_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
