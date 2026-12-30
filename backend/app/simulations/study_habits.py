"""Study-Time Accumulation Simulation (Education & Productivity)."""

from typing import Any
import numpy as np

from app.simulations.base import BaseSimulation, ChartSeriesDef, ParameterDef


class StudyHabitsSimulation(BaseSimulation):
    id = "study-time"
    title = "What if I studied one extra hour daily?"
    short_title = "Study-Time Accumulation"
    description = (
        "See how daily focused study sessions compound into hundreds of deep-learning hours, "
        "accounting for weekly cadence and focus efficiency."
    )
    category = "Education & Productivity"
    icon = "book-open"
    difficulty = "Beginner"
    model_type = "time_accumulation"
    classification = "Estimate"
    is_featured = True
    is_mvp = True
    primary_metric_key = "effective_hours"
    primary_metric_label = "Effective Focused Hours"
    primary_metric_unit = "hrs"
    timeline_x_key = "label"
    timeline_value_key = "effective_hours"
    formula_summary = "Effective Hrs = (min/60) · days/wk · weeks · (efficiency/100)"

    def get_parameters(self) -> list[ParameterDef]:
        return [
            ParameterDef(
                key="daily_minutes",
                label="Extra study per day",
                type="number",
                unit="min/day",
                suffix=" min",
                default=60,
                min=15,
                max=240,
                step=15,
                description="Additional time dedicated per scheduled study day.",
            ),
            ParameterDef(
                key="days_per_week",
                label="Study days per week",
                type="number",
                unit="days/wk",
                suffix=" days",
                default=6,
                min=1,
                max=7,
                step=1,
                description="How many days each week you maintain the habit.",
            ),
            ParameterDef(
                key="duration_weeks",
                label="Duration",
                type="number",
                unit="weeks",
                suffix=" wks",
                default=52,
                min=4,
                max=104,
                step=4,
                description="Total span of the study plan (52 weeks = 1 year).",
            ),
            ParameterDef(
                key="focus_efficiency",
                label="Focus efficiency",
                type="number",
                unit="%",
                suffix="%",
                default=80,
                min=40,
                max=100,
                step=5,
                description="Share of scheduled time spent in genuine distraction-free focus.",
            ),
            ParameterDef(
                key="prior_hours",
                label="Prior hours logged",
                type="number",
                unit="hrs",
                suffix=" hrs",
                default=0,
                min=0,
                max=500,
                step=10,
                description="Existing hours already invested in this subject or skill.",
            ),
        ]

    def get_chart_series(self) -> list[ChartSeriesDef]:
        return [
            ChartSeriesDef(key="effective_hours", label="Effective focused hours", color="#635BFF", kind="area"),
            ChartSeriesDef(key="scheduled_hours", label="Total scheduled hours", color="#94A3B8", kind="line", dashed=True),
        ]

    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        return {
            "daily_minutes": float(self._validate_numeric(raw_inputs, "daily_minutes", 60, 15, 240)),
            "days_per_week": int(self._validate_numeric(raw_inputs, "days_per_week", 6, 1, 7, as_int=True)),
            "duration_weeks": int(self._validate_numeric(raw_inputs, "duration_weeks", 52, 4, 104, as_int=True)),
            "focus_efficiency": float(self._validate_numeric(raw_inputs, "focus_efficiency", 80, 40, 100)),
            "prior_hours": float(self._validate_numeric(raw_inputs, "prior_hours", 0, 0, 500)),
        }

    def _stage_label(self, total_hours: float) -> str:
        if total_hours < 20:
            return "Getting started"
        if total_hours < 100:
            return "Foundations"
        if total_hours < 300:
            return "Practical fluency"
        if total_hours < 750:
            return "Strong command"
        return "Deep specialization"

    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        daily_min = params["daily_minutes"]
        days_wk = params["days_per_week"]
        weeks = params["duration_weeks"]
        eff = params["focus_efficiency"] / 100.0
        prior = params["prior_hours"]

        weekly_raw = (daily_min / 60.0) * days_wk
        weekly_eff = weekly_raw * eff

        raw_total = round(weekly_raw * weeks, 1)
        eff_total = round(weekly_eff * weeks, 1)
        cumulative_total = round(prior + eff_total, 1)
        course_equivalents = round(eff_total / 40.0, 1)
        full_workdays = round(eff_total / 8.0, 1)
        stage = self._stage_label(cumulative_total)

        # Sample up to 16 evenly spaced milestones across the duration
        num_points = min(weeks + 1, 17)
        week_points = np.unique(np.round(np.linspace(0, weeks, num_points)).astype(int))
        timeline = [
            {
                "week": int(w),
                "label": f"Wk {int(w)}",
                "scheduled_hours": round(float(prior + weekly_raw * w), 1),
                "effective_hours": round(float(prior + weekly_eff * w), 1),
                "total": round(float(prior + weekly_eff * w), 1),
            }
            for w in week_points
        ]

        return {
            "primary_metric": eff_total,
            "metrics": [
                {
                    "key": "effective_hours",
                    "label": "Effective focused hours",
                    "value": eff_total,
                    "unit": "hrs",
                    "format": "number",
                    "description": f"{weekly_eff:.1f} focused hrs/wk across {weeks} weeks",
                },
                {
                    "key": "scheduled_hours",
                    "label": "Total scheduled hours",
                    "value": raw_total,
                    "unit": "hrs",
                    "format": "number",
                    "description": f"{raw_total - eff_total:.1f} hrs lost to context switching / breaks",
                },
                {
                    "key": "course_equivalents",
                    "label": "40-hour courses equivalent",
                    "value": course_equivalents,
                    "unit": "courses",
                    "format": "number",
                    "highlight": "success",
                    "description": f"≈ {full_workdays:.1f} full 8-hour workdays of deep study",
                },
                {
                    "key": "stage_milestone",
                    "label": "Illustrative milestone",
                    "value": stage,
                    "unit": "",
                    "format": "text",
                    "description": f"Based on {cumulative_total:,.1f} cumulative hours (incl. prior)",
                },
            ],
            "summary": {
                "effective_hours": eff_total,
                "scheduled_hours": raw_total,
                "cumulative_hours": cumulative_total,
                "course_equivalents": course_equivalents,
                "stage_milestone": stage,
            },
            "timeline": timeline,
            "breakdown": [
                {"name": "Focused study", "value": eff_total, "color": "#635BFF"},
                {"name": "Friction / distraction", "value": max(0.0, round(raw_total - eff_total, 1)), "color": "#CBD5E1"},
            ],
        }

    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        return {
            "classification": "Estimate",
            "classification_note": (
                "Measures time input, not guaranteed exam scores or skill mastery. Quality of practice matters as much as duration."
            ),
            "assumptions": [
                "Study schedule remains consistent across all selected weeks without missed holidays or burnout.",
                f"Focus efficiency is held constant at {params.get('focus_efficiency', 80)}% of scheduled time.",
                "One benchmark course equivalent is defined illustratively as 40 focused hours.",
                "Skill-stage labels (Foundations, Practical fluency, etc.) are illustrative bands, not validated assessments.",
            ],
            "variables_considered": [
                "Daily study minutes",
                "Study days per week",
                "Total duration (weeks)",
                "Focus efficiency percentage",
                "Prior hours already logged",
            ],
            "variables_ignored": [
                "Spaced repetition, active recall, vs passive re-reading",
                "Sleep quality, fatigue, and cognitive diminishing returns on long sessions",
                "Prior domain aptitude and quality of learning material",
                "Missed weeks due to exams, travel, or illness",
            ],
            "limitations": [
                "Time accumulation is linear, while real learning follows S-curves and plateaus.",
                "Studying 240 min/day at 100% efficiency is rarely sustainable over a full year.",
            ],
        }
