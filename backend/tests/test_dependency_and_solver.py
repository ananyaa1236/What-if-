"""NetworkX dependency engine and SciPy reverse solver tests."""

import pytest
from app.services.dependency_engine import analyze_graph_topology, propagate_shock
from app.services.reverse_solver import solve_required_rate_brentq, solve_reverse
from app.services.simulation_engine import simulation_engine


def test_networkx_detects_cycle():
    with pytest.raises(ValueError, match="Circular dependency"):
        analyze_graph_topology(
            [{"id": "a"}, {"id": "b"}, {"id": "c"}],
            [
                {"id": "1", "source": "a", "target": "b"},
                {"id": "2", "source": "b", "target": "c"},
                {"id": "3", "source": "c", "target": "a"},
            ],
        )


def test_networkx_detects_missing_node():
    with pytest.raises(ValueError, match="Missing"):
        analyze_graph_topology(
            [{"id": "a"}],
            [{"id": "1", "source": "a", "target": "ghost"}],
        )


def test_petrol_ripple_propagation_topology():
    res = propagate_shock("petrol-price-ripple", {"petrol_change_pct": 15})
    assert res["topology"]["is_dag"] is True
    assert res["topology"]["topological_order"][0] == "petrol_price"
    assert "household_expense" in res["topology"]["lineage"]["petrol_price"]["downstream"]


def test_scipy_brentq_reverse_rate_solver():
    # Known forward value: ₹100/day, 10 yrs, 6.5% monthly -> ₹512,226.26
    fwd = simulation_engine.run(
        "daily-savings",
        {"daily_saving": 100, "years": 10, "annual_rate": 6.5, "compounding": "monthly"},
    )
    target = fwd["primary_metric"]["value"]
    solved = solve_required_rate_brentq(daily_saving=100, years=10, target_fv=target, compounding="monthly")
    assert solved["achievable"] is True
    assert abs(solved["required_rate_pct"] - 6.5) < 0.05


def test_reverse_daily_savings_round_trip():
    rev = solve_reverse("daily-savings", target_value=100000, horizon_value=2, constraints={"annual_rate": 6.5, "compounding": "monthly"})
    fwd = simulation_engine.run(
        "daily-savings",
        {"daily_saving": rev["required_value"], "years": 2, "annual_rate": 6.5, "compounding": "monthly"},
    )
    assert abs(fwd["primary_metric"]["value"] - 100000.0) < 25.0
