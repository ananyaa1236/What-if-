"""Modular simulation engine registry, runner, baseline diff, and sensitivity analyzer."""

from typing import Any

from app.simulations import (
    BaseSimulation,
    BusinessDemandSimulation,
    DailySavingsSimulation,
    MonthlyInvestmentSimulation,
    PlasticWasteSimulation,
    PublicTransportSimulation,
    StudyHabitsSimulation,
)


class SimulationEngine:
    """Registry and deterministic execution engine for all simulation domains."""

    def __init__(self) -> None:
        instances: list[BaseSimulation] = [
            DailySavingsSimulation(),
            StudyHabitsSimulation(),
            PlasticWasteSimulation(),
            MonthlyInvestmentSimulation(),
            PublicTransportSimulation(),
            BusinessDemandSimulation(),
        ]
        self._registry: dict[str, BaseSimulation] = {sim.id: sim for sim in instances}

    def list_simulations(
        self,
        category: str | None = None,
        search: str | None = None,
        difficulty: str | None = None,
        sort: str = "featured",
    ) -> list[dict[str, Any]]:
        sims = list(self._registry.values())

        if category and category.lower() != "all":
            sims = [s for s in sims if s.category.lower() == category.lower()]

        if difficulty and difficulty.lower() != "all":
            sims = [s for s in sims if s.difficulty.lower() == difficulty.lower()]

        if search and search.strip():
            q = search.strip().lower()
            sims = [
                s
                for s in sims
                if q in s.title.lower()
                or q in s.short_title.lower()
                or q in s.description.lower()
                or q in s.category.lower()
            ]

        difficulty_order = {"Beginner": 1, "Intermediate": 2, "Advanced": 3}
        if sort == "name":
            sims.sort(key=lambda s: s.title.lower())
        elif sort == "difficulty":
            sims.sort(key=lambda s: (difficulty_order.get(s.difficulty, 9), s.title.lower()))
        elif sort == "category":
            sims.sort(key=lambda s: (s.category.lower(), s.title.lower()))
        else:  # featured
            sims.sort(key=lambda s: (not s.is_mvp, not s.is_featured, s.title.lower()))

        return [s.get_metadata() for s in sims]

    def get_simulation(self, sim_id: str) -> BaseSimulation:
        sim = self._registry.get(sim_id)
        if not sim:
            raise KeyError(f"Simulation '{sim_id}' was not found.")
        return sim

    def list_categories(self) -> list[str]:
        seen: list[str] = []
        for sim in self._registry.values():
            if sim.category not in seen:
                seen.append(sim.category)
        return seen

    def run(
        self,
        sim_id: str,
        raw_parameters: dict[str, Any],
        raw_baseline: dict[str, Any] | None = None,
        include_sensitivity: bool = True,
    ) -> dict[str, Any]:
        sim = self.get_simulation(sim_id)
        params = sim.validate_inputs(raw_parameters)
        baseline_params = sim.validate_inputs(raw_baseline) if raw_baseline else sim.get_defaults()

        result = sim.calculate(params)
        baseline_result = sim.calculate(baseline_params)

        # Merge baseline total into timeline points when horizons match
        baseline_map = {
            pt[sim.timeline_x_key]: pt.get(sim.timeline_value_key)
            for pt in baseline_result["timeline"]
        }
        enriched_timeline = []
        for pt in result["timeline"]:
            merged = dict(pt)
            if pt[sim.timeline_x_key] in baseline_map:
                merged["baseline_total"] = baseline_map[pt[sim.timeline_x_key]]
            enriched_timeline.append(merged)
        result["timeline"] = enriched_timeline

        # Compute "What Changed?" deltas vs baseline
        baseline_primary = float(baseline_result["primary_metric"])
        current_primary = float(result["primary_metric"])
        primary_diff = round(current_primary - baseline_primary, 2)
        primary_pct = (
            round((primary_diff / abs(baseline_primary)) * 100, 1)
            if baseline_primary != 0
            else None
        )

        metric_deltas: dict[str, dict[str, Any]] = {}
        base_metric_lookup = {m["key"]: m for m in baseline_result["metrics"]}
        for m in result["metrics"]:
            bm = base_metric_lookup.get(m["key"])
            if bm and isinstance(m["value"], (int, float)) and isinstance(bm["value"], (int, float)):
                diff = round(float(m["value"]) - float(bm["value"]), 2)
                pct = round((diff / abs(float(bm["value"]))) * 100, 1) if float(bm["value"]) != 0 else None
                metric_deltas[m["key"]] = {
                    "baseline": bm["value"],
                    "current": m["value"],
                    "diff": diff,
                    "pct_change": pct,
                }

        changed_inputs = []
        for pdef in sim.get_parameters():
            old_val = baseline_params.get(pdef.key)
            new_val = params.get(pdef.key)
            if old_val != new_val:
                changed_inputs.append(
                    {
                        "key": pdef.key,
                        "label": pdef.label,
                        "unit": pdef.unit,
                        "from": old_val,
                        "to": new_val,
                    }
                )

        sensitivity = self._compute_sensitivity(sim, params) if include_sensitivity else []

        # Reality Check 2.0 enrichment (zero fake accuracy/confidence scores)
        rc = dict(sim.get_reality_check(params))
        evidence_tier = (
            "Mathematical calculation"
            if sim.id in {"daily-savings"} and params.get("annual_rate", 0) == 0
            else "Illustrative scenario"
            if sim.classification == "Illustration"
            else "Illustrative scenario"
        )
        rc["evidence_tier"] = evidence_tier
        rc["model_version"] = "1.1.0"
        rc["reliability_note"] = (
            "Reliable as an arithmetic/structural exploration under stated assumptions; "
            "not validated as a real-world predictive forecast."
        )
        rc["data_to_improve"] = self._data_to_improve(sim.id)

        top_driver = sensitivity[0] if sensitivity else None
        sensitivity_summary = (
            f"'{top_driver['label']}' has the strongest leverage: a ±20% change shifts "
            f"{sim.primary_metric_label.lower()} by {top_driver['impact_swing']:,.1f} {sim.primary_metric_unit}"
            + (f" ({top_driver['impact_pct']}% swing)." if top_driver.get("impact_pct") is not None else ".")
            if top_driver
            else "Sensitivity ranking is not available for the current parameters."
        )

        return {
            "simulation_id": sim.id,
            "simulation_title": sim.title,
            "model_version": "1.1.0",
            "category": sim.category,
            "classification": sim.classification,
            "formula_summary": sim.formula_summary,
            "parameters": params,
            "baseline_parameters": baseline_params,
            "primary_metric": {
                "key": sim.primary_metric_key,
                "label": sim.primary_metric_label,
                "unit": sim.primary_metric_unit,
                "value": current_primary,
                "baseline_value": baseline_primary,
                "diff": primary_diff,
                "pct_change": primary_pct,
            },
            "metrics": result["metrics"],
            "metric_deltas": metric_deltas,
            "summary": result["summary"],
            "baseline_summary": baseline_result["summary"],
            "timeline": result["timeline"],
            "breakdown": result.get("breakdown", []),
            "changed_inputs": changed_inputs,
            "sensitivity": sensitivity,
            "sensitivity_summary": sensitivity_summary,
            "reality_check": rc,
            "chart_series": [s.to_dict() for s in sim.get_chart_series()],
        }

    def _data_to_improve(self, sim_id: str) -> list[str]:
        hints = {
            "daily-savings": ["Historical bank deposit rate path", "Personal income tax slab", "Local CPI inflation series"],
            "monthly-investment": ["Historical asset-class volatility & drawdowns", "Fund expense ratio & capital gains tax", "Planned annual SIP step-up"],
            "study-time": ["Active recall vs passive study breakdown", "Weekly quiz/retention scores", "Actual missed-day log"],
            "plastic-reduction": ["Weighed household waste audit (kg/week)", "Local polymer recycling rates", "Upfront footprint of reusable substitutes"],
            "public-transport": ["City corridor traffic counts & occupancy", "Local bus/rail fleet fuel & grid mix", "Mode-shift elasticity survey"],
            "product-pricing": ["Historical price-volume sales logs", "A/B conversion tests", "Competitor pricing & customer churn data"],
        }
        return hints.get(sim_id, ["Empirical baseline measurements", "Observed variance over time"])

    def _compute_sensitivity(self, sim: BaseSimulation, params: dict[str, Any]) -> list[dict[str, Any]]:
        """Deterministic one-at-a-time +/-20% perturbation analysis clamped to parameter bounds."""
        base_out = float(sim.calculate(params)["primary_metric"])
        items: list[dict[str, Any]] = []

        for pdef in sim.get_parameters():
            if pdef.type != "number" or not pdef.sensitivity_eligible:
                continue
            if pdef.min is None or pdef.max is None:
                continue

            current_val = float(params[pdef.key])
            span = pdef.max - pdef.min
            # Use ±20% of current value, or ±10% of range if current is 0
            delta = abs(current_val) * 0.2 if current_val != 0 else span * 0.1
            if pdef.step and pdef.step >= 1:
                delta = max(delta, pdef.step)

            low_val = max(pdef.min, current_val - delta)
            high_val = min(pdef.max, current_val + delta)
            if pdef.step and pdef.step >= 1 and float(pdef.step).is_integer():
                low_val = round(low_val)
                high_val = round(high_val)

            if low_val == high_val:
                continue

            low_params = dict(params, **{pdef.key: low_val})
            high_params = dict(params, **{pdef.key: high_val})

            try:
                low_valid = sim.validate_inputs(low_params)
                high_valid = sim.validate_inputs(high_params)
                low_out = float(sim.calculate(low_valid)["primary_metric"])
                high_out = float(sim.calculate(high_valid)["primary_metric"])
            except ValueError:
                continue

            swing = abs(high_out - low_out)
            items.append(
                {
                    "key": pdef.key,
                    "label": pdef.label,
                    "unit": pdef.unit,
                    "low_input": low_val,
                    "high_input": high_val,
                    "low_output": round(low_out, 2),
                    "high_output": round(high_out, 2),
                    "low_delta": round(low_out - base_out, 2),
                    "high_delta": round(high_out - base_out, 2),
                    "impact_swing": round(swing, 2),
                    "impact_pct": round((swing / abs(base_out)) * 100, 1) if base_out != 0 else None,
                }
            )

        items.sort(key=lambda x: x["impact_swing"], reverse=True)
        return items


simulation_engine = SimulationEngine()
