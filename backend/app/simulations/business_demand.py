"""Product Pricing & Demand Elasticity Simulation (Business & Technology)."""

from typing import Any

from app.simulations.base import BaseSimulation, ChartSeriesDef, ParameterDef

BASELINE_PRICE = 500.0


class BusinessDemandSimulation(BaseSimulation):
    id = "product-pricing"
    title = "What if a business changed its product price?"
    short_title = "Pricing & Demand Impact"
    description = (
        "Explore the trade-off between higher unit margin and lower demand using "
        "a constant-elasticity demand curve to evaluate revenue and operating profit."
    )
    category = "Business & Technology"
    icon = "bar-chart-3"
    difficulty = "Advanced"
    model_type = "price_elasticity_profit"
    classification = "Illustration"
    is_featured = False
    is_mvp = False
    primary_metric_key = "annual_profit"
    primary_metric_label = "Projected Operating Profit"
    primary_metric_unit = "₹"
    timeline_x_key = "label"
    timeline_value_key = "cumulative_profit"
    formula_summary = "Q(P) = Q₀ · (P / P₀)^ε;  Profit = (P − c) · Q(P) − Fixed Cost"

    def get_parameters(self) -> list[ParameterDef]:
        return [
            ParameterDef(
                key="unit_price",
                label="Product price",
                type="number",
                unit="₹/unit",
                prefix="₹",
                default=500,
                min=150,
                max=2000,
                step=25,
                description="Selling price per unit (anchored against ₹500 reference baseline).",
            ),
            ParameterDef(
                key="baseline_units_monthly",
                label="Baseline monthly demand",
                type="number",
                unit="units/mo",
                default=1000,
                min=100,
                max=10000,
                step=100,
                description="Expected units sold per month at the ₹500 reference price.",
            ),
            ParameterDef(
                key="unit_variable_cost",
                label="Variable cost / unit",
                type="number",
                unit="₹/unit",
                prefix="₹",
                default=250,
                min=50,
                max=1500,
                step=25,
                description="Direct manufacturing, packaging, and fulfillment cost per unit.",
            ),
            ParameterDef(
                key="monthly_fixed_cost",
                label="Monthly fixed costs",
                type="number",
                unit="₹/mo",
                prefix="₹",
                default=120000,
                min=10000,
                max=1000000,
                step=10000,
                description="Rent, salaries, software, and overhead independent of volume.",
            ),
            ParameterDef(
                key="price_elasticity",
                label="Price elasticity (ε)",
                type="number",
                unit="ε",
                default=-1.2,
                min=-3.0,
                max=-0.2,
                step=0.1,
                description="More negative = buyers are more sensitive to price hikes.",
            ),
            ParameterDef(
                key="months",
                label="Forecast horizon",
                type="number",
                unit="months",
                suffix=" mo",
                default=12,
                min=6,
                max=36,
                step=6,
                description="Number of months to project cumulative revenue and profit.",
            ),
        ]

    def get_chart_series(self) -> list[ChartSeriesDef]:
        return [
            ChartSeriesDef(key="cumulative_revenue", label="Cumulative revenue", color="#0EA5E9", kind="line"),
            ChartSeriesDef(key="cumulative_cost", label="Cumulative total cost", color="#94A3B8", kind="line", dashed=True),
            ChartSeriesDef(key="cumulative_profit", label="Cumulative profit", color="#16A34A", kind="area"),
        ]

    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        return {
            "unit_price": float(self._validate_numeric(raw_inputs, "unit_price", 500, 150, 2000)),
            "baseline_units_monthly": int(self._validate_numeric(raw_inputs, "baseline_units_monthly", 1000, 100, 10000, as_int=True)),
            "unit_variable_cost": float(self._validate_numeric(raw_inputs, "unit_variable_cost", 250, 50, 1500)),
            "monthly_fixed_cost": float(self._validate_numeric(raw_inputs, "monthly_fixed_cost", 120000, 10000, 1000000)),
            "price_elasticity": float(self._validate_numeric(raw_inputs, "price_elasticity", -1.2, -3.0, -0.2)),
            "months": int(self._validate_numeric(raw_inputs, "months", 12, 6, 36, as_int=True)),
        }

    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        price = params["unit_price"]
        q0 = params["baseline_units_monthly"]
        var_cost = params["unit_variable_cost"]
        fixed_cost = params["monthly_fixed_cost"]
        elasticity = params["price_elasticity"]
        months = params["months"]

        # Constant-elasticity demand anchored at ₹500 baseline price
        monthly_units = max(0.0, q0 * ((price / BASELINE_PRICE) ** elasticity))
        unit_margin = price - var_cost
        monthly_revenue = price * monthly_units
        monthly_total_cost = fixed_cost + (var_cost * monthly_units)
        monthly_profit = monthly_revenue - monthly_total_cost

        total_revenue = round(monthly_revenue * months, 2)
        total_cost = round(monthly_total_cost * months, 2)
        total_profit = round(monthly_profit * months, 2)
        gross_margin_pct = round((unit_margin / price) * 100, 1) if price > 0 else 0.0
        breakeven_units = round(fixed_cost / unit_margin, 0) if unit_margin > 0 else None

        timeline = [
            {
                "month": m,
                "label": f"Mo {m}",
                "cumulative_revenue": round(monthly_revenue * m, 2),
                "cumulative_cost": round(monthly_total_cost * m, 2),
                "cumulative_profit": round(monthly_profit * m, 2),
                "total": round(monthly_profit * m, 2),
            }
            for m in range(0, months + 1, 2 if months > 18 else 1)
        ]

        return {
            "primary_metric": total_profit,
            "metrics": [
                {
                    "key": "annual_profit",
                    "label": f"Operating profit ({months} mo)",
                    "value": total_profit,
                    "unit": "₹",
                    "format": "currency_inr",
                    "highlight": "success" if total_profit >= 0 else "danger",
                    "description": f"₹{monthly_profit:,.0f} per month after fixed & variable costs",
                },
                {
                    "key": "total_revenue",
                    "label": f"Total revenue ({months} mo)",
                    "value": total_revenue,
                    "unit": "₹",
                    "format": "currency_inr",
                    "description": f"₹{monthly_revenue:,.0f} / mo at {monthly_units:,.0f} est. units",
                },
                {
                    "key": "monthly_units",
                    "label": "Estimated monthly units",
                    "value": int(round(monthly_units)),
                    "unit": "units",
                    "format": "integer",
                    "description": f"Adjusted from {q0:,} baseline using ε = {elasticity:.1f}",
                },
                {
                    "key": "gross_margin_pct",
                    "label": "Unit gross margin",
                    "value": gross_margin_pct,
                    "unit": "%",
                    "format": "percent",
                    "description": (
                        f"Break-even: {int(breakeven_units):,} units/mo"
                        if breakeven_units is not None
                        else "Price is below variable cost (no break-even)"
                    ),
                },
            ],
            "summary": {
                "annual_profit": total_profit,
                "total_revenue": total_revenue,
                "total_cost": total_cost,
                "monthly_units": int(round(monthly_units)),
                "gross_margin_pct": gross_margin_pct,
                "breakeven_units": breakeven_units,
            },
            "timeline": timeline,
            "breakdown": [
                {"name": "Variable costs", "value": round(var_cost * monthly_units * months, 2), "color": "#64748B"},
                {"name": "Fixed costs", "value": round(fixed_cost * months, 2), "color": "#94A3B8"},
                {"name": "Operating profit", "value": max(0.0, total_profit), "color": "#16A34A"},
            ],
        }

    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        return {
            "classification": "Illustration",
            "classification_note": (
                "Constant-elasticity demand is a textbook microeconomic approximation. Real customer response often shifts abruptly at psychological price points."
            ),
            "assumptions": [
                f"Baseline demand is anchored at ₹{BASELINE_PRICE:.0f} per unit.",
                f"Demand scales smoothly with constant price elasticity ε = {params.get('price_elasticity', -1.2)}.",
                "Unit variable costs and monthly fixed costs remain constant across volume changes.",
                "Competitor prices, marketing spend, and brand perception are held fixed.",
            ],
            "variables_considered": [
                "Unit selling price (₹)",
                "Baseline monthly demand",
                "Variable cost per unit",
                "Monthly fixed costs",
                "Price elasticity of demand (ε)",
                "Forecast horizon (months)",
            ],
            "variables_ignored": [
                "Competitor retaliation or price wars",
                "Economies of scale (bulk supplier discounts at higher volume)",
                "Customer churn, seasonality, and marketing acquisition cost",
                "GST/sales taxes, payment gateway fees, and returns",
            ],
            "limitations": [
                "If price falls below variable cost, selling more units increases losses.",
                "Estimating real price elasticity usually requires A/B pricing experiments or historical sales data.",
            ],
        }
