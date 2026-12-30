"""Dynamic Model Registry managing model schemas, versions, and DB synchronization."""

from typing import Any
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.entities import ModelDependency, ModelParameter, ModelVersion, Simulation
from app.services.dependency_engine import get_model_graph_mapping
from app.services.simulation_engine import simulation_engine


def get_model_descriptor(model_id: str) -> dict[str, Any]:
    sim = simulation_engine.get_simulation(model_id)
    meta = sim.get_metadata()
    settings = get_settings()
    rc = meta["reality_check"]

    input_schema = {
        "type": "object",
        "properties": {
            p["key"]: {
                "type": "number" if p["type"] == "number" else "string",
                "minimum": p["min"],
                "maximum": p["max"],
                "default": p["default"],
                "unit": p["unit"],
                "description": p["description"],
            }
            for p in meta["parameters"]
        },
        "required": [p["key"] for p in meta["parameters"]],
    }

    output_schema = {
        "primary_metric": meta["primary_metric_key"],
        "label": meta["primary_metric_label"],
        "unit": meta["primary_metric_unit"],
        "supports_timeline": True,
        "supports_sensitivity": True,
        "supports_reverse_solver": True,
        "supports_monte_carlo": True,
    }

    return {
        "model_id": meta["id"],
        "name": meta["short_title"],
        "title": meta["title"],
        "description": meta["description"],
        "domain": meta["category"],
        "model_type": meta["model_type"],
        "version": settings.engine_version,
        "classification": meta["classification"],
        "difficulty": meta["difficulty"],
        "formula_summary": meta["formula_summary"],
        "input_schema": input_schema,
        "output_schema": output_schema,
        "parameters": meta["parameters"],
        "assumptions": rc["assumptions"],
        "limitations": rc["limitations"],
    }


def list_registered_models(domain: str | None = None) -> list[dict[str, Any]]:
    sims = simulation_engine.list_simulations(category=domain)
    return [get_model_descriptor(s["id"]) for s in sims]


def sync_registry_to_db(db: Session) -> None:
    """Persist immutable model_versions, model_parameters, and model_dependencies rows."""
    settings = get_settings()
    version_tag = settings.engine_version

    for s_meta in simulation_engine.list_simulations():
        sim_id = s_meta["id"]
        sim_row = db.get(Simulation, sim_id)
        if sim_row is None:
            sim_row = Simulation(
                id=sim_id,
                title=s_meta["title"],
                description=s_meta["description"],
                category=s_meta["category"],
                model_type=s_meta["model_type"],
                model_version=version_tag,
                difficulty=s_meta["difficulty"],
            )
            db.add(sim_row)
            db.flush()

        mv = db.scalar(
            select(ModelVersion).where(
                ModelVersion.simulation_id == sim_id,
                ModelVersion.version == version_tag,
            )
        )
        if mv is None:
            rc = s_meta["reality_check"]
            mv = ModelVersion(
                simulation_id=sim_id,
                version=version_tag,
                formula_summary=s_meta.get("formula_summary", ""),
                assumptions=rc.get("assumptions", []),
                limitations=rc.get("limitations", []),
                is_published=True,
            )
            db.add(mv)
            db.flush()

            for p in s_meta["parameters"]:
                db.add(
                    ModelParameter(
                        model_version_id=mv.id,
                        key=p["key"],
                        label=p["label"],
                        param_type=p["type"],
                        unit=p["unit"],
                        default_value={"value": p["default"]},
                        min_value=p["min"],
                        max_value=p["max"],
                        step_value=p["step"],
                    )
                )

            try:
                g = get_model_graph_mapping(sim_id)
                for e in g["edges"]:
                    db.add(
                        ModelDependency(
                            model_version_id=mv.id,
                            source_node=e["source"],
                            target_node=e["target"],
                            rule_label=e.get("label", ""),
                            evidence_type=e.get("kind", "indirect"),
                        )
                    )
            except Exception:
                pass
    db.commit()
