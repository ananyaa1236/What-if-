"""Public Transport Mode-Shift Simulation (Cities & Society)."""

from typing import Any

from app.simulations.base import BaseSimulation, ChartSeriesDef, ParameterDef

CAR_CO2_KG_PER_PKM = 0.17       # Solo/low-occupancy passenger car (illustrative)
TRANSIT_CO2_KG_PER_PKM = 0.055  # Blended bus/metro average per passenger-km (illustrative)
AVG_CAR_OCCUPANCY = 1.2         # Passengers per car


class PublicTransportSimulation(BaseSimulation):
    id = "public-transport"
    title = "What if more people used public transport?"
    short_title = "Public Transport Shift"
    description = (
        "Model how shifting a fraction of private car commuters to public transit reduces "
        "daily vehicle volume, road kilometers traveled, and estimated CO₂ emissions."
    )
    category = "Cities & Society"
    icon = "train-front"
    difficulty = "Intermediate"
    model_type = "mode_shift_emissions"
    classification = "Estimate"
    is_featured = False
    is_mvp = False
    primary_metric_key = "annual_co2_saved_tonnes"
    primary_metric_label = "Annual CO₂ Saved"
    primary_metric_unit = "t"
    timeline_x_key = "label"
    timeline_value_key = "cumulative_co2_saved_tonnes"
    formula_summary = "CO₂ Saved = shifted · km · days · (0.17 − 0.055) / 1000 tonnes"

    def get_parameters(self) -> list[ParameterDef]:
        return [
            ParameterDef(
                key="city_commuters_k",
                label="Daily commuters",
                type="number",
                unit="thousand",
                suffix="k",
                default=100,
                min=10,
                max=1000,
                step=10,
                description="Total daily commuters modeled in the corridor or city (in thousands).",
            ),
            ParameterDef(
                key="current_car_share_pct",
                label="Current private car share",
                type="number",
                unit="%",
                suffix="%",
                default=55,
                min=10,
                max=90,
                step=5,
                description="Share of commuters currently driving or riding in private cars.",
            ),
            ParameterDef(
                key="shift_to_transit_pct",
                label="Car commuters shifting",
                type="number",
                unit="%",
                suffix="%",
                default=20,
                min=0,
                max=50,
                step=2,
                description="Percentage of current car commuters moving to bus or rail transit.",
            ),
            ParameterDef(
                key="avg_roundtrip_km",
                label="Avg. round-trip commute",
                type="number",
                unit="km/day",
                suffix=" km",
                default=16,
                min=4,
                max=50,
                step=2,
                description="Average daily round-trip distance per commuter.",
            ),
            ParameterDef(
                key="working_days_per_year",
                label="Commute days / year",
                type="number",
                unit="days",
                default=240,
                min=180,
                max=260,
                step=5,
                description="Annual working days with typical commute volume.",
            ),
        ]

    def get_chart_series(self) -> list[ChartSeriesDef]:
        return [
            ChartSeriesDef(key="baseline_emissions_t", label="Current car emissions (t CO₂)", color="#94A3B8", kind="line", dashed=True),
            ChartSeriesDef(key="new_emissions_t", label="Post-shift emissions (t CO₂)", color="#635BFF", kind="area"),
            ChartSeriesDef(key="cumulative_co2_saved_tonnes", label="Cumulative CO₂ avoided (t)", color="#16A34A", kind="area"),
        ]

    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        return {
            "city_commuters_k": float(self._validate_numeric(raw_inputs, "city_commuters_k", 100, 10, 1000)),
            "current_car_share_pct": float(self._validate_numeric(raw_inputs, "current_car_share_pct", 55, 10, 90)),
            "shift_to_transit_pct": float(self._validate_numeric(raw_inputs, "shift_to_transit_pct", 20, 0, 50)),
            "avg_roundtrip_km": float(self._validate_numeric(raw_inputs, "avg_roundtrip_km", 16, 4, 50)),
            "working_days_per_year": int(self._validate_numeric(raw_inputs, "working_days_per_year", 240, 180, 260, as_int=True)),
        }

    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        total_commuters = params["city_commuters_k"] * 1000.0
        car_share = params["current_car_share_pct"] / 100.0
        shift = params["shift_to_transit_pct"] / 100.0
        km = params["avg_roundtrip_km"]
        days = params["working_days_per_year"]

        car_commuters = total_commuters * car_share
        commuters_shifted = car_commuters * shift
        cars_removed_daily = commuters_shifted / AVG_CAR_OCCUPANCY
        new_car_share_pct = round(params["current_car_share_pct"] * (1.0 - shift), 1)

        baseline_annual_t = (car_commuters * km * days * CAR_CO2_KG_PER_PKM) / 1000.0
        post_shift_car_t = ((car_commuters - commuters_shifted) * km * days * CAR_CO2_KG_PER_PKM) / 1000.0
        added_transit_t = (commuters_shifted * km * days * TRANSIT_CO2_KG_PER_PKM) / 1000.0
        new_annual_t = post_shift_car_t + added_transit_t
        annual_saved_t = max(0.0, baseline_annual_t - new_annual_t)
        car_km_avoided_m = (cars_removed_daily * km * days) / 1_000_000.0

        # 5-year cumulative impact timeline
        timeline = [
            {
                "year": y,
                "label": f"Yr {y}",
                "baseline_emissions_t": round(baseline_annual_t * y, 1),
                "new_emissions_t": round(new_annual_t * y, 1),
                "cumulative_co2_saved_tonnes": round(annual_saved_t * y, 1),
                "total": round(annual_saved_t * y, 1),
            }
            for y in range(0, 6)
        ]

        return {
            "primary_metric": round(annual_saved_t, 1),
            "metrics": [
                {
                    "key": "annual_co2_saved_tonnes",
                    "label": "Annual CO₂ avoided",
                    "value": round(annual_saved_t, 1),
                    "unit": "tonnes",
                    "format": "number",
                    "highlight": "success",
                    "description": f"{(annual_saved_t / baseline_annual_t * 100) if baseline_annual_t else 0:.1f}% drop vs car-baseline emissions",
                },
                {
                    "key": "cars_removed_daily",
                    "label": "Cars removed daily",
                    "value": int(round(cars_removed_daily)),
                    "unit": "cars",
                    "format": "integer",
                    "description": f"Assumes {AVG_CAR_OCCUPANCY} avg passengers per car",
                },
                {
                    "key": "car_km_avoided_m",
                    "label": "Vehicle-km avoided / yr",
                    "value": round(car_km_avoided_m, 2),
                    "unit": "M km",
                    "format": "number",
                    "description": f"{int(round(commuters_shifted)):,} commuters shifted to transit",
                },
                {
                    "key": "new_car_share_pct",
                    "label": "New private car share",
                    "value": new_car_share_pct,
                    "unit": "%",
                    "format": "percent",
                    "description": f"Down from {params['current_car_share_pct']:.0f}% baseline",
                },
            ],
            "summary": {
                "annual_co2_saved_tonnes": round(annual_saved_t, 1),
                "cars_removed_daily": int(round(cars_removed_daily)),
                "commuters_shifted": int(round(commuters_shifted)),
                "new_car_share_pct": new_car_share_pct,
                "car_km_avoided_m": round(car_km_avoided_m, 2),
            },
            "timeline": timeline,
            "breakdown": [
                {"name": "Remaining car emissions", "value": round(post_shift_car_t, 1), "color": "#635BFF"},
                {"name": "Added transit emissions", "value": round(added_transit_t, 1), "color": "#0EA5E9"},
                {"name": "Net CO₂ avoided", "value": round(annual_saved_t, 1), "color": "#16A34A"},
            ],
        }

    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        return {
            "classification": "Estimate",
            "classification_note": "Illustrative urban corridor model using blended emissions factors. Actual city impacts require local traffic and fleet data.",
            "assumptions": [
                f"Average car emission factor: {CAR_CO2_KG_PER_PKM} kg CO₂ per passenger-km (typical petrol/diesel fleet).",
                f"Blended public transit factor: {TRANSIT_CO2_KG_PER_PKM} kg CO₂ per passenger-km.",
                f"Average private car occupancy assumed at {AVG_CAR_OCCUPANCY} commuters per vehicle.",
                "Existing transit system has sufficient spare capacity to absorb shifted riders without empty-bus overhead.",
            ],
            "variables_considered": [
                "Total daily commuters",
                "Baseline car mode share (%)",
                "Percentage of car commuters shifting",
                "Average round-trip distance (km)",
                "Annual commute days",
            ],
            "variables_ignored": [
                "Induced traffic demand (new drivers filling freed road space)",
                "Electric vehicle adoption curve and grid carbon intensity",
                "Infrastructure construction emissions for new rail or bus lanes",
                "Air-quality health benefits, travel time savings, and parking land use",
            ],
            "limitations": [
                "Emission factors vary sharply between diesel buses, electric metros, and hybrid fleets.",
                "Mode shifts rarely occur uniformly across a city without frequency, safety, and last-mile improvements.",
            ],
        }
