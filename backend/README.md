# WHAT IF? v2 — Production Backend

Modular monolith backend built with **FastAPI**, **Pydantic v2**, **SQLAlchemy 2.0**, **Alembic**, **NumPy**, **SciPy**, **NetworkX**, **Argon2 + JWT**, **Redis caching**, and **Celery** background workers.

## Quick Start (Local Development)

```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1      # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

- Swagger Docs: `http://127.0.0.1:8000/docs`
- Health: `http://127.0.0.1:8000/api/health`
- Readiness: `http://127.0.0.1:8000/api/health/ready`

## Production Stack (Docker Compose)

From the repository root:

```bash
docker compose up --build
```

Starts:
- `postgres` (`postgres:16-alpine` on port `5432`)
- `redis` (`redis:7-alpine` on port `6379`)
- `backend` (FastAPI on port `8000`)
- `worker` (Celery worker for heavy background simulations)

### Database Migrations (Alembic)

```bash
cd backend
alembic upgrade head
```

## Running Tests

```bash
cd backend
pytest -v --cov=app
```

## Key API Groups

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Model Registry:** `GET /api/models`, `GET /api/models/{id}`, `GET /api/models/{id}/versions`, `GET /api/models/{id}/graph`
- **Simulations:** `POST /api/simulations/run`, `POST /api/simulations/compare` (up to 5), `POST /api/simulations/reverse` (SciPy `brentq`), `POST /api/simulations/sensitivity`, `POST /api/simulations/monte-carlo`, `POST /api/simulations/propagate` (NetworkX)
- **AI Compiler:** `POST /api/ai/parse-scenario`, `POST /api/ai/suggest-model`, `POST /api/ai/suggest-followups`
- **Experiments:** `POST/GET /api/experiments`, `GET/PATCH/DELETE /api/experiments/{id}`, `POST /api/experiments/{id}/duplicate`, `GET /api/experiments/{id}/versions`, `POST /api/experiments/{id}/share`, `GET /api/experiments/shared/{token}`
- **Background Jobs:** `POST /api/jobs`, `GET /api/jobs/{job_id}`, `GET /api/jobs/{job_id}/result`
- **Legacy v1 routes preserved** for seamless frontend integration (`/api/simulations/{id}/run`, `/api/scenarios/*`, `/api/advanced/*`).

## Local vs Production Fallbacks

When `DATABASE_URL`, `REDIS_URL`, `CELERY_BROKER_URL`, or `AI_API_KEY` are omitted locally:
- **Database:** SQLite fallback with portable `JSON` (automatically `JSONB` on PostgreSQL).
- **Cache:** In-memory TTL cache with identical SHA-256 canonical keys.
- **Jobs:** `ThreadPoolExecutor` updating persistent `background_jobs` rows.
- **AI:** Deterministic Demo Parser Mode (never executes code or invents numerical outputs).
