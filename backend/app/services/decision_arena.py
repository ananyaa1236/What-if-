"""Decision Arena Engine — Interactive Fixed-Budget Allocation Simulator.

Example scenario:
  "You have ₹10,00,000 (₹10 lakh) to improve a small town.
   How would you distribute the budget?"

Uses transparent concave diminishing-returns utility curves so over-investing in
one sector yields smaller marginal gains while neglecting others triggers visible trade-offs.
"""

import math
from typing import Any

TOTAL_BUDGET_INR = 1_000_000  # ₹10 lakh fixed cap

SECTORS = [
    {
        "key": "public_transport",
        "label": "Public Transportation",
        "description": "Bus shelters, feeder routes, and commuter pass subsidies.",
        "color": "#635BFF",
        "weight": 0.20,
        "k": 3.4,
        "metric_name": "Commuter mobility index",
        "unit_gain_label": "daily riders assisted",
        "unit_factor": 0.0012,  # illustrative riders per rupee/yr amortized
    },
    {
        "key": "water_supply",
        "label": "Water Supply",
        "description": "Leak repairs, filtration units, and equitable ward coverage.",
        "color": "#0EA5E9",
        "weight": 0.24,
        "k": 3.8,
        "metric_name": "Clean water reliability",
        "unit_gain_label": "households upgraded",
        "unit_factor": 0.00045,
    },
    {
        "key": "education",
        "label": "Education",
        "description": "School labs, library resources, and digital learning kits.",
        "color": "#16A34A",
        "weight": 0.22,
        "k": 3.1,
        "metric_name": "Learning resource score",
        "unit_gain_label": "students reached",
        "unit_factor": 0.0015,
    },
    {
        "key": "waste_management",
        "label": "Waste Management",
        "description": "Source segregation bins, composting pits, and collection cycles.",
        "color": "#F59E0B",
        "weight": 0.16,
        "k": 3.5,
        "metric_name": "Sanitation & recycling score",
        "unit_gain_label": "tonnes diverted/yr",
        "unit_factor": 0.00028,
    },
    {
        "key": "infrastructure",
        "label": "Public Infrastructure",
        "description": "Streetlights, storm drains, footpaths, and public parks.",
        "color": "#8B5CF6",
        "weight": 0.18,
        "k": 2.9,
        "metric_name": "Street safety & upkeep score",
        "unit_gain_label": "street blocks improved",
        "unit_factor": 0.00008,
    },
]

STRATEGY_PRESETS = {
    "balanced": {
        "label": "Balanced Civic Plan",
        "description": "Steady allocation across all five public priorities.",
        "allocations": {
            "public_transport": 200000,
            "water_supply": 250000,
            "education": 200000,
            "waste_management": 150000,
            "infrastructure": 200000,
        },
    },
    "green_mobility": {
        "label": "Green Mobility & Sanitation",
        "description": "Concentrates funding in public transit and waste reduction.",
        "allocations": {
            "public_transport": 400000,
            "water_supply": 150000,
            "education": 100000,
            "waste_management": 300000,
            "infrastructure": 50000,
        },
    },
    "human_capital": {
        "label": "Water & Education First",
        "description": "Prioritizes essential clean water and long-term learning outcomes.",
        "allocations": {
            "public_transport": 75000,
            "water_supply": 400000,
            "education": 375000,
            "waste_management": 75000,
            "infrastructure": 75000,
        },
    },
}


def _evaluate_allocation(allocations: dict[str, float]) -> dict[str, Any]:
    total_allocated = 0.0
    sector_results = []
    weighted_sum = 0.0
    improved = []
    neglected = []

    for s in SECTORS:
        amount = float(allocations.get(s["key"], 0.0))
        if amount < 0:
            raise ValueError(f"Allocation for '{s['label']}' cannot be negative.")
        total_allocated += amount

    if total_allocated > TOTAL_BUDGET_INR + 0.01:
        raise ValueError(
            f"Total allocation (₹{total_allocated:,.0f}) exceeds the fixed ₹{TOTAL_BUDGET_INR:,.0f} budget."
        )

    for s in SECTORS:
        amount = float(allocations.get(s["key"], 0.0))
        share = amount / TOTAL_BUDGET_INR
        # Diminishing returns concave score: 0..100 normalized so ~100% of share achieves near ceiling
        raw_score = 100.0 * (1.0 - math.exp(-s["k"] * share * 2.2))
        score = round(min(100.0, raw_score), 1)
        weighted_sum += score * s["weight"]
        est_units = round(amount * s["unit_factor"], 1)

        if score >= 65:
            status = "Strong improvement"
            improved.append(s["label"])
        elif share < 0.10:
            status = "Underfunded risk"
            neglected.append(s["label"])
        else:
            status = "Moderate progress"

        sector_results.append(
            {
                "key": s["key"],
                "label": s["label"],
                "description": s["description"],
                "color": s["color"],
                "amount": round(amount, 0),
                "share_pct": round(share * 100, 1),
                "score": score,
                "weight": s["weight"],
                "metric_name": s["metric_name"],
                "est_units": est_units,
                "unit_gain_label": s["unit_gain_label"],
                "status": status,
                "formula": f"Score = 100 × (1 − e^(−{s['k']} × {share:.2f} × 2.2))",
            }
        )

    unallocated = max(0.0, round(TOTAL_BUDGET_INR - total_allocated, 0))
    return {
        "total_budget": TOTAL_BUDGET_INR,
        "total_allocated": round(total_allocated, 0),
        "unallocated": unallocated,
        "overall_score": round(weighted_sum, 1),
        "sectors": sector_results,
        "improved_goals": improved,
        "neglected_goals": neglected,
        "tradeoff_note": (
            f"Neglected priority warning: {', '.join(neglected)} received under 10% of the budget."
            if neglected
            else "All five civic domains receive at least 10% funding, balancing trade-offs evenly."
        ),
        "classification": "Illustrative scenario",
        "disclaimer": (
            "Scores use concave diminishing-returns utility curves for educational trade-off exploration, "
            "not real municipal engineering cost estimates."
        ),
    }


def get_arena_config() -> dict[str, Any]:
    return {
        "title": "Small-Town Civic Budget Arena",
        "prompt": "You have ₹10,00,000 (₹10 lakh) to improve a small town. How would you distribute the budget?",
        "total_budget": TOTAL_BUDGET_INR,
        "sectors": SECTORS,
        "presets": [
            {"id": k, "label": v["label"], "description": v["description"], "allocations": v["allocations"]}
            for k, v in STRATEGY_PRESETS.items()
        ],
    }


def run_decision_arena(allocations: dict[str, float]) -> dict[str, Any]:
    user_result = _evaluate_allocation(allocations)
    benchmarks = []
    for preset_id, preset in STRATEGY_PRESETS.items():
        ev = _evaluate_allocation(preset["allocations"])
        benchmarks.append(
            {
                "id": preset_id,
                "label": preset["label"],
                "overall_score": ev["overall_score"],
                "neglected_count": len(ev["neglected_goals"]),
                "improved_count": len(ev["improved_goals"]),
                "allocations": preset["allocations"],
            }
        )
    user_result["benchmarks"] = benchmarks
    return user_result
