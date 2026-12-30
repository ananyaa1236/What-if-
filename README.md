# WHAT IF? — Interactive Scenario Simulation Platform

> **Change one thing. Explore what could happen.**

WHAT IF? is a full-stack, multi-domain simulation laboratory where anyone can test hypothetical scenarios, adjust variables interactively, compare up to three outcomes side by side, inspect sensitivity drivers, and read a transparent **Reality Check** behind every calculation.

It strictly separates natural-language parsing from calculation: **AI translates questions into editable structured parameters, and deterministic Python models perform every numerical calculation.**

---

## Tech Stack

- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS, React Router, Recharts, React Flow (`@xyflow/react`), Framer Motion, Lucide React
- **Backend:** Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, NumPy, SciPy, NetworkX, Argon2 + JWT
- **Database:** PostgreSQL-ready SQLAlchemy ORM (`JSONB` on PostgreSQL, portable `JSON` on local SQLite fallback)
- **Caching & Jobs:** Redis caching + Celery worker configuration (with local in-memory TTL cache and `ThreadPoolExecutor` fallback)
- **AI Integration:** Modular provider adapter (`Demo Parser Mode` by default; optional `openai` or `gemini` via server-side environment variables)
- **Testing & Deploy:** Pytest (`21` passing unit/math/integration tests), Dockerfile, Docker Compose, Vercel (`frontend/vercel.json`), Render (`render.yaml`)

---

## Implemented Simulation Models (6 across all 5 domains)

| Domain | Simulation | Model Type | MVP Core |
|---|---|---|---|
| Money & Lifestyle | **What if I saved ₹100 every day?** | Compound interest (daily / monthly / annual ordinary annuity) | Yes |
| Money & Lifestyle | **What if I invested a fixed amount monthly?** | Annuity-due SIP with inflation discounting | — |
| Education & Productivity | **What if I studied one extra hour daily?** | Effective focused time accumulation | Yes |
| Environment | **What if a household reduced plastic usage?** | Single-use plastic mass balance & CO₂e estimate | Yes |
| Cities & Society | **What if more people used public transport?** | Mode-shift fleet & emissions estimate | — |
| Business & Technology | **What if a business changed its product price?** | Constant-elasticity demand & operating profit | — |

---

## Quantum Lab Interactive Upgrades (v1.2)

- **Quantum Lab Visual System:** Deep navy / near-black default theme (`#070B14`, `#0C1220`) with electric violet (`#7C5CFF`/`#635BFF`) and cyan (`#22D3EE`) accents, subtle grid canvas, and persistent light/dark mode toggle. Respects `prefers-reduced-motion` globally via `<MotionConfig reducedMotion="user">` and canvas motion guards.
- **WHAT IF Universe (Homepage):** Interactive React Flow constellation connecting all 6 simulations, the Petrol Ripple DAG, and the Decision Arena with zoom/pan, animated connections, and instant node entry.
- **Subtle Particle Field:** Lightweight HTML5 Canvas particle network on the homepage hero (auto-reduced on mobile and paused when reduced motion is enabled).
- **Reality Split Screen (`/compare`):** Two-sided draggable vertical divider comparing two synchronized scenarios with Play/Pause/Reset timeline scrubbing.
- **Live Equation & Impact Spotlight (`/simulations/:id`):** Real-time mathematical formula substitution and animated headline delta highlight powered by deterministic outputs.
- **Time Travel Slider & Rotary Dials (`/simulations/:id`):** Horizontal scrubber with Play/Pause/Reset through any simulation timeline, plus toggleable pointer-drag / keyboard-accessible **Dials** mode alongside sliders.
- **Sequential Ripple Effect Wave (`/lab`):** `Pulse Ripple Wave` button and automatic wave propagation lighting up nodes `L0 → L1 → L2 → L3 → L4` with an interactive propagation sequence bar.
- **Scenario DNA (`/experiments`):** Deterministic SVG fingerprint generated from each experiment's model ID, version, and input parameters, with side-by-side **Compare DNA** inspection.
- **Decision Arena Challenge Modes (`/arena`):** Three live Pass/Open challenge goals (*Zero-Neglect Mayor*, *Water & Learning Priority*, *Green Transition Push*).
- **Random What If:** Available from the Navbar and Homepage to launch curated intriguing scenarios directly.

## Advanced Simulation Lab Features (v1.1)

- **Butterfly Effect Engine & Domino Effect Map (`/lab`):** Interactive **React Flow** causal dependency graphs (`Petrol Price Ripple Effect`, `Study Habit Cascade`, `Community Plastic Reduction Map`) validated as cycle-free DAGs via topological sort. Click any node to inspect its mathematical rule, evidence tag, and highlight downstream effects.
- **Alternate Timelines (`Workspace → Alternate Timelines`):** Generates Optimistic, Conservative, and Pessimistic assumption branches with milestone checkpoints (`1 month`, `6 months`, `1 year`, `5 years` for daily savings).
- **Reverse Simulation (`Workspace → Reverse Solver`):** Solves backward algebraically (or numerically for price elasticity) from a desired goal and timeframe — e.g., *"Save ₹1,00,000 in 2 years → ₹128.48/day"* — with achievability check and one-click slider apply.
- **Uncertainty Explorer (`Workspace → Uncertainty`):** Vectorized **NumPy Monte Carlo** simulations (500–10,000 iterations) supporting Triangular, Normal (clipped), and Uniform distributions, displaying Min, P10, Median (P50), P90, Max, and probability histogram.
- **Tornado Sensitivity Analysis (`Workspace → Sensitivity`):** One-at-a-time ±20% signed tornado chart and ranked driver breakdown.
- **Decision Arena (`/arena`):** Fixed ₹10,00,000 small-town budget simulator enforcing zero overspending, concave diminishing-returns utility models, trade-off warnings, radar chart, and preset strategy comparison.
- **Experiment Replay (`Experiments → Replay`):** Reproduces saved snapshots strictly from recorded inputs, outputs, and `model_version` with Play / Pause / Reset / Speed / Timeline Scrubber controls.
- **AI Scenario Intelligence (`/ai-creator` + `Simplify`):** Missing-variable detection, hidden-consequence suggestions, plain-language Scenario Simplifier, and follow-up experiments — strictly validated through Pydantic with zero invented numbers.
- **Reality Check 2.0:** Evidence-tier ladder (`Mathematical calculation`, `Illustrative scenario`, `Statistical simulation`, `Validated forecast`), model version, reliability scope, and data hints that would improve each model.
- **Global Search (`Ctrl+K` / `⌘K`):** Jump instantly to any simulation, Butterfly Effect graph, Decision Arena, or creator tool.

---

## Project Structure

```text
what-if/
├── docker-compose.yml              # Optional PostgreSQL 16 service
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py                 # FastAPI entrypoint & startup seeding
│       ├── config.py               # Environment config (server-side secrets)
│       ├── database.py             # SQLAlchemy engine & PortableJSON (JSONB)
│       ├── models/entities.py      # User, Simulation, Experiment, ScenarioComparison, AIRequest
│       ├── schemas/                # Pydantic request/response validation
│       ├── simulations/            # Modular deterministic simulation classes
│       │   ├── base.py
│       │   ├── savings.py
│       │   ├── monthly_investment.py
│       │   ├── study_habits.py
│       │   ├── plastic_waste.py
│       │   ├── public_transport.py
│       │   └── business_demand.py
│       ├── services/
│       │   ├── simulation_engine.py    # Registry, diffs & ±20% sensitivity analysis
│       │   ├── comparison_engine.py    # Up to 3-scenario aligned comparison
│       │   ├── ai_scenario_creator.py  # Demo parser + optional OpenAI/Gemini adapter
│       │   └── seed.py
│       └── routers/                # health, simulations, scenarios, experiments
└── frontend/
    ├── .env.example
    ├── vite.config.js              # Proxies /api to http://127.0.0.1:8000 in dev
    └── src/
        ├── App.jsx
        ├── context/ThemeContext.jsx
        ├── lib/                    # api.js, formatters.js, experimentStore.js
        ├── components/             # Navbar, Footer, HeroPreview, ParameterControl, Charts, RealityCheckPanel
        └── pages/                  # Landing, Explore, Workspace, Compare, AICreator, Experiments, About
```

---

## Quick Start (Local Development)

### 1. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # macOS/Linux: cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

- API docs: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

By default, `.env.example` uses `sqlite:///./whatif.db` so the MVP starts cleanly with zero external setup.

### 2. Optional: Use PostgreSQL

```bash
docker compose up -d
```

Then install `psycopg2-binary` (or `psycopg[binary]`) in your backend environment and set in `backend/.env`:

```env
DATABASE_URL=postgresql+psycopg2://whatif:whatif@localhost:5432/whatif
```

All JSON columns automatically use native PostgreSQL `JSONB`.

### 3. Frontend Setup

```bash
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:5173`. Vite proxies all `/api/*` requests to `http://127.0.0.1:8000`.

### 4. Optional: Enable Live AI Scenario Parsing

Edit `backend/.env` (never expose API keys in frontend `.env` files):

```env
AI_PROVIDER=gemini   # or "openai"
AI_API_KEY=your-server-side-api-key
AI_MODEL=            # optional override
```

When left as `AI_PROVIDER=none`, the app transparently runs in **Demo Parser Mode** using deterministic pattern matching and flags unsupported scenarios honestly.

---

## API Endpoints

- `GET /api/health` — service status, DB dialect, AI mode
- `GET /api/simulations` — filter (`category`, `difficulty`), `search`, `sort`
- `GET /api/simulations/{id}` — parameter schema, defaults, chart series, Reality Check
- `POST /api/simulations/{id}/run` — deterministic execution + baseline diff + sensitivity analysis
- `POST /api/scenarios/compare` — side-by-side comparison for 2–3 scenarios
- `POST /api/scenarios/parse` — natural-language question → structured editable config (never fabricates results)
- `GET /api/experiments` — list saved experiments
- `POST /api/experiments` — save experiment (outputs recomputed authoritatively by backend)
- `PATCH /api/experiments/{id}` — rename experiment
- `DELETE /api/experiments/{id}` — delete experiment
- `POST /api/experiments/comparisons` — save comparison set

---

## Important Note

Every result produced by WHAT IF? is labeled as an **Illustration** or **Estimate**. Models omit real-world noise such as taxes, inflation volatility, behavioral feedback, and local emission-factor variation. Do not treat simulation outputs as financial, policy, or academic guarantees.
