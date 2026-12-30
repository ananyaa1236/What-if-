"""Daily Savings Compound Growth Simulation (Money & Lifestyle)."""

from typing import Any
import numpy as np

from app.simulations.base import BaseSimulation, ChartSeriesDef, ParameterDef


class DailySavingsSimulation(BaseSimulation):
    id = "daily-savings"
    title = "What if I saved ₹100 every day?"
    short_title = "Daily Savings Growth"
    description = (
        "Model how consistent daily savings accumulate over years, separating your "
        "actual cash contributions from estimated compound interest."
    )
    category = "Money & Lifestyle"
    icon = "piggy-bank"
    difficulty = "Beginner"
    model_type = "compound_interest_daily"
    classification = "Illustration"
    is_featured = True
    is_mvp = True
    primary_metric_key = "final_amount"
    primary_metric_label = "Final Projected Amount"
    primary_metric_unit = "₹"
    timeline_x_key = "label"
    timeline_value_key = "total"
    formula_summary = "FV = P · [((1 + r/m)^(m·t) − 1) / (r/m)]  (ordinary annuity, end-of-period deposits)"

    def get_parameters(self) -> list[ParameterDef]:
        return [
            ParameterDef(
                key="daily_saving",
                label="Daily savings",
                type="number",
                unit="₹/day",
                prefix="₹",
                default=100,
                min=10,
                max=1000,
                step=10,
                description="Fixed amount set aside every calendar day (365 days/year).",
            ),
            ParameterDef(
                key="years",
                label="Duration",
                type="number",
                unit="years",
                suffix=" yrs",
                default=10,
                min=1,
                max=30,
                step=1,
                description="Total time horizon over which daily deposits continue.",
            ),
            ParameterDef(
                key="annual_rate",
                label="Annual interest rate",
                type="number",
                unit="% p.a.",
                suffix="%",
                default=6.5,
                min=0,
                max=15,
                step=0.25,
                description="Nominal annual interest rate before taxes and inflation.",
            ),
            ParameterDef(
                key="compounding",
                label="Compounding frequency",
                type="select",
                unit="frequency",
                default="monthly",
                description="How often earned interest is compounded into the balance.",
                sensitivity_eligible=False,
                options=[
                    {"value": "daily", "label": "Daily (365/yr)"},
                    {"value": "monthly", "label": "Monthly (12/yr)"},
                    {"value": "annually", "label": "Annually (1/yr)"},
                ],
            ),
        ]

    def get_chart_series(self) -> list[ChartSeriesDef]:
        return [
            ChartSeriesDef(key="contributed", label="Total contributed", color="#635BFF", kind="area", stack_id="savings"),
            ChartSeriesDef(key="interest", label="Estimated interest", color="#16A34A", kind="area", stack_id="savings"),
            ChartSeriesDef(key="baseline_total", label="Baseline total", color="#94A3B8", kind="line", dashed=True),
        ]

    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        daily_saving = self._validate_numeric(raw_inputs, "daily_saving", 100, 10, 1000)
        years = self._validate_numeric(raw_inputs, "years", 10, 1, 30, as_int=True)
        annual_rate = self._validate_numeric(raw_inputs, "annual_rate", 6.5, 0, 15)
        compounding = str(raw_inputs.get("compounding", "monthly")).lower()
        if compounding not in {"daily", "monthly", "annually"}:
            raise ValueError("Parameter 'compounding' must be 'daily', 'monthly', or 'annually'.")
        return {
            "daily_saving": float(daily_saving),
            "years": int(years),
            "annual_rate": float(annual_rate),
            "compounding": compounding,
        }

    def _future_value_array(self, daily_saving: float, years: int, annual_rate: float, compounding: str) -> tuple[np.ndarray, np.ndarray]:
        """Compute contributed and total balance at each year 0..years using NumPy."""
        year_arr = np.arange(0, years + 1, dtype=np.float64)
        contributed = daily_saving * 365.0 * year_arr
        r = annual_rate / 100.0

        if r == 0.0:
            return contributed, contributed.copy()

        freq_map = {"daily": 365.0, "monthly": 12.0, "annually": 1.0}
        m = freq_map[compounding]
        periodic_deposit = (daily_saving * 365.0) / m
        periodic_rate = r / m
        periods = m * year_arr
        total = periodic_deposit * (np.power(1.0 + periodic_rate, periods) - 1.0) / periodic_rate
        total[0] = 0.0
        return contributed, total

    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        daily_saving = params["daily_saving"]
        years = params["years"]
        annual_rate = params["annual_rate"]
        compounding = params["compounding"]

        contributed, total = self._future_value_array(daily_saving, years, annual_rate, compounding)
        interest = np.maximum(0.0, total - contributed)

        final_contributed = round(float(contributed[-1]), 2)
        final_total = round(float(total[-1]), 2)
        final_interest = round(float(interest[-1]), 2)
        growth_pct = round(((final_total - final_contributed) / final_contributed) * 100, 1) if final_contributed > 0 else 0.0
        return_share = round((final_interest / final_total) * 100, 1) if final_total > 0 else 0.0

        timeline = [
            {
                "year": y,
                "label": f"Yr {y}",
                "contributed": round(float(contributed[y]), 2),
                "interest": round(float(interest[y]), 2),
                "total": round(float(total[y]), 2),
            }
            for y in range(years + 1)
        ]

        return {
            "primary_metric": final_total,
            "metrics": [
                {
                    "key": "final_amount",
                    "label": "Final projected amount",
                    "value": final_total,
                    "unit": "₹",
                    "format": "currency_inr",
                    "description": f"Total after {years} {'year' if years == 1 else 'years'} ({compounding} compounding)",
                },
                {
                    "key": "total_contributed",
                    "label": "Total contributed",
                    "value": final_contributed,
                    "unit": "₹",
                    "format": "currency_inr",
                    "description": f"Your cash deposits ({years * 365:,} days × ₹{daily_saving:,.0f})",
                },
                {
                    "key": "estimated_interest",
                    "label": "Estimated interest earned",
                    "value": final_interest,
                    "unit": "₹",
                    "format": "currency_inr",
                    "highlight": "success",
                    "description": f"{return_share:.1f}% of final balance is estimated returns",
                },
                {
                    "key": "effective_growth_pct",
                    "label": "Return on contributions",
                    "value": growth_pct,
                    "unit": "%",
                    "format": "percent",
                    "description": "Total interest divided by total deposits",
                },
            ],
            "summary": {
                "final_amount": final_total,
                "total_contributed": final_contributed,
                "estimated_interest": final_interest,
                "effective_growth_pct": growth_pct,
                "return_share_pct": return_share,
                "compounding": compounding,
            },
            "timeline": timeline,
            "breakdown": [
                {"name": "Principal contributed", "value": final_contributed, "color": "#635BFF"},
                {"name": "Estimated interest", "value": final_interest, "color": "#16A34A"},
            ],
        }

    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        compounding = params.get("compounding", "monthly")
        return {
            "classification": "Illustration",
            "classification_note": (
                "This is a deterministic compound-interest illustration, not a guaranteed bank or investment forecast."
            ),
            "assumptions": [
                "Deposits occur strictly every calendar day (365 days/year, leap years excluded).",
                f"Contributions follow an ordinary annuity convention (deposited at the end of each {compounding} compounding period).",
                f"Interest compounds {compounding} at a constant nominal annual rate of {params.get('annual_rate', 6.5)}%.",
                "All earned interest is reinvested automatically without withdrawals.",
            ],
            "variables_considered": [
                "Daily saving amount (₹)",
                "Saving horizon (years)",
                "Nominal annual interest rate (%)",
                "Compounding frequency (daily, monthly, or annually)",
            ],
            "variables_ignored": [
                "Inflation and real purchasing power erosion",
                "Income tax or TDS on interest earnings",
                "Missed days, emergency withdrawals, or irregular income",
                "Account maintenance fees or changing bank interest rates",
            ],
            "limitations": [
                "A flat interest rate over 10–30 years is unrealistic; rates move with monetary policy and inflation.",
                "In real terms, ₹1,00,000 a decade from now buys less than it does today.",
                "Daily deposits are aggregated into equal periodic deposits when monthly or annual compounding is selected.",
            ],
        }
