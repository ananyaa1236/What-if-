"""Butterfly Effect Engine & Domino Effect Map (DAG-validated dependency graphs).

Every causal link is defined by an explicit mathematical rule and tagged with its
evidence type ('Mathematical identity', 'Empirical midpoint', or 'Illustrative assumption').
Circular dependencies are strictly rejected via topological sort.
"""

from collections import deque
from typing import Any


def validate_acyclic_dag(nodes: list[dict[str, Any]], edges: list[dict[str, Any]]) -> list[str]:
    """Return topological node order, raising ValueError if a cycle exists."""
    node_ids = [n["id"] for n in nodes]
    indegree = {nid: 0 for nid in node_ids}
    adj: dict[str, list[str]] = {nid: [] for nid in node_ids}

    for edge in edges:
        src, tgt = edge["source"], edge["target"]
        if src not in adj or tgt not in adj:
            raise ValueError(f"Edge references unknown node: {src} -> {tgt}")
        adj[src].append(tgt)
        indegree[tgt] += 1

    queue = deque([nid for nid, deg in indegree.items() if deg == 0])
    order: list[str] = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in adj[u]:
            indegree[v] -= 1
            if indegree[v] == 0:
                queue.append(v)

    if len(order) != len(node_ids):
        raise ValueError("Circular dependency detected in Butterfly Effect graph.")
    return order


def _petrol_chain_eval(inputs: dict[str, float]) -> dict[str, Any]:
    petrol_pct = float(inputs.get("petrol_change_pct", 15.0))
    fuel_share_transport = float(inputs.get("fuel_share_transport_pct", 35.0)) / 100.0
    transport_share_delivery = float(inputs.get("transport_share_delivery_pct", 45.0)) / 100.0
    delivery_share_retail = float(inputs.get("delivery_share_retail_pct", 12.0)) / 100.0
    monthly_goods_spend = float(inputs.get("monthly_household_goods_inr", 18000.0))
    monthly_commute_fuel = float(inputs.get("monthly_commute_fuel_inr", 3500.0))

    transport_pct = petrol_pct * fuel_share_transport
    delivery_pct = transport_pct * transport_share_delivery
    retail_pct = delivery_pct * delivery_share_retail
    direct_fuel_inr = monthly_commute_fuel * (petrol_pct / 100.0)
    indirect_goods_inr = monthly_goods_spend * (retail_pct / 100.0)
    total_household_delta = direct_fuel_inr + indirect_goods_inr
    new_monthly_total = monthly_commute_fuel + monthly_goods_spend + total_household_delta
    household_pct = (total_household_delta / (monthly_commute_fuel + monthly_goods_spend)) * 100.0

    # Secondary agricultural / food cold-chain branch
    food_pct = delivery_pct * 0.22
    food_inr = (monthly_goods_spend * 0.35) * (food_pct / 100.0)

    nodes = [
        {
            "id": "petrol_price",
            "label": "Petrol Price",
            "level": 0,
            "role": "root",
            "value": round(petrol_pct, 2),
            "display_value": f"{petrol_pct:+.1f}%",
            "unit": "% change",
            "description": "Primary shock variable: change in retail pump fuel price.",
            "formula": "User input (root shock)",
            "evidence": "Input variable",
            "editable_key": "petrol_change_pct",
            "min": -30,
            "max": 50,
            "step": 1,
        },
        {
            "id": "commuter_fuel",
            "label": "Commuter Fuel Cost",
            "level": 1,
            "role": "direct",
            "value": round(direct_fuel_inr, 0),
            "display_value": f"{direct_fuel_inr:+,.0f} ₹/mo",
            "unit": "₹/month",
            "description": "Direct impact on households paying for personal vehicle fuel.",
            "formula": f"₹{monthly_commute_fuel:,.0f} × ({petrol_pct:+.1f}% / 100)",
            "evidence": "Mathematical identity",
            "editable_key": "monthly_commute_fuel_inr",
            "min": 500,
            "max": 15000,
            "step": 250,
        },
        {
            "id": "transport_cost",
            "label": "Transportation Costs",
            "level": 1,
            "role": "direct",
            "value": round(transport_pct, 2),
            "display_value": f"{transport_pct:+.2f}%",
            "unit": "% change",
            "description": "Commercial freight and fleet operating costs scale with fuel share of total cost.",
            "formula": f"Petrol % × {fuel_share_transport*100:.0f}% fuel cost share",
            "evidence": "Illustrative assumption",
            "editable_key": "fuel_share_transport_pct",
            "min": 15,
            "max": 60,
            "step": 5,
        },
        {
            "id": "delivery_cost",
            "label": "Delivery & Logistics",
            "level": 2,
            "role": "indirect",
            "value": round(delivery_pct, 2),
            "display_value": f"{delivery_pct:+.2f}%",
            "unit": "% change",
            "description": "Warehouse-to-store and last-mile shipping charges pass through part of transport costs.",
            "formula": f"Transport % × {transport_share_delivery*100:.0f}% transport share",
            "evidence": "Illustrative assumption",
            "editable_key": "transport_share_delivery_pct",
            "min": 20,
            "max": 80,
            "step": 5,
        },
        {
            "id": "product_price",
            "label": "Retail Product Prices",
            "level": 3,
            "role": "indirect",
            "value": round(retail_pct, 2),
            "display_value": f"{retail_pct:+.2f}%",
            "unit": "% change",
            "description": "Pass-through onto packaged goods assuming full cost pass-through and constant margins.",
            "formula": f"Delivery % × {delivery_share_retail*100:.0f}% logistics share",
            "evidence": "Illustrative assumption",
            "editable_key": "delivery_share_retail_pct",
            "min": 4,
            "max": 30,
            "step": 2,
        },
        {
            "id": "food_prices",
            "label": "Fresh Food Logistics",
            "level": 3,
            "role": "indirect",
            "value": round(food_pct, 2),
            "display_value": f"{food_pct:+.2f}%",
            "unit": "% change",
            "description": "Perishable produce carries a higher illustrative logistics sensitivity (22% pass-through).",
            "formula": "Delivery % × 22% perishable logistics share",
            "evidence": "Illustrative assumption",
        },
        {
            "id": "household_expense",
            "label": "Household Expenses",
            "level": 4,
            "role": "outcome",
            "value": round(total_household_delta, 0),
            "display_value": f"{total_household_delta:+,.0f} ₹/mo",
            "unit": "₹/month",
            "description": f"Combined monthly budget impact ({household_pct:+.2f}% on ₹{monthly_commute_fuel+monthly_goods_spend:,.0f} baseline basket).",
            "formula": "Direct Fuel Δ + Indirect Goods Δ",
            "evidence": "Mathematical identity",
            "sub_metric": f"New est. basket: ₹{new_monthly_total:,.0f}/mo (excl. food extra ₹{food_inr:+,.0f})",
        },
    ]

    edges = [
        {"id": "e1", "source": "petrol_price", "target": "commuter_fuel", "label": "Direct × 100%", "weight": 1.0, "kind": "direct"},
        {"id": "e2", "source": "petrol_price", "target": "transport_cost", "label": f"× {fuel_share_transport*100:.0f}%", "weight": fuel_share_transport, "kind": "direct"},
        {"id": "e3", "source": "transport_cost", "target": "delivery_cost", "label": f"× {transport_share_delivery*100:.0f}%", "weight": transport_share_delivery, "kind": "indirect"},
        {"id": "e4", "source": "delivery_cost", "target": "product_price", "label": f"× {delivery_share_retail*100:.0f}%", "weight": delivery_share_retail, "kind": "indirect"},
        {"id": "e5", "source": "delivery_cost", "target": "food_prices", "label": "× 22%", "weight": 0.22, "kind": "indirect"},
        {"id": "e6", "source": "commuter_fuel", "target": "household_expense", "label": "Direct ₹", "weight": 1.0, "kind": "direct"},
        {"id": "e7", "source": "product_price", "target": "household_expense", "label": "Basket ₹", "weight": 1.0, "kind": "indirect"},
        {"id": "e8", "source": "food_prices", "target": "household_expense", "label": "Produce signal", "weight": 0.35, "kind": "indirect"},
    ]

    validate_acyclic_dag(nodes, edges)
    return {
        "id": "petrol-price-ripple",
        "title": "Petrol Price Ripple Effect",
        "question": "What if petrol prices increased by 15%?",
        "domain": "Money & Lifestyle",
        "summary": (
            f"A {petrol_pct:+.1f}% petrol change lifts household fuel costs by ₹{direct_fuel_inr:+,.0f}/mo directly "
            f"and adds ₹{indirect_goods_inr:+,.0f}/mo indirectly via logistics — a combined ₹{total_household_delta:+,.0f}/mo shift ({household_pct:+.2f}%)."
        ),
        "inputs": {
            "petrol_change_pct": petrol_pct,
            "fuel_share_transport_pct": round(fuel_share_transport * 100, 1),
            "transport_share_delivery_pct": round(transport_share_delivery * 100, 1),
            "delivery_share_retail_pct": round(delivery_share_retail * 100, 1),
            "monthly_household_goods_inr": monthly_goods_spend,
            "monthly_commute_fuel_inr": monthly_commute_fuel,
        },
        "nodes": nodes,
        "edges": edges,
        "assumptions": [
            "Cost pass-through percentages are linear illustrative assumptions, not econometric elasticities.",
            "Ignores diesel vs petrol mix, EV adoption, subsidies, and wage/demand substitution.",
            "Cycle-free DAG: omits second-round wage-price inflation spirals.",
        ],
    }


def _study_chain_eval(inputs: dict[str, float]) -> dict[str, Any]:
    extra_min = float(inputs.get("extra_daily_min", 60.0))
    days_wk = float(inputs.get("days_per_week", 6.0))
    eff_pct = float(inputs.get("focus_efficiency_pct", 80.0))

    raw_annual_hrs = (extra_min / 60.0) * days_wk * 52.0
    focused_hrs = raw_annual_hrs * (eff_pct / 100.0)
    courses_completed = focused_hrs / 40.0
    practice_projects = focused_hrs / 30.0
    fluency_index = min(100.0, (focused_hrs / 400.0) * 100.0)

    nodes = [
        {
            "id": "daily_habit",
            "label": "Extra Daily Study",
            "level": 0,
            "role": "root",
            "value": round(extra_min, 0),
            "display_value": f"+{extra_min:.0f} min/day",
            "unit": "min/day",
            "description": "Additional daily study or deliberate practice block.",
            "formula": "User input (root habit change)",
            "evidence": "Input variable",
            "editable_key": "extra_daily_min",
            "min": 15,
            "max": 180,
            "step": 15,
        },
        {
            "id": "annual_raw",
            "label": "Scheduled Annual Time",
            "level": 1,
            "role": "direct",
            "value": round(raw_annual_hrs, 1),
            "display_value": f"{raw_annual_hrs:.0f} hrs/yr",
            "unit": "hrs/yr",
            "description": "Total calendar hours allocated across 52 weeks.",
            "formula": f"({extra_min:.0f}/60) × {days_wk:.0f} days × 52 wks",
            "evidence": "Mathematical identity",
            "editable_key": "days_per_week",
            "min": 1,
            "max": 7,
            "step": 1,
        },
        {
            "id": "focused_hours",
            "label": "Deep Focused Hours",
            "level": 2,
            "role": "direct",
            "value": round(focused_hrs, 1),
            "display_value": f"{focused_hrs:.1f} hrs/yr",
            "unit": "hrs/yr",
            "description": "Net distraction-free hours after accounting for breaks and context switches.",
            "formula": f"Raw Hrs × {eff_pct:.0f}% efficiency",
            "evidence": "Illustrative assumption",
            "editable_key": "focus_efficiency_pct",
            "min": 40,
            "max": 100,
            "step": 5,
        },
        {
            "id": "courses",
            "label": "Course Equivalents",
            "level": 3,
            "role": "indirect",
            "value": round(courses_completed, 1),
            "display_value": f"{courses_completed:.1f} courses",
            "unit": "40h courses",
            "description": "Benchmark courses completable assuming 40 focused hours per course.",
            "formula": "Focused Hrs ÷ 40 hrs/course",
            "evidence": "Illustrative assumption",
        },
        {
            "id": "projects",
            "label": "Applied Projects",
            "level": 3,
            "role": "indirect",
            "value": round(practice_projects, 1),
            "display_value": f"{practice_projects:.1f} projects",
            "unit": "30h projects",
            "description": "Hands-on builds or case studies assuming 30 focused hours each.",
            "formula": "Focused Hrs ÷ 30 hrs/project",
            "evidence": "Illustrative assumption",
        },
        {
            "id": "fluency_index",
            "label": "Practice Progress Index",
            "level": 4,
            "role": "outcome",
            "value": round(fluency_index, 1),
            "display_value": f"{fluency_index:.0f} / 100",
            "unit": "index",
            "description": "Illustrative progress index scaled against a 400-hour practical fluency benchmark (capped at 100).",
            "formula": "min(100, Focused Hrs ÷ 400 × 100)",
            "evidence": "Illustrative assumption",
        },
    ]

    edges = [
        {"id": "se1", "source": "daily_habit", "target": "annual_raw", "label": f"× {days_wk:.0f}d × 52w", "weight": 1.0, "kind": "direct"},
        {"id": "se2", "source": "annual_raw", "target": "focused_hours", "label": f"× {eff_pct:.0f}% focus", "weight": eff_pct / 100, "kind": "direct"},
        {"id": "se3", "source": "focused_hours", "target": "courses", "label": "÷ 40h", "weight": 0.5, "kind": "indirect"},
        {"id": "se4", "source": "focused_hours", "target": "projects", "label": "÷ 30h", "weight": 0.5, "kind": "indirect"},
        {"id": "se5", "source": "courses", "target": "fluency_index", "label": "Concept base", "weight": 0.5, "kind": "indirect"},
        {"id": "se6", "source": "projects", "target": "fluency_index", "label": "Applied skill", "weight": 0.5, "kind": "indirect"},
    ]

    validate_acyclic_dag(nodes, edges)
    return {
        "id": "study-habit-ripple",
        "title": "Study Habit Cascade",
        "question": "What if I studied 1 extra hour daily?",
        "domain": "Education & Productivity",
        "summary": (
            f"Adding {extra_min:.0f} min/day for {days_wk:.0f} days/wk generates {focused_hrs:.1f} focused hours/year "
            f"— roughly {courses_completed:.1f} benchmark courses or {practice_projects:.1f} applied projects."
        ),
        "inputs": {
            "extra_daily_min": extra_min,
            "days_per_week": days_wk,
            "focus_efficiency_pct": eff_pct,
        },
        "nodes": nodes,
        "edges": edges,
        "assumptions": [
            "Assumes consistent weekly cadence across all 52 weeks (no burnout or missed weeks).",
            "Time input benchmarks (40h/course, 30h/project) do not guarantee exam grades or job outcomes.",
        ],
    }


def _plastic_chain_eval(inputs: dict[str, float]) -> dict[str, Any]:
    reduction_pct = float(inputs.get("reduction_pct", 50.0))
    households = float(inputs.get("households", 100.0))

    # 0.514 kg/wk/hh * 52 = 26.728 kg/yr/hh baseline
    baseline_kg_yr = 26.728 * households
    avoided_kg_yr = baseline_kg_yr * (reduction_pct / 100.0)
    co2e_avoided_t = (avoided_kg_yr * 2.5) / 1000.0
    landfill_m3 = avoided_kg_yr / 45.0  # loose uncompacted single-use plastic ≈ 45 kg/m³
    truck_trips_saved = landfill_m3 / 12.0  # illustrative 12 m³ collection load

    nodes = [
        {
            "id": "plastic_cut",
            "label": "Plastic Reduction",
            "level": 0,
            "role": "root",
            "value": round(reduction_pct, 1),
            "display_value": f"−{reduction_pct:.0f}%",
            "unit": "% cut",
            "description": "Share of single-use bottles, bags, and packaging replaced with reusables.",
            "formula": "User input (root policy/habit)",
            "evidence": "Input variable",
            "editable_key": "reduction_pct",
            "min": 5,
            "max": 95,
            "step": 5,
        },
        {
            "id": "mass_avoided",
            "label": "Avoided Plastic Mass",
            "level": 1,
            "role": "direct",
            "value": round(avoided_kg_yr, 0),
            "display_value": f"{avoided_kg_yr:,.0f} kg/yr",
            "unit": "kg/yr",
            "description": f"Based on 26.73 kg/yr baseline per household across {int(households)} households.",
            "formula": f"{baseline_kg_yr:,.0f} kg × {reduction_pct:.0f}%",
            "evidence": "Mathematical identity",
            "editable_key": "households",
            "min": 10,
            "max": 1000,
            "step": 10,
        },
        {
            "id": "co2e_saved",
            "label": "Lifecycle CO₂e Avoided",
            "level": 2,
            "role": "indirect",
            "value": round(co2e_avoided_t, 2),
            "display_value": f"{co2e_avoided_t:.2f} t/yr",
            "unit": "t CO₂e/yr",
            "description": "Avoided virgin plastic manufacturing emissions at 2.5 kg CO₂e per kg.",
            "formula": "Avoided kg × 2.5 ÷ 1000",
            "evidence": "Empirical midpoint",
        },
        {
            "id": "landfill_volume",
            "label": "Landfill Volume Saved",
            "level": 2,
            "role": "indirect",
            "value": round(landfill_m3, 1),
            "display_value": f"{landfill_m3:.1f} m³/yr",
            "unit": "m³/yr",
            "description": "Loose single-use plastic volume assuming ~45 kg/m³ bulk density.",
            "formula": "Avoided kg ÷ 45 kg/m³",
            "evidence": "Illustrative assumption",
        },
        {
            "id": "collection_trips",
            "label": "Collection Loads Saved",
            "level": 3,
            "role": "outcome",
            "value": round(truck_trips_saved, 1),
            "display_value": f"{truck_trips_saved:.1f} loads/yr",
            "unit": "loads/yr",
            "description": "Equivalent 12 m³ municipal waste truck loads avoided annually.",
            "formula": "Landfill m³ ÷ 12 m³/load",
            "evidence": "Illustrative assumption",
        },
    ]

    edges = [
        {"id": "pe1", "source": "plastic_cut", "target": "mass_avoided", "label": f"× {reduction_pct:.0f}%", "weight": 1.0, "kind": "direct"},
        {"id": "pe2", "source": "mass_avoided", "target": "co2e_saved", "label": "2.5 kg CO₂e/kg", "weight": 1.0, "kind": "indirect"},
        {"id": "pe3", "source": "mass_avoided", "target": "landfill_volume", "label": "÷ 45 kg/m³", "weight": 1.0, "kind": "indirect"},
        {"id": "pe4", "source": "landfill_volume", "target": "collection_trips", "label": "÷ 12 m³", "weight": 1.0, "kind": "indirect"},
    ]

    validate_acyclic_dag(nodes, edges)
    return {
        "id": "plastic-policy-ripple",
        "title": "Community Plastic Reduction Map",
        "question": "What if a community cut single-use plastic by 50%?",
        "domain": "Environment",
        "summary": (
            f"A {reduction_pct:.0f}% reduction across {int(households)} households avoids {avoided_kg_yr:,.0f} kg of plastic/yr, "
            f"saving ~{co2e_avoided_t:.2f} tonnes CO₂e and {landfill_m3:.1f} m³ of landfill volume annually."
        ),
        "inputs": {
            "reduction_pct": reduction_pct,
            "households": households,
        },
        "nodes": nodes,
        "edges": edges,
        "assumptions": [
            "Excludes upfront manufacturing footprint of reusable substitutes (steel bottles, cloth bags).",
            "Bulk density and truck-load equivalents are illustrative midpoints.",
        ],
    }


CHAINS = {
    "petrol-price-ripple": _petrol_chain_eval,
    "study-habit-ripple": _study_chain_eval,
    "plastic-policy-ripple": _plastic_chain_eval,
}


def list_butterfly_chains() -> list[dict[str, Any]]:
    result = []
    for fn in CHAINS.values():
        built = fn({})
        result.append(
            {
                "id": built["id"],
                "title": built["title"],
                "question": built["question"],
                "domain": built["domain"],
                "node_count": len(built["nodes"]),
                "edge_count": len(built["edges"]),
            }
        )
    return result


def evaluate_butterfly_chain(chain_id: str, overrides: dict[str, float] | None = None) -> dict[str, Any]:
    fn = CHAINS.get(chain_id)
    if not fn:
        raise KeyError(f"Butterfly chain '{chain_id}' was not found.")
    return fn(overrides or {})
