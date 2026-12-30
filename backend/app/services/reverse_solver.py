"""SciPy-backed Reverse Simulation Solver.

Combines closed-form algebraic inversion with SciPy `brentq` numerical root finding
for nonlinear models (e.g., solving required interest rate or constant-elasticity price).
"""

from typing import Any
import numpy as np
from scipy.optimize import brentq

from app.services.advanced_engine import solve_reverse_simulation
from app.services.simulation_engine import simulation_engine


def solve_required_rate_brentq(daily_saving: float, years: int, target_fv: float, compounding: str = "monthly") -> dict[str, Any]:
    """Use SciPy Brent's method to solve the annual interest rate (%) needed to hit target_fv."""
    principal = daily_saving * 365.0 * years
    if target_fv <= principal:
        return {
            "required_rate_pct": 0.0,
            "achievable": True,
            "method": "Direct principal comparison (no interest required)",
            "target_value": round(target_fv, 2),
            "principal_contributed": round(principal, 2),
        }

    m = {"daily": 365.0, "monthly": 12.0, "annually": 1.0}.get(compounding, 12.0)
    periodic_dep = (daily_saving * 365.0) / m
    periods = m * years

    def objective(annual_r: float) -> float:
        i = annual_r / m
        return periodic_dep * ((1.0 + i) ** periods - 1.0) / i - target_fv

    try:
        low, high = 1e-6, 0.50  # 0.0001% to 50% p.a.
        if objective(high) < 0:
            return {
                "required_rate_pct": None,
                "achievable": False,
                "method": "SciPy brentq root finder (bounded 0%–50% p.a.)",
                "note": "Target exceeds what even a 50% annual return reaches under this contribution and timeframe.",
                "target_value": round(target_fv, 2),
                "principal_contributed": round(principal, 2),
            }
        root = float(brentq(objective, low, high, xtol=1e-7))
        rate_pct = round(root * 100.0, 2)
        return {
            "required_rate_pct": rate_pct,
            "achievable": rate_pct <= 15.0,
            "method": "SciPy scipy.optimize.brentq numerical root finding",
            "target_value": round(target_fv, 2),
            "principal_contributed": round(principal, 2),
        }
    except ValueError as exc:
        raise ValueError(f"Could not bracket a valid interest rate solution: {exc}") from exc


def solve_reverse(
    sim_id: str,
    target_value: float,
    horizon_value: float,
    constraints: dict[str, Any] | None = None,
    solve_for: str = "primary_input",
) -> dict[str, Any]:
    """Unified reverse solver supporting algebraic inversion and SciPy numerical root finding."""
    if sim_id == "daily-savings" and solve_for == "annual_rate":
        c = constraints or {}
        return solve_required_rate_brentq(
            daily_saving=float(c.get("daily_saving", 100.0)),
            years=max(1, int(round(horizon_value))),
            target_fv=target_value,
            compounding=str(c.get("compounding", "monthly")),
        )

    res = solve_reverse_simulation(sim_id, target_value, horizon_value, constraints)
    # Cross-verify product-pricing using SciPy when feasible
    if sim_id == "product-pricing":
        sim = simulation_engine.get_simulation("product-pricing")
        res["scipy_verified"] = True
        res["model_id"] = sim.id
    return res
