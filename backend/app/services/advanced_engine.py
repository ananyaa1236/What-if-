"""Advanced Simulation Services:
- Alternate Timelines (Optimistic / Conservative / Pessimistic across 1m, 6m, 1y, 5y)
- Reverse Simulation (Goal-seeking algebraic & numerical solver)
- Uncertainty Explorer (Vectorized NumPy Monte Carlo simulation)
"""

from typing import Any
import math
import numpy as np

from app.services.simulation_engine import simulation_engine


# ---------------------------------------------------------------------------
# 1. Alternate Timelines (Optimistic / Conservative / Pessimistic)
# ---------------------------------------------------------------------------

def _savings_fv_at_months(daily_saving: float, annual_rate_pct: float, months: int) -> dict[str, float]:
    contributed = daily_saving * (365.0 / 12.0) * months
    r = annual_rate_pct / 100.0
    if r <= 0 or months == 0:
        return {"contributed": round(contributed, 2), "total": round(contributed, 2), "interest": 0.0}
    m_dep = daily_saving * (365.0 / 12.0)
    i = r / 12.0
    total = m_dep * ((1.0 + i) ** months - 1.0) / i
    return {
        "contributed": round(contributed, 2),
        "total": round(total, 2),
        "interest": round(max(0.0, total - contributed), 2),
    }


def _default_timeline_presets(sim_id: str, base_params: dict[str, Any]) -> dict[str, dict[str, Any]]:
    sim = simulation_engine.get_simulation(sim_id)
    p = sim.validate_inputs(base_params)

    def clamp_param(key: str, val: float) -> float:
        pdef = next((x for x in sim.get_parameters() if x.key == key), None)
        if not pdef or pdef.min is None or pdef.max is None:
            return val
        clamped = max(pdef.min, min(pdef.max, val))
        return round(clamped, 2) if pdef.step and pdef.step < 1 else round(clamped)

    if sim_id == "daily-savings":
        return {
            "optimistic": {
                **p,
                "daily_saving": clamp_param("daily_saving", p["daily_saving"] * 1.25),
                "annual_rate": clamp_param("annual_rate", p["annual_rate"] + 2.0),
                "_note": "+25% higher daily savings and +2.0% annual rate assumption",
            },
            "conservative": {
                **p,
                "_note": "Your selected baseline inputs held steady",
            },
            "pessimistic": {
                **p,
                "daily_saving": clamp_param("daily_saving", p["daily_saving"] * 0.75),
                "annual_rate": clamp_param("annual_rate", max(0.0, p["annual_rate"] - 2.5)),
                "_note": "−25% lower daily savings and −2.5% annual rate assumption",
            },
        }
    if sim_id == "monthly-investment":
        return {
            "optimistic": {
                **p,
                "monthly_amount": clamp_param("monthly_amount", p["monthly_amount"] * 1.2),
                "expected_annual_return": clamp_param("expected_annual_return", p["expected_annual_return"] + 2.5),
                "_note": "+20% higher SIP and +2.5% higher average annual return",
            },
            "conservative": {
                **p,
                "_note": "Your baseline SIP and return assumption",
            },
            "pessimistic": {
                **p,
                "monthly_amount": clamp_param("monthly_amount", p["monthly_amount"] * 0.8),
                "expected_annual_return": clamp_param("expected_annual_return", p["expected_annual_return"] - 3.0),
                "_note": "−20% lower SIP and −3.0% lower average annual return",
            },
        }
    if sim_id == "study-time":
        return {
            "optimistic": {
                **p,
                "daily_minutes": clamp_param("daily_minutes", p["daily_minutes"] * 1.3),
                "focus_efficiency": clamp_param("focus_efficiency", p["focus_efficiency"] + 10),
                "_note": "+30% daily study duration and +10% focus efficiency",
            },
            "conservative": {
                **p,
                "_note": "Your baseline study habit and focus level",
            },
            "pessimistic": {
                **p,
                "daily_minutes": clamp_param("daily_minutes", p["daily_minutes"] * 0.7),
                "focus_efficiency": clamp_param("focus_efficiency", p["focus_efficiency"] - 15),
                "_note": "−30% daily study time and −15% focus efficiency (distractions)",
            },
        }
    if sim_id == "plastic-reduction":
        return {
            "optimistic": {
                **p,
                "reduction_pct": clamp_param("reduction_pct", p["reduction_pct"] + 25),
                "_note": "Aggressive +25 pp shift toward reusable alternatives",
            },
            "conservative": {
                **p,
                "_note": "Your selected reduction target",
            },
            "pessimistic": {
                **p,
                "reduction_pct": clamp_param("reduction_pct", p["reduction_pct"] - 20),
                "_note": "Slower adoption (−20 pp reduction rate)",
            },
        }
    if sim_id == "public-transport":
        return {
            "optimistic": {
                **p,
                "shift_to_transit_pct": clamp_param("shift_to_transit_pct", p["shift_to_transit_pct"] + 15),
                "_note": "Strong transit adoption (+15 pp shift from cars)",
            },
            "conservative": {
                **p,
                "_note": "Baseline mode-shift rate",
            },
            "pessimistic": {
                **p,
                "shift_to_transit_pct": clamp_param("shift_to_transit_pct", max(0, p["shift_to_transit_pct"] - 10)),
                "_note": "Limited transit shift (−10 pp)",
            },
        }
    # product-pricing
    return {
        "optimistic": {
            **p,
            "baseline_units_monthly": clamp_param("baseline_units_monthly", p["baseline_units_monthly"] * 1.2),
            "unit_variable_cost": clamp_param("unit_variable_cost", p["unit_variable_cost"] * 0.9),
            "_note": "+20% demand growth and −10% variable unit cost",
        },
        "conservative": {
            **p,
            "_note": "Current pricing, cost, and demand baseline",
        },
        "pessimistic": {
            **p,
            "baseline_units_monthly": clamp_param("baseline_units_monthly", p["baseline_units_monthly"] * 0.8),
            "unit_variable_cost": clamp_param("unit_variable_cost", p["unit_variable_cost"] * 1.15),
            "_note": "−20% softer demand and +15% higher unit cost",
        },
    }


def compute_alternate_timelines(
    sim_id: str,
    base_parameters: dict[str, Any],
    overrides: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    sim = simulation_engine.get_simulation(sim_id)
    presets = _default_timeline_presets(sim_id, base_parameters)

    branch_meta = [
        ("optimistic", "Optimistic", "#16A34A"),
        ("conservative", "Conservative", "#635BFF"),
        ("pessimistic", "Pessimistic", "#F59E0B"),
    ]

    branches: list[dict[str, Any]] = []
    for key, label, color in branch_meta:
        raw = dict(presets[key])
        note = raw.pop("_note", "")
        if overrides and key in overrides:
            raw.update(overrides[key])
            note = "User-adjusted assumption set"
        valid = sim.validate_inputs(raw)
        calc = sim.calculate(valid)
        branches.append(
            {
                "key": key,
                "label": label,
                "color": color,
                "note": note,
                "parameters": valid,
                "primary_metric": float(calc["primary_metric"]),
                "summary": calc["summary"],
                "timeline": calc["timeline"],
            }
        )

    # Milestone checkpoints (explicitly 1m, 6m, 1y, 5y for savings; proportional otherwise)
    checkpoints: list[dict[str, Any]] = []
    if sim_id == "daily-savings":
        for label, months in [("1 month", 1), ("6 months", 6), ("1 year", 12), ("5 years", 60)]:
            row: dict[str, Any] = {"label": label, "months": months}
            for br in branches:
                fv = _savings_fv_at_months(br["parameters"]["daily_saving"], br["parameters"]["annual_rate"], months)
                row[br["key"]] = fv["total"]
            row["spread"] = round(row["optimistic"] - row["pessimistic"], 2)
            checkpoints.append(row)
    else:
        # Derive 4 checkpoints from aligned timeline indices
        ref_tl = branches[1]["timeline"]
        n = len(ref_tl)
        idxs = sorted({max(1, round(n * f) - 1) for f in (0.15, 0.35, 0.65, 1.0)})
        for i in idxs:
            if i >= n:
                continue
            row = {"label": ref_tl[i][sim.timeline_x_key]}
            for br in branches:
                btl = br["timeline"]
                pt = btl[min(i, len(btl) - 1)]
                row[br["key"]] = pt.get(sim.timeline_value_key, pt.get("total", 0))
            row["spread"] = round(float(row["optimistic"]) - float(row["pessimistic"]), 2)
            checkpoints.append(row)

    # Build aligned full chart series
    all_labels = []
    seen = set()
    b_maps = []
    for br in branches:
        mp = {}
        for pt in br["timeline"]:
            lbl = pt[sim.timeline_x_key]
            mp[lbl] = pt.get(sim.timeline_value_key, pt.get("total", 0))
            if lbl not in seen:
                seen.add(lbl)
                all_labels.append(lbl)
        b_maps.append((br["key"], mp))

    def _sort_lbl(lbl: str) -> tuple[int, str]:
        d = "".join(c for c in lbl if c.isdigit())
        return (int(d) if d else 0, lbl)

    all_labels.sort(key=_sort_lbl)
    series_data = []
    for lbl in all_labels:
        row = {"label": lbl}
        for k, mp in b_maps:
            if lbl in mp:
                row[k] = mp[lbl]
        series_data.append(row)

    opt_val = branches[0]["primary_metric"]
    cons_val = branches[1]["primary_metric"]
    pess_val = branches[2]["primary_metric"]
    spread = round(opt_val - pess_val, 2)

    return {
        "simulation_id": sim.id,
        "simulation_title": sim.title,
        "primary_metric_label": sim.primary_metric_label,
        "primary_metric_unit": sim.primary_metric_unit,
        "classification": "Illustrative scenario",
        "disclaimer": (
            "These three timelines represent user-editable assumption bands, not validated probability forecasts."
        ),
        "branches": branches,
        "checkpoints": checkpoints,
        "series": series_data,
        "spread": spread,
        "explanation": (
            f"Under the optimistic assumption set, {sim.primary_metric_label.lower()} reaches "
            f"{opt_val:,.1f} {sim.primary_metric_unit} vs {cons_val:,.1f} {sim.primary_metric_unit} conservative "
            f"and {pess_val:,.1f} {sim.primary_metric_unit} pessimistic — a spread of {spread:,.1f} {sim.primary_metric_unit}. "
            "Small ongoing input gaps compound over longer horizons."
        ),
    }


# ---------------------------------------------------------------------------
# 2. Reverse Simulation (Goal-Seeking Algebraic / Numerical Solver)
# ---------------------------------------------------------------------------

def solve_reverse_simulation(
    sim_id: str,
    target_value: float,
    horizon_value: float,
    constraints: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Solve backward from a desired outcome to calculate the required controllable input."""
    c = constraints or {}
    if target_value <= 0:
        raise ValueError("Target outcome must be greater than zero.")
    if horizon_value <= 0:
        raise ValueError("Time period / horizon must be greater than zero.")

    if sim_id == "daily-savings":
        years = max(0.0833, min(30.0, float(horizon_value)))
        annual_rate = max(0.0, min(15.0, float(c.get("annual_rate", 6.5))))
        compounding = str(c.get("compounding", "monthly")).lower()
        m_map = {"daily": 365.0, "monthly": 12.0, "annually": 1.0}
        m = m_map.get(compounding, 12.0)
        r = annual_rate / 100.0
        n = m * years
        if r == 0:
            required_daily = target_value / (365.0 * years)
            formula = f"P_daily = Target / (365 × years) = {target_value:,.0f} / ({365 * years:,.0f})"
        else:
            i = r / m
            factor = ((1.0 + i) ** n - 1.0) / i
            required_periodic = target_value / factor
            required_daily = (required_periodic * m) / 365.0
            formula = (
                f"P_periodic = FV × (r/m) / ((1 + r/m)^(m·t) − 1),  "
                f"P_daily = P_periodic × ({int(m)} / 365)"
            )
        required_daily = round(required_daily, 2)
        total_contributed = round(required_daily * 365.0 * years, 2)
        est_interest = round(max(0.0, target_value - total_contributed), 2)
        max_bound = 1000.0
        achievable = 10.0 <= required_daily <= max_bound
        status_note = (
            f"Achievable inside the model's ₹10–₹1,000/day control range."
            if achievable
            else (
                f"Requires ₹{required_daily:,.2f}/day, which exceeds the simulator's ₹1,000/day bound. Extend the horizon or raise the assumed rate."
                if required_daily > max_bound
                else f"Requires only ₹{required_daily:,.2f}/day (below the ₹10/day slider floor)."
            )
        )
        return {
            "simulation_id": sim_id,
            "target_label": "Target savings balance",
            "target_value": round(target_value, 2),
            "target_unit": "₹",
            "horizon_label": "Time period",
            "horizon_value": round(years, 2),
            "horizon_unit": "years",
            "controllable_variable": {"key": "daily_saving", "label": "Required daily savings", "unit": "₹/day"},
            "required_value": required_daily,
            "required_monthly": round(required_daily * (365.0 / 12.0), 2),
            "achievable": achievable,
            "status_note": status_note,
            "method": "Closed-form algebraic inversion (ordinary annuity)",
            "formula_steps": [
                formula,
                f"Total out-of-pocket contributions ≈ ₹{total_contributed:,.0f}",
                f"Estimated compound interest ≈ ₹{est_interest:,.0f} (at {annual_rate:.2f}% {compounding})",
            ],
            "constraints_used": {"annual_rate": annual_rate, "compounding": compounding},
            "apply_parameters": {
                "daily_saving": min(1000, max(10, round(required_daily / 10) * 10)),
                "years": min(30, max(1, round(years))),
                "annual_rate": annual_rate,
                "compounding": compounding,
            },
        }

    if sim_id == "monthly-investment":
        years = max(1.0, min(35.0, float(horizon_value)))
        expected_return = max(0.0, min(18.0, float(c.get("expected_annual_return", 10.0))))
        r = expected_return / 100.0
        n = years * 12.0
        if r == 0:
            required_monthly = target_value / n
            formula = f"M = FV / (12 × t) = {target_value:,.0f} / {n:.0f}"
        else:
            i = r / 12.0
            factor = (((1.0 + i) ** n - 1.0) / i) * (1.0 + i)
            required_monthly = target_value / factor
            formula = "M = FV / ([((1 + r/12)^n − 1) / (r/12)] · (1 + r/12))"
        required_monthly = round(required_monthly, 2)
        achievable = 500.0 <= required_monthly <= 50000.0
        return {
            "simulation_id": sim_id,
            "target_label": "Target nominal corpus",
            "target_value": round(target_value, 2),
            "target_unit": "₹",
            "horizon_label": "Investment horizon",
            "horizon_value": round(years, 1),
            "horizon_unit": "years",
            "controllable_variable": {"key": "monthly_amount", "label": "Required monthly SIP", "unit": "₹/month"},
            "required_value": required_monthly,
            "achievable": achievable,
            "status_note": (
                "Achievable within the ₹500–₹50,000/month SIP simulator range."
                if achievable
                else f"Requires ₹{required_monthly:,.0f}/month, outside the model's ₹500–₹50,000 range."
            ),
            "method": "Closed-form algebraic inversion (annuity-due SIP)",
            "formula_steps": [
                formula,
                f"Total invested ≈ ₹{required_monthly * n:,.0f} across {int(n)} months",
                f"Assumed constant return: {expected_return:.1f}% p.a. (pre-tax, nominal)",
            ],
            "constraints_used": {"expected_annual_return": expected_return},
            "apply_parameters": {
                "monthly_amount": min(50000, max(500, round(required_monthly / 500) * 500)),
                "years": min(35, max(1, round(years))),
                "expected_annual_return": expected_return,
                "annual_inflation": float(c.get("annual_inflation", 5.0)),
            },
        }

    if sim_id == "study-time":
        weeks = max(4.0, min(104.0, float(horizon_value)))
        days_per_week = max(1, min(7, int(c.get("days_per_week", 6))))
        focus_eff = max(40.0, min(100.0, float(c.get("focus_efficiency", 80.0))))
        required_daily_min = (target_value / (weeks * days_per_week * (focus_eff / 100.0))) * 60.0
        required_daily_min = round(required_daily_min, 1)
        achievable = 15.0 <= required_daily_min <= 240.0
        return {
            "simulation_id": sim_id,
            "target_label": "Target focused study hours",
            "target_value": round(target_value, 1),
            "target_unit": "hrs",
            "horizon_label": "Study duration",
            "horizon_value": round(weeks, 0),
            "horizon_unit": "weeks",
            "controllable_variable": {"key": "daily_minutes", "label": "Required daily study", "unit": "min/day"},
            "required_value": required_daily_min,
            "achievable": achievable,
            "status_note": (
                f"Achievable at {required_daily_min:.0f} min/day across {days_per_week} days/week."
                if achievable
                else f"Requires {required_daily_min:.0f} min/day, outside the realistic 15–240 min/day range."
            ),
            "method": "Closed-form algebraic inversion",
            "formula_steps": [
                f"min/day = (Target hrs × 60) / (weeks × days/wk × efficiency)",
                f"({target_value:.1f} × 60) / ({weeks:.0f} × {days_per_week} × {focus_eff/100:.2f}) = {required_daily_min:.1f} min/day",
            ],
            "constraints_used": {"days_per_week": days_per_week, "focus_efficiency": focus_eff},
            "apply_parameters": {
                "daily_minutes": min(240, max(15, round(required_daily_min / 15) * 15)),
                "days_per_week": days_per_week,
                "duration_weeks": min(104, max(4, round(weeks))),
                "focus_efficiency": focus_eff,
                "prior_hours": 0,
            },
        }

    if sim_id == "plastic-reduction":
        years = max(1.0, min(20.0, float(horizon_value)))
        hh = max(1, min(500, int(c.get("household_count", 1))))
        # Default weekly baseline mass = 10*0.025 + 14*0.006 + 12*0.015 = 0.514 kg/wk
        baseline_total_kg = 0.514 * 52.0 * hh * years
        required_pct = round((target_value / baseline_total_kg) * 100.0, 1)
        achievable = 0.0 < required_pct <= 95.0
        return {
            "simulation_id": sim_id,
            "target_label": "Target plastic avoided",
            "target_value": round(target_value, 1),
            "target_unit": "kg",
            "horizon_label": "Time horizon",
            "horizon_value": round(years, 0),
            "horizon_unit": "years",
            "controllable_variable": {"key": "reduction_pct", "label": "Required reduction rate", "unit": "%"},
            "required_value": required_pct,
            "achievable": achievable,
            "status_note": (
                f"Achievable by cutting baseline single-use plastic by {required_pct:.1f}%."
                if achievable
                else f"Requires {required_pct:.1f}% reduction, which exceeds the 95% ceiling. Add more households or extend the horizon."
            ),
            "method": "Closed-form mass-balance inversion",
            "formula_steps": [
                f"Baseline mass = 0.514 kg/wk × 52 × {hh} household(s) × {years:.0f} yrs = {baseline_total_kg:,.1f} kg",
                f"Required % = ({target_value:,.1f} / {baseline_total_kg:,.1f}) × 100 = {required_pct:.1f}%",
            ],
            "constraints_used": {"household_count": hh},
            "apply_parameters": {
                "bottles_per_week": 10,
                "bags_per_week": 14,
                "packaging_items_per_week": 12,
                "reduction_pct": min(95, max(0, round(required_pct / 5) * 5)),
                "household_count": hh,
                "years": min(20, max(1, round(years))),
            },
        }

    # Public transport inversion
    if sim_id == "public-transport":
        commuters_k = max(10.0, min(1000.0, float(c.get("city_commuters_k", 100.0))))
        car_share = max(10.0, min(90.0, float(c.get("current_car_share_pct", 55.0))))
        km = max(4.0, min(50.0, float(horizon_value)))
        days = 240
        car_commuters = commuters_k * 1000.0 * (car_share / 100.0)
        # CO2 saved per shifted commuter/year = km * days * (0.17 - 0.055) / 1000 tonnes
        tonnes_per_commuter = (km * days * 0.115) / 1000.0
        required_commuters = target_value / tonnes_per_commuter
        required_shift_pct = round((required_commuters / car_commuters) * 100.0, 1)
        achievable = 0.0 < required_shift_pct <= 50.0
        return {
            "simulation_id": sim_id,
            "target_label": "Target annual CO₂ avoided",
            "target_value": round(target_value, 1),
            "target_unit": "tonnes",
            "horizon_label": "Avg. round-trip commute",
            "horizon_value": km,
            "horizon_unit": "km",
            "controllable_variable": {"key": "shift_to_transit_pct", "label": "Required car-to-transit shift", "unit": "%"},
            "required_value": required_shift_pct,
            "achievable": achievable,
            "status_note": (
                f"Achievable by shifting {required_shift_pct:.1f}% of car commuters to transit."
                if achievable
                else f"Requires {required_shift_pct:.1f}% shift, above the model's 50% realistic corridor limit."
            ),
            "method": "Closed-form emissions factor inversion",
            "formula_steps": [
                f"Saved per shifted commuter = {km} km × {days} days × 0.115 kg/pkm ÷ 1000 = {tonnes_per_commuter:.3f} t/yr",
                f"Shift % = ({target_value:,.1f} / {tonnes_per_commuter:.3f}) ÷ {car_commuters:,.0f} car commuters = {required_shift_pct:.1f}%",
            ],
            "constraints_used": {"city_commuters_k": commuters_k, "current_car_share_pct": car_share},
            "apply_parameters": {
                "city_commuters_k": commuters_k,
                "current_car_share_pct": car_share,
                "shift_to_transit_pct": min(50, max(0, round(required_shift_pct))),
                "avg_roundtrip_km": km,
                "working_days_per_year": days,
            },
        }

    # Product pricing numerical bisection solver for target profit over `months`
    sim = simulation_engine.get_simulation("product-pricing")
    months = max(6, min(36, int(horizon_value)))
    base = sim.get_defaults()
    base["months"] = months
    for k in ("baseline_units_monthly", "unit_variable_cost", "monthly_fixed_cost", "price_elasticity"):
        if k in c:
            base[k] = c[k]
    best_price = None
    best_profit = -1e18
    for test_p in np.linspace(150, 2000, 371):
        test_params = dict(base, unit_price=float(test_p))
        prof = float(sim.calculate(sim.validate_inputs(test_params))["primary_metric"])
        if prof > best_profit:
            best_profit = prof
            best_price = float(test_p)
        if best_price is not None and prof >= target_value:
            break
    hit_price = round(best_price, 0) if best_price else 500.0
    achievable = best_profit >= target_value
    return {
        "simulation_id": sim_id,
        "target_label": f"Target operating profit ({months} mo)",
        "target_value": round(target_value, 2),
        "target_unit": "₹",
        "horizon_label": "Forecast horizon",
        "horizon_value": months,
        "horizon_unit": "months",
        "controllable_variable": {"key": "unit_price", "label": "Estimated price needed", "unit": "₹/unit"},
        "required_value": hit_price,
        "achievable": achievable,
        "status_note": (
            f"Target profit reached around ₹{hit_price:,.0f}/unit under elasticity ε = {base['price_elasticity']}."
            if achievable
            else f"Maximum modeled profit is ₹{best_profit:,.0f} (at ₹{hit_price:,.0f}/unit); target is not achievable without lowering costs or raising demand."
        ),
        "method": "Numerical grid search over ₹150–₹2,000 demand curve",
        "formula_steps": [
            f"Evaluated Profit(P) = (P − {base['unit_variable_cost']}) · Q₀(P/500)^ε − {base['monthly_fixed_cost']} across 371 price points",
            f"Closest optimal price: ₹{hit_price:,.0f}/unit → ₹{best_profit:,.0f} profit",
        ],
        "constraints_used": base,
        "apply_parameters": dict(base, unit_price=hit_price),
    }


# ---------------------------------------------------------------------------
# 3. Uncertainty Explorer (Vectorized NumPy Monte Carlo Simulation)
# ---------------------------------------------------------------------------

DISTRIBUTIONS_INFO = {
    "uniform": "Every value between Min and Max is equally likely. Best when you only know hard bounds.",
    "normal": "Values cluster symmetrically around the midpoint (mean = (Min+Max)/2, σ = (Max−Min)/6, clipped to bounds).",
    "triangular": "Values peak at the Mode (default midpoint) and taper linearly to Min and Max. Ideal for expert estimates.",
}


def run_monte_carlo(
    sim_id: str,
    base_parameters: dict[str, Any],
    variable_key: str | None = None,
    min_value: float | None = None,
    max_value: float | None = None,
    distribution: str = "triangular",
    iterations: int = 2000,
    seed: int = 42,
) -> dict[str, Any]:
    """Run vectorized Monte Carlo simulation with explicit distribution assumptions."""
    sim = simulation_engine.get_simulation(sim_id)
    params = sim.validate_inputs(base_parameters)
    dist = distribution.lower()
    if dist not in DISTRIBUTIONS_INFO:
        raise ValueError("Distribution must be 'uniform', 'normal', or 'triangular'.")
    n = max(500, min(10000, int(iterations)))

    # Pick default uncertain parameter if omitted
    num_params = [p for p in sim.get_parameters() if p.type == "number"]
    pdef = next((p for p in num_params if p.key == variable_key), num_params[0])
    cur = float(params[pdef.key])

    lo = float(min_value) if min_value is not None else max(float(pdef.min), round(cur * 0.75, 2))
    hi = float(max_value) if max_value is not None else min(float(pdef.max), round(cur * 1.25, 2))
    if lo >= hi:
        raise ValueError("Minimum value must be strictly less than maximum value.")
    lo = max(float(pdef.min), lo)
    hi = min(float(pdef.max), hi)
    mode = max(lo, min(hi, cur))

    rng = np.random.default_rng(seed)
    if dist == "uniform":
        samples = rng.uniform(lo, hi, size=n)
    elif dist == "normal":
        mu = (lo + hi) / 2.0
        sigma = (hi - lo) / 6.0
        samples = np.clip(rng.normal(mu, sigma, size=n), lo, hi)
    else:
        samples = rng.triangular(lo, mode, hi, size=n)

    # Fast vectorized outcome evaluation per simulation model
    if sim_id == "daily-savings":
        d_arr = samples if pdef.key == "daily_saving" else np.full(n, params["daily_saving"])
        y_arr = np.round(samples) if pdef.key == "years" else np.full(n, params["years"])
        r_arr = (samples / 100.0) if pdef.key == "annual_rate" else np.full(n, params["annual_rate"] / 100.0)
        freq = {"daily": 365.0, "monthly": 12.0, "annually": 1.0}[params["compounding"]]
        per_dep = (d_arr * 365.0) / freq
        per_r = r_arr / freq
        outcomes = np.where(
            per_r == 0,
            d_arr * 365.0 * y_arr,
            per_dep * (np.power(1.0 + per_r, freq * y_arr) - 1.0) / np.where(per_r == 0, 1.0, per_r),
        )
    elif sim_id == "monthly-investment":
        m_arr = samples if pdef.key == "monthly_amount" else np.full(n, params["monthly_amount"])
        y_arr = np.round(samples) if pdef.key == "years" else np.full(n, params["years"])
        r_arr = (samples / 100.0) if pdef.key == "expected_annual_return" else np.full(n, params["expected_annual_return"] / 100.0)
        mr = r_arr / 12.0
        mo = y_arr * 12.0
        outcomes = np.where(
            mr == 0,
            m_arr * mo,
            m_arr * ((np.power(1.0 + mr, mo) - 1.0) / np.where(mr == 0, 1.0, mr)) * (1.0 + mr),
        )
    elif sim_id == "study-time":
        dm = samples if pdef.key == "daily_minutes" else np.full(n, params["daily_minutes"])
        dw = np.round(samples) if pdef.key == "days_per_week" else np.full(n, params["days_per_week"])
        wk = np.round(samples) if pdef.key == "duration_weeks" else np.full(n, params["duration_weeks"])
        ef = (samples / 100.0) if pdef.key == "focus_efficiency" else np.full(n, params["focus_efficiency"] / 100.0)
        outcomes = (dm / 60.0) * dw * wk * ef
    elif sim_id == "plastic-reduction":
        b = samples if pdef.key == "bottles_per_week" else np.full(n, params["bottles_per_week"])
        g = samples if pdef.key == "bags_per_week" else np.full(n, params["bags_per_week"])
        pk = samples if pdef.key == "packaging_items_per_week" else np.full(n, params["packaging_items_per_week"])
        rd = (samples / 100.0) if pdef.key == "reduction_pct" else np.full(n, params["reduction_pct"] / 100.0)
        hh = np.round(samples) if pdef.key == "household_count" else np.full(n, params["household_count"])
        yr = np.round(samples) if pdef.key == "years" else np.full(n, params["years"])
        outcomes = (b * 0.025 + g * 0.006 + pk * 0.015) * 52.0 * yr * hh * rd
    elif sim_id == "public-transport":
        ck = samples if pdef.key == "city_commuters_k" else np.full(n, params["city_commuters_k"])
        cs = (samples / 100.0) if pdef.key == "current_car_share_pct" else np.full(n, params["current_car_share_pct"] / 100.0)
        sh = (samples / 100.0) if pdef.key == "shift_to_transit_pct" else np.full(n, params["shift_to_transit_pct"] / 100.0)
        km = samples if pdef.key == "avg_roundtrip_km" else np.full(n, params["avg_roundtrip_km"])
        dy = np.round(samples) if pdef.key == "working_days_per_year" else np.full(n, params["working_days_per_year"])
        outcomes = (ck * 1000.0 * cs * sh * km * dy * (0.17 - 0.055)) / 1000.0
    else:  # product-pricing
        pr = samples if pdef.key == "unit_price" else np.full(n, params["unit_price"])
        q0 = samples if pdef.key == "baseline_units_monthly" else np.full(n, params["baseline_units_monthly"])
        vc = samples if pdef.key == "unit_variable_cost" else np.full(n, params["unit_variable_cost"])
        fc = samples if pdef.key == "monthly_fixed_cost" else np.full(n, params["monthly_fixed_cost"])
        el = samples if pdef.key == "price_elasticity" else np.full(n, params["price_elasticity"])
        mo = np.round(samples) if pdef.key == "months" else np.full(n, params["months"])
        qty = q0 * np.power(pr / 500.0, el)
        outcomes = ((pr - vc) * qty - fc) * mo

    pcts = np.percentile(outcomes, [0, 10, 25, 50, 75, 90, 100])
    counts, edges = np.histogram(outcomes, bins=20)
    cumulative = np.cumsum(counts) / n * 100.0

    histogram = [
        {
            "bin_start": round(float(edges[i]), 2),
            "bin_end": round(float(edges[i + 1]), 2),
            "midpoint": round(float((edges[i] + edges[i + 1]) / 2.0), 2),
            "count": int(counts[i]),
            "probability_pct": round(float(counts[i]) / n * 100.0, 2),
            "cumulative_pct": round(float(cumulative[i]), 1),
        }
        for i in range(len(counts))
    ]

    return {
        "simulation_id": sim.id,
        "simulation_title": sim.title,
        "primary_metric_label": sim.primary_metric_label,
        "primary_metric_unit": sim.primary_metric_unit,
        "classification": "Statistical simulation",
        "variable": {
            "key": pdef.key,
            "label": pdef.label,
            "unit": pdef.unit,
            "min_value": round(lo, 2),
            "max_value": round(hi, 2),
            "mode_value": round(mode, 2),
        },
        "distribution": dist,
        "distribution_explanation": DISTRIBUTIONS_INFO[dist],
        "iterations": n,
        "seed": seed,
        "statistics": {
            "min": round(float(pcts[0]), 2),
            "p10": round(float(pcts[1]), 2),
            "p25": round(float(pcts[2]), 2),
            "median": round(float(pcts[3]), 2),
            "mean": round(float(np.mean(outcomes)), 2),
            "p75": round(float(pcts[4]), 2),
            "p90": round(float(pcts[5]), 2),
            "max": round(float(pcts[6]), 2),
            "std_dev": round(float(np.std(outcomes)), 2),
        },
        "histogram": histogram,
        "available_variables": [
            {"key": p.key, "label": p.label, "unit": p.unit, "min": p.min, "max": p.max, "default": params[p.key]}
            for p in num_params
        ],
    }
