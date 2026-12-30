"""Scenario Comparison Engine (compares up to 3 deterministic scenarios)."""

from typing import Any

from app.schemas import ScenarioCompareRequest
from app.services.simulation_engine import simulation_engine

DEFAULT_SCENARIO_COLORS = ["#635BFF", "#0EA5E9", "#16A34A"]


def compare_scenarios(payload: ScenarioCompareRequest) -> dict[str, Any]:
    sim = simulation_engine.get_simulation(payload.simulation_id)
    results: list[dict[str, Any]] = []

    for idx, sc in enumerate(payload.scenarios):
        validated = sim.validate_inputs(sc.parameters)
        calc = sim.calculate(validated)
        color = sc.color or DEFAULT_SCENARIO_COLORS[idx % len(DEFAULT_SCENARIO_COLORS)]
        results.append(
            {
                "id": f"scenario_{chr(97 + idx)}",
                "label": sc.label,
                "color": color,
                "parameters": validated,
                "primary_metric": float(calc["primary_metric"]),
                "metrics": calc["metrics"],
                "summary": calc["summary"],
                "timeline": calc["timeline"],
            }
        )

    # Use first scenario (Scenario A) as the reference baseline for pairwise differences
    ref = results[0]
    ref_val = ref["primary_metric"]
    x_key = sim.timeline_x_key
    val_key = sim.timeline_value_key

    # Build aligned timeline across all scenarios
    all_labels: list[str] = []
    seen_labels: set[str] = set()
    scenario_maps = []
    for r in results:
        s_map = {}
        for pt in r["timeline"]:
            lbl = str(pt[x_key])
            s_map[lbl] = pt.get(val_key, pt.get("total", 0))
            if lbl not in seen_labels:
                seen_labels.add(lbl)
                all_labels.append(lbl)
        scenario_maps.append((r["id"], s_map))

    # Sort labels numerically when they contain digits (e.g., Yr 0, Yr 1, ..., Yr 10)
    def label_sort_key(lbl: str) -> tuple[int, str]:
        digits = "".join(ch for ch in lbl if ch.isdigit())
        return (int(digits) if digits else 0, lbl)

    all_labels.sort(key=label_sort_key)

    comparison_timeline = []
    for lbl in all_labels:
        row: dict[str, Any] = {"label": lbl}
        for s_id, s_map in scenario_maps:
            if lbl in s_map:
                row[s_id] = s_map[lbl]
        comparison_timeline.append(row)

    # Attach deltas vs Scenario A and identify which inputs differ
    param_defs = {p.key: p for p in sim.get_parameters()}
    differences_explanation: list[str] = []

    for idx, r in enumerate(results):
        diff_abs = round(r["primary_metric"] - ref_val, 2)
        diff_pct = round((diff_abs / abs(ref_val)) * 100, 1) if ref_val != 0 else None
        r["diff_vs_first"] = diff_abs
        r["pct_vs_first"] = diff_pct

        if idx > 0:
            changed_parts = []
            for key, pdef in param_defs.items():
                if r["parameters"].get(key) != ref["parameters"].get(key):
                    changed_parts.append(
                        f"{pdef.label.lower()} ({ref['parameters'][key]} → {r['parameters'][key]} {pdef.unit})"
                    )
            if changed_parts:
                outcome_phrase = (
                    f"{diff_abs:+,.2f} {sim.primary_metric_unit}"
                    + (f" ({diff_pct:+.1f}%)" if diff_pct is not None else "")
                )
                differences_explanation.append(
                    f"Compared with {ref['label']}, {r['label']} changes {', '.join(changed_parts)}, "
                    f"resulting in {outcome_phrase} in {sim.primary_metric_label.lower()}."
                )
            else:
                differences_explanation.append(
                    f"{r['label']} currently uses identical inputs to {ref['label']}, producing the exact same outcome."
                )

    return {
        "simulation_id": sim.id,
        "simulation_title": sim.title,
        "category": sim.category,
        "primary_metric_label": sim.primary_metric_label,
        "primary_metric_unit": sim.primary_metric_unit,
        "classification": sim.classification,
        "scenarios": results,
        "timeline": comparison_timeline,
        "explanations": differences_explanation,
    }
