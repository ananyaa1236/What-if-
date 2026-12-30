"""Household Plastic Waste Reduction Simulation (Environment)."""

from typing import Any

from app.simulations.base import BaseSimulation, ChartSeriesDef, ParameterDef

# Illustrative average single-use item masses (kg) — explicitly documented in Reality Check
KG_PER_BOTTLE = 0.025       # 25 g typical 500ml-1L PET bottle
KG_PER_BAG = 0.006          # 6 g single-use carry bag
KG_PER_PACKAGING = 0.015    # 15 g food wrapper / takeout container component
CO2E_PER_KG_PLASTIC = 2.5   # Illustrative conservative midpoint (kg CO2e per kg virgin single-use plastic)


class PlasticWasteSimulation(BaseSimulation):
    id = "plastic-reduction"
    title = "What if a household reduced plastic usage?"
    short_title = "Plastic Waste Reduction"
    description = (
        "Estimate how many single-use plastic items, kilograms of waste, and approximate "
        "emissions a household or community avoids over time."
    )
    category = "Environment"
    icon = "leaf"
    difficulty = "Beginner"
    model_type = "material_mass_balance"
    classification = "Estimate"
    is_featured = True
    is_mvp = True
    primary_metric_key = "plastic_saved_kg"
    primary_metric_label = "Plastic Waste Avoided"
    primary_metric_unit = "kg"
    timeline_x_key = "label"
    timeline_value_key = "reduced_kg"
    formula_summary = "Saved kg = (bottles·0.025 + bags·0.006 + pack·0.015) · 52 · yrs · hh · (reduction%/100)"

    def get_parameters(self) -> list[ParameterDef]:
        return [
            ParameterDef(
                key="bottles_per_week",
                label="Plastic bottles / week",
                type="number",
                unit="items/wk",
                default=10,
                min=0,
                max=40,
                step=1,
                description="Single-use water or beverage bottles consumed per household weekly (≈25 g each).",
            ),
            ParameterDef(
                key="bags_per_week",
                label="Plastic carry bags / week",
                type="number",
                unit="items/wk",
                default=14,
                min=0,
                max=50,
                step=1,
                description="Single-use grocery or retail carry bags weekly (≈6 g each).",
            ),
            ParameterDef(
                key="packaging_items_per_week",
                label="Packaging items / week",
                type="number",
                unit="items/wk",
                default=12,
                min=0,
                max=40,
                step=1,
                description="Single-use food trays, wrappers, and cups weekly (≈15 g each).",
            ),
            ParameterDef(
                key="reduction_pct",
                label="Target reduction",
                type="number",
                unit="%",
                suffix="%",
                default=50,
                min=0,
                max=95,
                step=5,
                description="Percentage of weekly single-use plastic replaced with reusables or avoided.",
            ),
            ParameterDef(
                key="household_count",
                label="Number of households",
                type="number",
                unit="households",
                default=1,
                min=1,
                max=500,
                step=1,
                description="Scale from one household up to an apartment building or neighborhood.",
            ),
            ParameterDef(
                key="years",
                label="Time horizon",
                type="number",
                unit="years",
                suffix=" yrs",
                default=5,
                min=1,
                max=20,
                step=1,
                description="Years over which the reduction habit is maintained.",
            ),
        ]

    def get_chart_series(self) -> list[ChartSeriesDef]:
        return [
            ChartSeriesDef(key="baseline_kg", label="Unchanged plastic (kg)", color="#94A3B8", kind="line", dashed=True),
            ChartSeriesDef(key="reduced_kg", label="Remaining plastic (kg)", color="#635BFF", kind="area"),
            ChartSeriesDef(key="saved_kg", label="Cumulative avoided (kg)", color="#16A34A", kind="area"),
        ]

    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        return {
            "bottles_per_week": int(self._validate_numeric(raw_inputs, "bottles_per_week", 10, 0, 40, as_int=True)),
            "bags_per_week": int(self._validate_numeric(raw_inputs, "bags_per_week", 14, 0, 50, as_int=True)),
            "packaging_items_per_week": int(self._validate_numeric(raw_inputs, "packaging_items_per_week", 12, 0, 40, as_int=True)),
            "reduction_pct": float(self._validate_numeric(raw_inputs, "reduction_pct", 50, 0, 95)),
            "household_count": int(self._validate_numeric(raw_inputs, "household_count", 1, 1, 500, as_int=True)),
            "years": int(self._validate_numeric(raw_inputs, "years", 5, 1, 20, as_int=True)),
        }

    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        bottles = params["bottles_per_week"]
        bags = params["bags_per_week"]
        pack = params["packaging_items_per_week"]
        red = params["reduction_pct"] / 100.0
        hh = params["household_count"]
        years = params["years"]

        weekly_items_single = bottles + bags + pack
        weekly_kg_single = (
            bottles * KG_PER_BOTTLE
            + bags * KG_PER_BAG
            + pack * KG_PER_PACKAGING
        )

        annual_baseline_kg = weekly_kg_single * 52.0 * hh
        annual_saved_kg = annual_baseline_kg * red
        annual_reduced_kg = annual_baseline_kg - annual_saved_kg

        total_baseline_kg = round(annual_baseline_kg * years, 2)
        total_saved_kg = round(annual_saved_kg * years, 2)
        total_reduced_kg = round(annual_reduced_kg * years, 2)
        items_avoided = int(round(weekly_items_single * 52 * years * hh * red))
        co2e_avoided_kg = round(total_saved_kg * CO2E_PER_KG_PLASTIC, 2)

        timeline = [
            {
                "year": y,
                "label": f"Yr {y}",
                "baseline_kg": round(annual_baseline_kg * y, 2),
                "reduced_kg": round(annual_reduced_kg * y, 2),
                "saved_kg": round(annual_saved_kg * y, 2),
                "total": round(annual_reduced_kg * y, 2),
            }
            for y in range(years + 1)
        ]

        return {
            "primary_metric": total_saved_kg,
            "metrics": [
                {
                    "key": "plastic_saved_kg",
                    "label": "Plastic waste avoided",
                    "value": total_saved_kg,
                    "unit": "kg",
                    "format": "number",
                    "highlight": "success",
                    "description": f"Reduced from {total_baseline_kg:,.1f} kg to {total_reduced_kg:,.1f} kg",
                },
                {
                    "key": "items_avoided",
                    "label": "Single-use items avoided",
                    "value": items_avoided,
                    "unit": "items",
                    "format": "integer",
                    "description": f"Across {hh} {'household' if hh == 1 else 'households'} over {years} yrs",
                },
                {
                    "key": "co2e_avoided_kg",
                    "label": "Est. CO₂e avoided",
                    "value": co2e_avoided_kg,
                    "unit": "kg CO₂e",
                    "format": "number",
                    "description": "Illustrative factor: 2.5 kg CO₂e / kg virgin plastic",
                },
                {
                    "key": "reduced_kg_total",
                    "label": "Remaining plastic waste",
                    "value": total_reduced_kg,
                    "unit": "kg",
                    "format": "number",
                    "description": f"{annual_reduced_kg:,.1f} kg per year at {params['reduction_pct']:.0f}% reduction",
                },
            ],
            "summary": {
                "plastic_saved_kg": total_saved_kg,
                "baseline_kg_total": total_baseline_kg,
                "reduced_kg_total": total_reduced_kg,
                "items_avoided": items_avoided,
                "co2e_avoided_kg": co2e_avoided_kg,
            },
            "timeline": timeline,
            "breakdown": [
                {"name": "Bottles (25 g avg)", "value": round(bottles * KG_PER_BOTTLE * 52 * years * hh * red, 2), "color": "#635BFF"},
                {"name": "Packaging (15 g avg)", "value": round(pack * KG_PER_PACKAGING * 52 * years * hh * red, 2), "color": "#0EA5E9"},
                {"name": "Carry bags (6 g avg)", "value": round(bags * KG_PER_BAG * 52 * years * hh * red, 2), "color": "#16A34A"},
            ],
        }

    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        return {
            "classification": "Estimate",
            "classification_note": (
                "Uses illustrative average item weights and a midpoint emissions factor. Actual plastic footprints depend heavily on product type and local waste systems."
            ),
            "assumptions": [
                "Average weights: PET bottle = 25 g, carry bag = 6 g, food/retail packaging item = 15 g.",
                "52 weeks per year; constant household consumption over the full horizon.",
                "Lifecycle emission factor held at 2.5 kg CO₂e per kg of avoided virgin plastic.",
                "Reduction percentage applies uniformly across bottles, bags, and packaging.",
            ],
            "variables_considered": [
                "Weekly bottles, bags, and packaging items per household",
                "Reduction percentage (%)",
                "Number of participating households",
                "Time horizon (years)",
            ],
            "variables_ignored": [
                "Emissions from manufacturing reusable alternatives (glass, cotton, steel)",
                "Local recycling rates and polymer-specific footprints (PET vs HDPE vs LDPE)",
                "Seasonal changes in beverage or delivery consumption",
                "End-of-life landfill methane or ocean leakage dynamics",
            ],
            "limitations": [
                "Switching to reusables creates an upfront footprint that must be amortized over repeated uses.",
                "This model estimates avoided mass, not total net environmental impact.",
            ],
        }
