"""Simulation catalog, cached execution, comparison (up to 5), reverse solver,
sensitivity analysis, Monte Carlo, and NetworkX graph propagation endpoints.
"""

import time
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_optional_user
from app.models.entities import SimulationResult, SimulationRun, User
from app.schemas import ScenarioCompareRequest, SimulationRunRequest
from app.services.advanced_engine import run_monte_carlo
from app.services.cache import build_cache_key, get_cached, set_cached
from app.services.comparison_engine import compare_scenarios
from app.services.dependency_engine import propagate_shock
from app.services.reverse_solver import solve_reverse
from app.services.simulation_engine import simulation_engine

router = APIRouter(prefix="/api/simulations", tags=["Simulations"])


class UniversalRunRequest(BaseModel):
    model_id: str = Field(..., min_length=1, max_length=64)
    parameters: dict[str, Any] = Field(default_factory=dict)
    baseline_parameters: dict[str, Any] | None = None
    include_sensitivity: bool = True


class ReverseV2Request(BaseModel):
    model_id: str
    target_value: float = Field(..., gt=0)
    horizon_value: float = Field(..., gt=0)
    constraints: dict[str, Any] = Field(default_factory=dict)
    solve_for: str = "primary_input"


class SensitivityV2Request(BaseModel):
    model_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)


class HeatmapRequest(BaseModel):
    model_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)
    x_key: str | None = None
    y_key: str | None = None
    steps: int = Field(default=7, ge=4, le=12)


class MonteCarloV2Request(BaseModel):
    model_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)
    variable_key: str | None = None
    min_value: float | None = None
    max_value: float | None = None
    distribution: str = "triangular"
    iterations: int = Field(default=2000, ge=500, le=50000)
    seed: int = 42


class PropagateRequest(BaseModel):
    chain_id: str = "petrol-price-ripple"
    overrides: dict[str, float] = Field(default_factory=dict)


def _execute_with_cache_and_provenance(
    db: Session,
    user: User | None,
    sim_id: str,
    parameters: dict[str, Any],
    baseline_parameters: dict[str, Any] | None = None,
    include_sensitivity: bool = True,
) -> dict[str, Any]:
    settings = get_settings()
    start = time.perf_counter()
    cache_key = build_cache_key(
        model_id=sim_id,
        model_version=settings.engine_version,
        engine_version=settings.engine_version,
        parameters=parameters,
        exec_config={"baseline": baseline_parameters, "sensitivity": include_sensitivity},
    )

    cached = get_cached(cache_key)
    cache_hit = cached is not None
    if cached is not None:
        result = dict(cached)
        result["cache_hit"] = True
    else:
        result = simulation_engine.run(
            sim_id=sim_id,
            raw_parameters=parameters,
            raw_baseline=baseline_parameters,
            include_sensitivity=include_sensitivity,
        )
        set_cached(cache_key, result, ttl_seconds=300)
        result["cache_hit"] = False

    duration_ms = round((time.perf_counter() - start) * 1000, 3)
    result["execution_ms"] = duration_ms
    result["cache_key"] = cache_key[:16]

    # Record lightweight execution provenance
    try:
        run_row = SimulationRun(
            user_id=user.id if user else None,
            simulation_id=sim_id,
            model_version=settings.engine_version,
            engine_version=settings.engine_version,
            cache_key=cache_key,
            input_parameters=result["parameters"],
            cache_hit=cache_hit,
            duration_ms=duration_ms,
            status="completed",
        )
        db.add(run_row)
        db.flush()
        db.add(
            SimulationResult(
                run_id=run_row.id,
                primary_metric_value=float(result["primary_metric"]["value"]),
                summary=result.get("summary", {}),
            )
        )
        db.commit()
    except Exception:
        db.rollback()

    return result


@router.get("")
def list_simulations(
    category: str | None = Query(default=None, description="Filter by domain category"),
    search: str | None = Query(default=None, description="Search title, description, or category"),
    difficulty: str | None = Query(default=None, description="Filter by difficulty level"),
    sort: str = Query(default="featured", description="Sort order: featured, name, difficulty, category"),
):
    sims = simulation_engine.list_simulations(
        category=category,
        search=search,
        difficulty=difficulty,
        sort=sort,
    )
    return {
        "items": sims,
        "total": len(sims),
        "categories": simulation_engine.list_categories(),
    }


@router.post("/run")
def run_universal(
    payload: UniversalRunRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    try:
        return _execute_with_cache_and_provenance(
            db, user, payload.model_id, payload.parameters, payload.baseline_parameters, payload.include_sensitivity
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/compare")
def compare_v2(payload: ScenarioCompareRequest):
    try:
        return compare_scenarios(payload)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/reverse")
def reverse_v2(payload: ReverseV2Request):
    try:
        return solve_reverse(
            sim_id=payload.model_id,
            target_value=payload.target_value,
            horizon_value=payload.horizon_value,
            constraints=payload.constraints,
            solve_for=payload.solve_for,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/sensitivity")
def sensitivity_v2(payload: SensitivityV2Request):
    try:
        res = simulation_engine.run(payload.model_id, payload.parameters, include_sensitivity=True)
        return {
            "model_id": payload.model_id,
            "primary_metric": res["primary_metric"],
            "sensitivity": res["sensitivity"],
            "sensitivity_summary": res.get("sensitivity_summary", ""),
        }
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/heatmap")
def sensitivity_heatmap(payload: HeatmapRequest):
    """Compute a real deterministic 2D parameter sweep grid for interactive heatmaps."""
    try:
        sim = simulation_engine.get_simulation(payload.model_id)
        base_params = sim.validate_inputs(payload.parameters)
        num_params = [p for p in sim.get_parameters() if p.type == "number" and p.sensitivity_eligible]
        if len(num_params) < 2:
            raise ValueError("At least two numeric variables are required for a 2D heatmap sweep.")

        x_def = next((p for p in num_params if p.key == payload.x_key), num_params[0])
        y_def = next((p for p in num_params if p.key == payload.y_key and p.key != x_def.key), None)
        if y_def is None:
            y_def = next(p for p in num_params if p.key != x_def.key)

        import numpy as np

        def _grid_vals(pdef):
            vals = np.linspace(float(pdef.min), float(pdef.max), payload.steps)
            if pdef.step and pdef.step >= 1 and float(pdef.step).is_integer():
                return [int(round(v)) for v in vals]
            return [round(float(v), 2) for v in vals]

        x_vals = _grid_vals(x_def)
        y_vals = _grid_vals(y_def)

        matrix = []
        all_outputs = []
        for yv in y_vals:
            row = []
            for xv in x_vals:
                p_try = dict(base_params, **{x_def.key: xv, y_def.key: yv})
                valid = sim.validate_inputs(p_try)
                out = float(sim.calculate(valid)["primary_metric"])
                all_outputs.append(out)
                row.append(round(out, 2))
            matrix.append(row)

        return {
            "model_id": sim.id,
            "primary_metric_label": sim.primary_metric_label,
            "primary_metric_unit": sim.primary_metric_unit,
            "x_axis": {"key": x_def.key, "label": x_def.label, "unit": x_def.unit, "values": x_vals},
            "y_axis": {"key": y_def.key, "label": y_def.label, "unit": y_def.unit, "values": y_vals},
            "matrix": matrix,
            "min_value": min(all_outputs),
            "max_value": max(all_outputs),
            "causation_note": (
                "Heatmap reflects mathematical model sensitivity across fixed assumptions, not guaranteed real-world causation."
            ),
        }
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/monte-carlo")
def monte_carlo_v2(payload: MonteCarloV2Request):
    max_it = get_settings().max_monte_carlo_iterations
    if payload.iterations > max_it:
        raise HTTPException(status_code=422, detail=f"Iterations cannot exceed {max_it}.")
    try:
        return run_monte_carlo(
            sim_id=payload.model_id,
            base_parameters=payload.parameters,
            variable_key=payload.variable_key,
            min_value=payload.min_value,
            max_value=payload.max_value,
            distribution=payload.distribution,
            iterations=payload.iterations,
            seed=payload.seed,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/propagate")
def propagate_dependency_graph(payload: PropagateRequest):
    try:
        return propagate_shock(payload.chain_id, payload.overrides)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/{simulation_id}")
def get_simulation(simulation_id: str):
    try:
        sim = simulation_engine.get_simulation(simulation_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return sim.get_metadata()


@router.post("/{simulation_id}/run")
def run_simulation(
    simulation_id: str,
    payload: SimulationRunRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    try:
        return _execute_with_cache_and_provenance(
            db, user, simulation_id, payload.parameters, payload.baseline_parameters, payload.include_sensitivity
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
