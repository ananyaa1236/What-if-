"""Pydantic schemas for simulation metadata, runs, comparisons, experiments, and AI parsing."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class SimulationRunRequest(BaseModel):
    parameters: dict[str, Any] = Field(default_factory=dict)
    baseline_parameters: dict[str, Any] | None = None
    include_sensitivity: bool = True


class ComparisonScenarioInput(BaseModel):
    label: str = Field(..., min_length=1, max_length=60)
    color: str | None = None
    parameters: dict[str, Any] = Field(default_factory=dict)


class ScenarioCompareRequest(BaseModel):
    simulation_id: str = Field(..., min_length=1, max_length=64)
    scenarios: list[ComparisonScenarioInput] = Field(..., min_length=2, max_length=5)


class AIParseRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=600)


class ExperimentCreateRequest(BaseModel):
    simulation_id: str = Field(..., min_length=1, max_length=64)
    title: str = Field(..., min_length=1, max_length=200)
    input_parameters: dict[str, Any]
    output_results: dict[str, Any] | None = None
    assumptions: dict[str, Any] | None = None


class ExperimentUpdateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)


class ExperimentResponse(BaseModel):
    id: str
    simulation_id: str
    simulation_title: str | None = None
    simulation_category: str | None = None
    model_version: str = "1.1.0"
    title: str
    input_parameters: dict[str, Any]
    output_results: dict[str, Any]
    assumptions: dict[str, Any]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class SavedComparisonCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    experiment_ids: list[str] = Field(..., min_length=2, max_length=3)
