"""Integration tests for Auth, Ownership Isolation, Model Registry, AI Compiler, Caching, and Jobs."""

import time
from uuid import uuid4


def test_health_and_readiness(client):
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.headers.get("X-Request-ID")
    assert h.headers.get("X-Process-Time-Ms")
    r = client.get("/api/health/ready")
    assert r.status_code == 200
    assert r.json()["ready"] is True


def test_model_registry_and_versions_and_graph(client):
    models = client.get("/api/models")
    assert models.status_code == 200
    assert models.json()["total"] == 6

    m = client.get("/api/models/daily-savings")
    assert m.status_code == 200
    assert "input_schema" in m.json()

    v = client.get("/api/models/daily-savings/versions")
    assert v.status_code == 200
    assert len(v.json()["versions"]) >= 1

    g = client.get("/api/models/daily-savings/graph")
    assert g.status_code == 200
    assert g.json()["topology"]["is_dag"] is True


def test_cached_simulation_run(client):
    payload = {
        "model_id": "daily-savings",
        "parameters": {"daily_saving": 123, "years": 7, "annual_rate": 6.25, "compounding": "monthly"},
    }
    first = client.post("/api/simulations/run", json=payload)
    second = client.post("/api/simulations/run", json=payload)
    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["cache_hit"] is True
    assert first.json()["primary_metric"]["value"] == second.json()["primary_metric"]["value"]


def test_auth_and_experiment_ownership_isolation(client):
    email_a = f"alice-{uuid4().hex[:8]}@example.com"
    email_b = f"bob-{uuid4().hex[:8]}@example.com"

    reg_a = client.post("/api/auth/register", json={"name": "Alice", "email": email_a, "password": "strongpassword123"})
    assert reg_a.status_code == 201, reg_a.text
    token_a = reg_a.json()["access_token"]
    hdr_a = {"Authorization": f"Bearer {token_a}"}

    reg_b = client.post("/api/auth/register", json={"name": "Bob", "email": email_b, "password": "strongpassword123"})
    assert reg_b.status_code == 201
    token_b = reg_b.json()["access_token"]
    hdr_b = {"Authorization": f"Bearer {token_b}"}

    # Verify /me
    me = client.get("/api/auth/me", headers=hdr_a)
    assert me.status_code == 200 and me.json()["email"] == email_a

    # Login check
    bad_login = client.post("/api/auth/login", json={"email": email_a, "password": "wrong"})
    assert bad_login.status_code == 401
    ok_login = client.post("/api/auth/login", json={"email": email_a, "password": "strongpassword123"})
    assert ok_login.status_code == 200

    # Alice creates experiment
    created = client.post(
        "/api/experiments",
        headers=hdr_a,
        json={
            "simulation_id": "daily-savings",
            "title": "Alice Private Plan",
            "input_parameters": {"daily_saving": 200, "years": 5, "annual_rate": 6.5, "compounding": "monthly"},
        },
    )
    assert created.status_code == 201
    eid = created.json()["id"]

    # Bob MUST be forbidden from reading or deleting Alice's private experiment
    assert client.get(f"/api/experiments/{eid}", headers=hdr_b).status_code == 403
    assert client.delete(f"/api/experiments/{eid}", headers=hdr_b).status_code == 403
    assert client.get(f"/api/experiments/{eid}").status_code == 403  # Guest forbidden too

    # Alice can inspect versions, duplicate, share, and delete
    vers = client.get(f"/api/experiments/{eid}/versions", headers=hdr_a)
    assert vers.status_code == 200 and len(vers.json()["versions"]) == 1

    dup = client.post(f"/api/experiments/{eid}/duplicate", headers=hdr_a)
    assert dup.status_code == 201
    dup_id = dup.json()["id"]

    share = client.post(f"/api/experiments/{eid}/share", headers=hdr_a)
    assert share.status_code == 201
    token = share.json()["share_token"]
    shared_view = client.get(f"/api/experiments/shared/{token}")
    assert shared_view.status_code == 200 and shared_view.json()["title"] == "Alice Private Plan"

    # Cleanup
    assert client.delete(f"/api/experiments/{dup_id}", headers=hdr_a).status_code == 204
    assert client.delete(f"/api/experiments/{eid}", headers=hdr_a).status_code == 204
    assert client.post("/api/auth/logout", headers=hdr_a).status_code == 200


def test_ai_compiler_endpoints(client):
    p = client.post("/api/ai/parse-scenario", json={"prompt": "What if I save ₹200 every day for 3 years?"})
    assert p.status_code == 200
    assert p.json()["status"] == "parsed" and p.json()["simulation_id"] == "daily-savings"

    s = client.post("/api/ai/suggest-model", json={"prompt": "What if a city reduced private vehicles by 20%?"})
    assert s.status_code == 200 and s.json()["recommended_model_id"] == "public-transport"

    f = client.post("/api/ai/suggest-followups", json={"prompt": "What if I studied 60 minutes daily?"})
    assert f.status_code == 200 and len(f.json()["follow_up_experiments"]) >= 1


def test_background_job_lifecycle(client):
    sub = client.post(
        "/api/jobs",
        json={
            "job_type": "monte_carlo",
            "payload": {
                "simulation_id": "daily-savings",
                "parameters": {"daily_saving": 100, "years": 5, "annual_rate": 6.5, "compounding": "monthly"},
                "variable_key": "annual_rate",
                "min_value": 4,
                "max_value": 9,
                "iterations": 1000,
                "seed": 7,
            },
        },
    )
    assert sub.status_code == 202
    job_id = sub.json()["job_id"]

    status = "queued"
    for _ in range(30):
        st = client.get(f"/api/jobs/{job_id}").json()
        status = st["status"]
        if status in {"completed", "failed"}:
            break
        time.sleep(0.1)

    assert status == "completed"
    res = client.get(f"/api/jobs/{job_id}/result").json()
    assert res["result"]["iterations"] == 1000


def test_sensitivity_heatmap_grid(client):
    resp = client.post(
        "/api/simulations/heatmap",
        json={
            "model_id": "daily-savings",
            "parameters": {"daily_saving": 100, "years": 10, "annual_rate": 6.5, "compounding": "monthly"},
            "x_key": "daily_saving",
            "y_key": "years",
            "steps": 5,
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert len(data["matrix"]) == 5
    assert len(data["matrix"][0]) == 5
    assert data["max_value"] > data["min_value"]
    assert "causation" in data["causation_note"].lower()
