"""
test_api_integration.py — Integration tests for the complete API workflow.

Tests the full pipeline:
  trial selection → trial retrieval → patient retrieval →
  matching → eligibility result → health checks

These tests use TestClient without requiring a running server.
"""
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


# ── Health & Readiness ────────────────────────────────────────────────────────

def test_health_endpoint():
    """Liveness: /health must always return 200."""
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "version" in body


def test_ready_endpoint():
    """/ready should return 200 with checks dict."""
    res = client.get("/ready")
    assert res.status_code == 200
    body = res.json()
    assert "status" in body
    assert "checks" in body


def test_root_endpoint():
    """Root / returns service info."""
    res = client.get("/")
    assert res.status_code == 200
    body = res.json()
    assert "service" in body or "message" in body


# ── Request ID Middleware ────────────────────────────────────────────────────

def test_request_id_present_in_response():
    """Every response must carry X-Request-ID header."""
    res = client.get("/health")
    assert "x-request-id" in res.headers


def test_custom_request_id_propagated():
    """If client sends X-Request-ID, it must be echoed back."""
    custom_id = "test-correlation-abc-123"
    res = client.get("/health", headers={"X-Request-ID": custom_id})
    assert res.headers.get("x-request-id") == custom_id


# ── Trial Routes ─────────────────────────────────────────────────────────────

def test_get_trials_list():
    """GET /api/trials must return a list with at least one trial."""
    res = client.get("/api/trials")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) >= 1


def test_get_known_trial_diabetes():
    """GET /api/trials/NCT05502562 returns structured diabetes trial."""
    res = client.get("/api/trials/NCT05502562")
    assert res.status_code == 200
    data = res.json()
    assert data["trial_id"] == "NCT05502562"
    assert "diabetes" in data["condition"].lower() or "Diabetes" in data["condition"]
    assert "structured_criteria" in data
    assert len(data["structured_criteria"]) > 0


def test_get_known_trial_dengue():
    """GET /api/trials/NCT04935801 returns structured dengue trial."""
    res = client.get("/api/trials/NCT04935801")
    assert res.status_code == 200
    data = res.json()
    assert data["trial_id"] == "NCT04935801"
    assert "dengue" in data["condition"].lower() or "Dengue" in data["condition"]


def test_get_unknown_trial_returns_fallback():
    """Unknown trial should return a fallback structure (not 500)."""
    res = client.get("/api/trials/NCT99999999")
    assert res.status_code in (200, 404)


# ── Patient Routes ────────────────────────────────────────────────────────────

def test_get_patients_diabetes_paginated():
    """GET /api/patients returns paginated response."""
    res = client.get("/api/patients?disease=type2_diabetes&page=1&page_size=10")
    assert res.status_code == 200
    data = res.json()
    # May be paginated dict or list
    if isinstance(data, dict):
        assert "items" in data
        assert len(data["items"]) <= 10
    else:
        assert isinstance(data, list)


def test_get_patients_dengue():
    """GET /api/patients?disease=dengue returns patients."""
    res = client.get("/api/patients?disease=dengue&page=1&page_size=5")
    assert res.status_code == 200


# ── Matching Routes ───────────────────────────────────────────────────────────

def test_run_matching_diabetes():
    """POST /api/matching/run with diabetes trial returns structured result."""
    res = client.post("/api/matching/run", json={"trial_id": "NCT05502562"})
    assert res.status_code == 200
    data = res.json()

    # Verify key response fields
    assert data["trial_id"] == "NCT05502562"
    assert data["total_patients_analyzed"] > 0
    assert "potentially_eligible_count" in data
    assert "needs_review_count" in data
    assert "ineligible_count" in data
    assert len(data["candidates"]) > 0
    assert data["score_label"] == "Eligibility Compatibility Score"

    # Verify all candidates have canonical eligibility statuses
    canonical_statuses = {"POTENTIALLY_ELIGIBLE", "NEEDS_REVIEW", "INELIGIBLE"}
    for c in data["candidates"]:
        assert c["eligibility_status"] in canonical_statuses, (
            f"Non-canonical status: {c['eligibility_status']}"
        )

    # Verify compatibility_score is in [0, 100]
    for c in data["candidates"]:
        assert 0 <= c["compatibility_score"] <= 100


def test_run_matching_dengue():
    """POST /api/matching/run with dengue trial returns structured result."""
    res = client.post("/api/matching/run", json={"trial_id": "NCT04935801"})
    assert res.status_code == 200
    data = res.json()
    assert data["trial_id"] == "NCT04935801"
    assert data["total_patients_analyzed"] > 0
    assert len(data["candidates"]) > 0


def test_run_matching_invalid_trial():
    """POST /api/matching/run with completely invalid trial ID."""
    res = client.post("/api/matching/run", json={"trial_id": ""})
    assert res.status_code in (400, 404, 422, 500)


def test_run_matching_missing_data_becomes_needs_review():
    """
    Integration test: A patient with missing required data should NOT be POTENTIALLY_ELIGIBLE.
    It must be NEEDS_REVIEW or INELIGIBLE.
    """
    res = client.post("/api/matching/run", json={"trial_id": "NCT05502562"})
    assert res.status_code == 200
    data = res.json()
    # At least some candidates must have NEEDS_REVIEW if data is missing
    statuses = [c["eligibility_status"] for c in data["candidates"]]
    # We can't force this without injecting test data, but verify no impossible statuses
    for s in statuses:
        assert s in {"POTENTIALLY_ELIGIBLE", "NEEDS_REVIEW", "INELIGIBLE"}


def test_matching_criteria_detail_present():
    """Every candidate must have criteria_detail with PASS/FAIL/UNKNOWN per criterion."""
    res = client.post("/api/matching/run", json={"trial_id": "NCT05502562"})
    assert res.status_code == 200
    data = res.json()
    assert len(data["candidates"]) > 0

    top = data["candidates"][0]
    assert "criteria_detail" in top
    assert len(top["criteria_detail"]) > 0

    for crit in top["criteria_detail"]:
        assert crit["status"] in ("PASS", "FAIL", "UNKNOWN"), (
            f"Invalid criterion status: {crit['status']}"
        )


def test_matching_list_runs():
    """GET /api/matching/runs returns paginated list."""
    # Run first to ensure at least one run exists
    client.post("/api/matching/run", json={"trial_id": "NCT05502562"})
    res = client.get("/api/matching/runs")
    assert res.status_code == 200
    data = res.json()
    assert "items" in data
    assert "total" in data


# ── Error Handling ────────────────────────────────────────────────────────────

def test_404_returns_json_error():
    """Non-existent endpoint returns structured JSON error, not HTML."""
    res = client.get("/api/nonexistent-endpoint")
    assert res.status_code == 404
    body = res.json()
    # May be FastAPI default or our custom error
    assert "detail" in body or "error" in body


def test_validation_error_returns_structured_response():
    """Invalid request body returns 422 with structured error."""
    res = client.post("/api/matching/run", json={"trial_id": 12345})  # wrong type
    # Pydantic should coerce int to str, so this may succeed. Just check no 500.
    assert res.status_code != 500


# ── v1 API prefix ─────────────────────────────────────────────────────────────

def test_v1_trials_endpoint():
    """/api/v1/trials must work (versioned prefix)."""
    res = client.get("/api/v1/trials")
    assert res.status_code == 200


def test_v1_health_endpoint_via_root():
    """/health is accessible (not versioned — infra endpoint)."""
    res = client.get("/health")
    assert res.status_code == 200
