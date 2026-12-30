"""Base contract for deterministic simulation modules."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class ParameterDef:
    """Metadata describing a configurable simulation input variable."""

    key: str
    label: str
    type: str  # "number" | "select"
    unit: str
    default: Any
    description: str
    min: float | None = None
    max: float | None = None
    step: float | None = None
    prefix: str = ""
    suffix: str = ""
    options: list[dict[str, str]] = field(default_factory=list)
    sensitivity_eligible: bool = True

    def to_dict(self) -> dict[str, Any]:
        return {
            "key": self.key,
            "label": self.label,
            "type": self.type,
            "unit": self.unit,
            "default": self.default,
            "description": self.description,
            "min": self.min,
            "max": self.max,
            "step": self.step,
            "prefix": self.prefix,
            "suffix": self.suffix,
            "options": self.options,
            "sensitivity_eligible": self.sensitivity_eligible,
        }


@dataclass(frozen=True)
class ChartSeriesDef:
    key: str
    label: str
    color: str
    kind: str = "area"  # "area" | "line" | "bar"
    dashed: bool = False
    stack_id: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "key": self.key,
            "label": self.label,
            "color": self.color,
            "kind": self.kind,
            "dashed": self.dashed,
            "stackId": self.stack_id,
        }


class BaseSimulation(ABC):
    """Abstract base class implemented by every simulation domain module."""

    id: str
    title: str
    short_title: str
    description: str
    category: str
    icon: str
    difficulty: str  # "Beginner" | "Intermediate" | "Advanced"
    model_type: str  # e.g., "compound_interest"
    classification: str  # "Illustration" | "Estimate" | "Forecast"
    is_featured: bool = False
    is_mvp: bool = False
    primary_metric_key: str
    primary_metric_label: str
    primary_metric_unit: str
    timeline_x_key: str = "label"
    timeline_value_key: str = "total"
    formula_summary: str = ""

    @abstractmethod
    def get_parameters(self) -> list[ParameterDef]:
        """Return ordered parameter definitions for UI and validation."""

    @abstractmethod
    def get_chart_series(self) -> list[ChartSeriesDef]:
        """Return chart series metadata for frontend rendering."""

    @abstractmethod
    def validate_inputs(self, raw_inputs: dict[str, Any]) -> dict[str, Any]:
        """Coerce and validate input dictionary, raising ValueError on invalid inputs."""

    @abstractmethod
    def calculate(self, params: dict[str, Any]) -> dict[str, Any]:
        """Run deterministic calculation and return structured metrics and timeline."""

    @abstractmethod
    def get_reality_check(self, params: dict[str, Any]) -> dict[str, Any]:
        """Return explicit assumptions, considered/ignored variables, and limitations."""

    def get_defaults(self) -> dict[str, Any]:
        return {p.key: p.default for p in self.get_parameters()}

    def get_metadata(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "short_title": self.short_title,
            "description": self.description,
            "category": self.category,
            "icon": self.icon,
            "difficulty": self.difficulty,
            "model_type": self.model_type,
            "classification": self.classification,
            "is_featured": self.is_featured,
            "is_mvp": self.is_mvp,
            "primary_metric_key": self.primary_metric_key,
            "primary_metric_label": self.primary_metric_label,
            "primary_metric_unit": self.primary_metric_unit,
            "timeline_x_key": self.timeline_x_key,
            "timeline_value_key": self.timeline_value_key,
            "formula_summary": self.formula_summary,
            "parameters": [p.to_dict() for p in self.get_parameters()],
            "baseline_parameters": self.get_defaults(),
            "chart_series": [s.to_dict() for s in self.get_chart_series()],
            "reality_check": self.get_reality_check(self.get_defaults()),
        }

    def _validate_numeric(
        self,
        raw: dict[str, Any],
        key: str,
        default: float,
        min_val: float,
        max_val: float,
        as_int: bool = False,
    ) -> int | float:
        value = raw.get(key, default)
        if value is None or isinstance(value, bool):
            raise ValueError(f"Parameter '{key}' must be a valid number.")
        try:
            num = float(value)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"Parameter '{key}' must be numeric.") from exc
        if num != num:  # NaN check
            raise ValueError(f"Parameter '{key}' cannot be NaN.")
        if num < min_val or num > max_val:
            raise ValueError(f"Parameter '{key}' must be between {min_val} and {max_val}.")
        return int(round(num)) if as_int else round(num, 4)
