"""Mathematical unit & invariant tests for all simulation models and Monte Carlo."""

import pytest
from app.services.advanced_engine import compute_alternate_timelines, run_monte_carlo
from app.services.comparison_engine import compare_scenarios
from app.services.cache import build_cache_key
from app.services.simulation_engine import simulation_engine
from app.schemas import ComparisonScenarioInput, ScenarioCompareRequest


def test_daily_savings_zero_interest_exact():
    res = simulation_engine.run(
        "daily-savings",
        {"daily_saving": 100, "years": 10, "annual_rate": 0, "compounding": "monthly"},
    )
    assert res["primary_metric"]["value"] == 365000.0
    assert res["summary"]["estimated_interest"] == 0.0


def test_daily_savings_compound_monthly_formula():
    m = (100 * 365) / 12
    i = 0.065 / 12
    expected = round(m * ((1 + i) ** 120 - 1) / i, 2)
    res = simulation_engine.run(
        "daily-savings",
        {"daily_saving": 100, "years": 10, "annual_rate": 6.5, "compounding": "monthly"},
    )
    assert abs(res["primary_metric"]["value"] - expected) < 0.05


def test_study_time_exact():
    res = simulation_engine.run(
        "study-time",
        {"daily_minutes": 60, "days_per_week": 6, "duration_weeks": 52, "focus_efficiency": 80, "prior_hours": 0},
    )
    assert res["primary_metric"]["value"] == 249.6


def test_plastic_reduction_scales_linearly_with_households():
    one = simulation_engine.run("plastic-reduction", {"household_count": 1, "reduction_pct": 50, "years": 5})
    ten = simulation_engine.run("plastic-reduction", {"household_count": 10, "reduction_pct": 50, "years": 5})
    assert abs(ten["primary_metric"]["value"] - one["primary_metric"]["value"] * 10) < 0.1


def test_invalid_negative_and_out_of_bounds_rejected():
    with pytest.raises(ValueError):
        simulation_engine.run("daily-savings", {"daily_saving": -50})
    with pytest.raises(ValueError):
        simulation_engine.run("daily-savings", {"daily_saving": 99999})
    with pytest.raises(ValueError):
        simulation_engine.run("daily-savings", {"compounding": "hourly"})


def test_alternate_timelines_ordering():
    tl = compute_alternate_timelines(
        "daily-savings",
        {"daily_saving": 100, "years": 10, "annual_rate": 6.5, "compounding": "monthly"},
    )
    opt, cons, pess = [b["primary_metric"] for b in tl["branches"]]
    assert opt > cons > pess
    assert [cp["label"] for cp in tl["checkpoints"]] == ["1 month", "6 months", "1 year", "5 years"]


def test_monte_carlo_reproducibility_and_percentile_invariants():
    a = run_monte_carlo(
        "daily-savings",
        {"daily_saving": 100, "years": 10, "annual_rate": 6.5, "compounding": "monthly"},
        variable_key="annual_rate",
        min_value=3.0,
        max_value=10.0,
        distribution="triangular",
        iterations=3000,
        seed=123,
    )
    b = run_monte_carlo(
        "daily-savings",
        {"daily_saving": 100, "years": 10, "annual_rate": 6.5, "compounding": "monthly"},
        variable_key="annual_rate",
        min_value=3.0,
        max_value=10.0,
        distribution="triangular",
        iterations=3000,
        seed=123,
    )
    assert a["statistics"] == b["statistics"]
    st = a["statistics"]
    assert st["min"] <= st["p10"] <= st["median"] <= st["p90"] <= st["max"]


def test_five_scenario_comparison():
    req = ScenarioCompareRequest(
        simulation_id="daily-savings",
        scenarios=[
            ComparisonScenarioInput(label=f"S{i}", parameters={"daily_saving": 50 * i, "years": 5, "annual_rate": 6, "compounding": "monthly"})
            for i in range(1, 6)
        ],
    )
    res = compare_scenarios(req)
    assert len(res["scenarios"]) == 5
    vals = [s["primary_metric"] for s in res["scenarios"]]
    assert vals == sorted(vals)


def test_cache_key_determinism_and_version_sensitivity():
    k1 = build_cache_key("daily-savings", "1.2.0", "1.2.0", {"a": 1, "b": 2})
    k2 = build_cache_key("daily-savings", "1.2.0", "1.2.0", {"b": 2, "a": 1})
    k3 = build_cache_key("daily-savings", "1.3.0", "1.2.0", {"a": 1, "b": 2})
    assert k1 == k2
    assert k1 != k3
