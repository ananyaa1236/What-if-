"""Advanced API endpoints: Alternate Timelines, Reverse Simulation,
Uncertainty Explorer (Monte Carlo), Butterfly Effect DAGs, Decision Arena, and Scenario Simplifier.
"""

from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.advanced_engine import (
    compute_alternate_timelines,
    run_monte_carlo,
    solve_reverse_simulation,
)
from app.services.butterfly_engine import evaluate_butterfly_chain, list_butterfly_chains
from app.services.decision_arena import get_arena_config, run_decision_arena
from app.services.simulation_engine import simulation_engine

router = APIRouter(prefix="/api/advanced", tags=["Advanced Lab"])


class AlternateTimelinesRequest(BaseModel):
    simulation_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)
    overrides: dict[str, dict[str, Any]] | None = None


class ReverseSimulationRequest(BaseModel):
    simulation_id: str
    target_value: float = Field(..., gt=0)
    horizon_value: float = Field(..., gt=0)
    constraints: dict[str, Any] = Field(default_factory=dict)


class MonteCarloRequest(BaseModel):
    simulation_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)
    variable_key: str | None = None
    min_value: float | None = None
    max_value: float | None = None
    distribution: str = "triangular"
    iterations: int = Field(default=2000, ge=500, le=10000)
    seed: int = 42


class ButterflyEvalRequest(BaseModel):
    overrides: dict[str, float] = Field(default_factory=dict)


class ArenaEvaluateRequest(BaseModel):
    allocations: dict[str, float]


class SimplifyRequest(BaseModel):
    simulation_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)


@router.post("/timelines")
def alternate_timelines(payload: AlternateTimelinesRequest):
    try:
        return compute_alternate_timelines(
            sim_id=payload.simulation_id,
            base_parameters=payload.parameters,
            overrides=payload.overrides,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/reverse")
def reverse_simulation(payload: ReverseSimulationRequest):
    try:
        return solve_reverse_simulation(
            sim_id=payload.simulation_id,
            target_value=payload.target_value,
            horizon_value=payload.horizon_value,
            constraints=payload.constraints,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/monte-carlo")
def monte_carlo_simulation(payload: MonteCarloRequest):
    try:
        return run_monte_carlo(
            sim_id=payload.simulation_id,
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


@router.get("/butterfly")
def list_chains():
    return {"items": list_butterfly_chains()}


@router.post("/butterfly/{chain_id}/evaluate")
def evaluate_chain(chain_id: str, payload: ButterflyEvalRequest):
    try:
        return evaluate_butterfly_chain(chain_id, payload.overrides)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/arena")
def arena_config():
    return get_arena_config()


@router.post("/arena/evaluate")
def arena_evaluate(payload: ArenaEvaluateRequest):
    try:
        return run_decision_arena(payload.allocations)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/simplify")
def simplify_scenario(payload: SimplifyRequest):
    """Plain-language Scenario Simplifier grounded strictly in deterministic backend output."""
    try:
        res = simulation_engine.run(payload.simulation_id, payload.parameters, include_sensitivity=True)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    pm = res["primary_metric"]
    top = res["sensitivity"][0] if res["sensitivity"] else None
    sim_id = payload.simulation_id

    butterfly_link = {
        "daily-savings": "/lab?tab=butterfly&chain=petrol-price-ripple",
        "study-time": "/lab?tab=butterfly&chain=study-habit-ripple",
        "plastic-reduction": "/lab?tab=butterfly&chain=plastic-policy-ripple",
    }.get(sim_id, "/lab?tab=butterfly")

    hidden_consequences = {
        "daily-savings": ["Inflation erosion over long horizons", "Interest rate policy shifts", "Opportunity cost vs diversified investing"],
        "monthly-investment": ["Sequence-of-returns volatility risk", "Capital gains taxation", "Behavioral panic during market drawdowns"],
        "study-time": ["Sleep & cognitive fatigue on long blocks", "Active recall vs passive reading gap", "Burnout risk across unbroken weeks"],
        "plastic-reduction": ["Upfront footprint of reusable substitutes", "Municipal collection weight reductions", "Consumer convenience habits"],
        "public-transport": ["Induced road demand on freed lanes", "Transit crowding & fleet capacity", "Last-mile walking/cycling access"],
        "product-pricing": ["Competitor price response", "Customer brand perception", "Fixed vs variable cost scale shifts"],
    }.get(sim_id, ["External market conditions", "Behavioral adaptation over time"])

    follow_ups = [
        {
            "label": "Test Optimistic / Pessimistic futures",
            "to": f"/simulations/{sim_id}?tab=timelines",
        },
        {
            "label": "Work backward from a target goal",
            "to": f"/simulations/{sim_id}?tab=reverse",
        },
        {
            "label": "Explore uncertainty with Monte Carlo",
            "to": f"/simulations/{sim_id}?tab=uncertainty",
        },
        {
            "label": "Trace interconnected ripple effects",
            "to": butterfly_link,
        },
    ]

    plain_summary = (
        f"With your current inputs, this {res['classification'].lower()} model produces "
        f"{pm['value']:,.1f} {pm['unit']} for {pm['label'].lower()}. "
        + (
            f"The single biggest lever is {top['label'].lower()}, which swings the outcome by about "
            f"{top['impact_pct']}% when nudged ±20%. "
            if top and top.get("impact_pct") is not None
            else ""
        )
        + "Remember: this is an assumption-driven model rather than a guaranteed prediction."
    )

    return {
        "simulation_id": sim_id,
        "plain_summary": plain_summary,
        "hidden_consequences": hidden_consequences,
        "follow_up_experiments": follow_ups,
    }
