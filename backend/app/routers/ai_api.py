"""AI Scenario Compiler endpoints (structured JSON only; never executes code or invents results)."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_optional_user
from app.models.entities import AIRequest, User
from app.services.ai_scenario_creator import parse_natural_language_scenario

router = APIRouter(prefix="/api/ai", tags=["AI Scenario Compiler"])


class PromptInput(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=600)


@router.post("/parse-scenario")
async def parse_scenario_v2(
    payload: PromptInput,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    parsed = await parse_natural_language_scenario(payload.prompt)
    try:
        rec = AIRequest(
            user_id=user.id if user else None,
            prompt=payload.prompt,
            generated_configuration=parsed,
            status=parsed.get("status", "unsupported"),
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        parsed["request_id"] = rec.id
    except Exception:
        db.rollback()
    return parsed


@router.post("/suggest-model")
async def suggest_model(payload: PromptInput):
    parsed = await parse_natural_language_scenario(payload.prompt)
    return {
        "status": parsed.get("status"),
        "recommended_model_id": parsed.get("simulation_id"),
        "recommended_domain": parsed.get("domain"),
        "confidence_label": parsed.get("confidence_label"),
        "interpretation": parsed.get("interpretation"),
        "missing_variables": parsed.get("missing_variables", []),
    }


@router.post("/suggest-followups")
async def suggest_followups(payload: PromptInput):
    parsed = await parse_natural_language_scenario(payload.prompt)
    return {
        "simulation_id": parsed.get("simulation_id"),
        "hidden_consequences": parsed.get("hidden_consequences", []),
        "follow_up_experiments": parsed.get("follow_up_experiments", []),
    }
