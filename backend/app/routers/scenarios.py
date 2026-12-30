"""AI scenario parsing and multi-scenario comparison endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import AIRequest
from app.schemas import AIParseRequest, ScenarioCompareRequest
from app.services.ai_scenario_creator import parse_natural_language_scenario
from app.services.comparison_engine import compare_scenarios

router = APIRouter(prefix="/api/scenarios", tags=["Scenarios"])


@router.post("/parse")
async def parse_scenario(payload: AIParseRequest, db: Session = Depends(get_db)):
    parsed = await parse_natural_language_scenario(payload.prompt)

    # Persist AI request log cleanly (best-effort audit trail)
    try:
        record = AIRequest(
            prompt=payload.prompt,
            generated_configuration=parsed,
            status=parsed.get("status", "unsupported"),
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        parsed["request_id"] = record.id
    except Exception:
        db.rollback()

    return parsed


@router.post("/compare")
def compare_scenario_set(payload: ScenarioCompareRequest):
    try:
        return compare_scenarios(payload)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
