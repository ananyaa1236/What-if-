"""Fixed Monthly Investment (SIP) Simulation (Money & Lifestyle)."""

from typing import Any
import numpy as np

from app.simulations.base import BaseSimulation, ChartSeriesDef, ParameterDef


class MonthlyInvestmentSimulation(BaseSimulation):
    id = "monthly-investment"
    title = "What if I invested a fixed amount monthly?"
    short_title = "Monthly Investment (SIP)"
    description = (
        "Compare nominal wealth accumulation against inflation-adjusted purchasing power "
        "for a disciplined monthly investment plan."
    )
    category = "Money & Lifestyle"
    icon = "trending-up"
    difficulty = "Intermediate"
    model_type = "sip_annuity_due"
    classification = "Illustration"
    is_featured = False
    is_mvp = False
    primary_metric_key = "nominal_value"
    primary_metric_label = "Projected Nominal Value"
    primary_metric_unit = "₹"
    timeline_x_key = "label"
    timeline_value_key = "nominal_value"
    formula_summary = "FV = M · [((1 + r/12)^n − 1) / (r/12)] · (1 + r/12);  Real = FV / (1 + i)^t"

    def get_parameters(self) -> list[ParameterDef]:
        return [
            ParameterDef(
                key="monthly_amount",
                label="Monthly investment",
                type="number",
                unit="₹/month",
                prefix="₹",
                default=5000,
                min=500,
                max=50000,
                step=500,
                description="Amount invested at the beginning of each month.",
            ),
            ParameterDef(
                key="years",
                label="Investment horizon",
                type="number",
                unit="years",
                suffix=" yrs",
                default=15,
                min=1,
                max=35,
                step=1,
                description="Total years of continuous monthly contributions.",
            ),
            ParameterDef(
                key="expected_annual_return",
                label="Assumed annual return",
                type="number",
                unit="% p.a.",
                suffix="%",
                default=10.0,
                min=0,
                max=18,
                step=0.5,
                description="Constant nominal annual return assumption (pre-tax).",
            ),
            ParameterDef(
                key="annual_inflation",
                label="Assumed inflation",
                type="number",
                unit="% p.a.",
                suffix="%",
                default=5.0,
                min=0,
                max=10,
                step=0.5,
                description="Annual inflation rate used to express value in today's rupees.",
            ),
        ]

    def get_chart_series(self) -> list[ChartSeriesDef]:
        return [
            ChartSeriesDef(key="nominal_value", label="Nominal value", color="#635BFF", kind="area"),
            ChartSeriesDef(key="real_value", label="Inflation-adjusted value", color="#16A34A", kind="line"),
            ChartSeriesDef(key="invested", label="Total invested", color="#94A3B8", kind="line", dashed=True),
        ]

    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        return {
            "monthly_amount": float(self._validate_numeric(raw_inputs, "monthly_amount", 5000, 500, 50000)),
            "years": int(self._validate_numeric(raw_inputs, "years", 15, 1, 35, as_int=True)),
            "expected_annual_return": float(self._validate_numeric(raw_inputs, "expected_annual_return", 10.0, 0, 18)),
            "annual_inflation": float(self._validate_numeric(raw_inputs, "annual_inflation", 5.0, 0, 10)),
        }

    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        m = params["monthly_amount"]
        years = params["years"]
        r = params["expected_annual_return"] / 100.0
        infl = params["annual_inflation"] / 100.0

        y_arr = np.arange(0, years + 1, dtype=np.float64)
        invested = m * 12.0 * y_arr
        monthly_r = r / 12.0
        months = y_arr * 12.0

        if monthly_r == 0.0:
            nominal = invested.copy()
        else:
            # Annuity due: investment made at start of each month
            nominal = m * ((np.power(1.0 + monthly_r, months) - 1.0) / monthly_r) * (1.0 + monthly_r)
            nominal[0] = 0.0

        real_val = nominal / np.power(1.0 + infl, y_arr)

        final_invested = round(float(invested[-1]), 2)
        final_nominal = round(float(nominal[-1]), 2)
        final_real = round(float(real_val[-1]), 2)
        final_gain = round(final_nominal - final_invested, 2)

        timeline = [
            {
                "year": y,
                "label": f"Yr {y}",
                "invested": round(float(invested[y]), 2),
                "nominal_value": round(float(nominal[y]), 2),
                "real_value": round(float(real_val[y]), 2),
                "total": round(float(nominal[y]), 2),
            }
            for y in range(years + 1)
        ]

        return {
            "primary_metric": final_nominal,
            "metrics": [
                {
                    "key": "nominal_value",
                    "label": "Projected nominal value",
                    "value": final_nominal,
                    "unit": "₹",
                    "format": "currency_inr",
                    "description": f"Before inflation and taxes after {years} years",
                },
                {
                    "key": "real_value",
                    "label": "Today's purchasing power",
                    "value": final_real,
                    "unit": "₹",
                    "format": "currency_inr",
                    "highlight": "success",
                    "description": f"Adjusted for {params['annual_inflation']}% annual inflation",
                },
                {
                    "key": "total_invested",
                    "label": "Total amount invested",
                    "value": final_invested,
                    "unit": "₹",
                    "format": "currency_inr",
                    "description": f"{years * 12} monthly deposits of ₹{m:,.0f}",
                },
                {
                    "key": "estimated_gain",
                    "label": "Estimated nominal gain",
                    "value": final_gain,
                    "unit": "₹",
                    "format": "currency_inr",
                    "description": "Nominal value minus total capital contributed",
                },
            ],
            "summary": {
                "nominal_value": final_nominal,
                "real_value": final_real,
                "total_invested": final_invested,
                "estimated_gain": final_gain,
            },
            "timeline": timeline,
            "breakdown": [
                {"name": "Total invested", "value": final_invested, "color": "#635BFF"},
                {"name": "Estimated gain", "value": max(0.0, final_gain), "color": "#16A34A"},
            ],
        }

    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        return {
            "classification": "Illustration",
            "classification_note": "Markets do not compound smoothly. This uses a constant average return for mathematical clarity.",
            "assumptions": [
                "Investments are made at the beginning of each month (annuity-due SIP convention).",
                f"Assumes a smooth annual return of {params.get('expected_annual_return', 10)}% compounded monthly.",
                f"Inflation discounting uses a constant {params.get('annual_inflation', 5)}% annual rate.",
            ],
            "variables_considered": [
                "Monthly contribution amount",
                "Investment duration (years)",
                "Assumed nominal annual return (%)",
                "Assumed annual inflation rate (%)",
            ],
            "variables_ignored": [
                "Market volatility and sequence-of-returns risk",
                "Capital gains taxes, exit loads, and fund expense ratios",
                "Step-ups in monthly investments as income rises",
            ],
            "limitations": [
                "Historical equity averages are not guarantees of future returns.",
                "Real-world returns fluctuate sharply year to year, especially over horizons shorter than 7–10 years.",
            ],
        }
