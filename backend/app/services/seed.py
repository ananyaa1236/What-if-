"""Seed the simulations catalog table on application startup."""

from sqlalchemy.orm import Session

from app.models.entities import Simulation
from app.services.simulation_engine import simulation_engine


def seed_simulations(db: Session) -> None:
    for meta in simulation_engine.list_simulations():
        existing = db.get(Simulation, meta["id"])
        if existing is None:
            db.add(
                Simulation(
                    id=meta["id"],
                    title=meta["title"],
                    description=meta["description"],
                    category=meta["category"],
                    model_type=meta["model_type"],
                    difficulty=meta["difficulty"],
                )
            )
    db.commit()
