"""
test_generic_rule_engine.py — Comprehensive Test Suite for Deterministic Rule Engine
=====================================================================================
Tests:
1. Protocol-agnostic evaluation across all operators
2. Conservative missing-data handling (PASS / FAIL / UNKNOWN)
3. Negation-aware clinical condition parsing (no false positives on 'no history of stroke')
4. Evaluation across synthetic benchmark cohort (evals/synthetic_eval_patients.json)
"""

import json
from pathlib import Path
import pytest
from backend.app.services.eligibility_service import EligibilityRuleEngine
from backend.app.services.clinical_trials_gov_service import ClinicalTrialsGovService
from backend.app.services.canonical_criteria import StructuredCriterion, normalize_patient

EVALS_FILE = Path(__file__).resolve().parents[1] / "evals" / "synthetic_eval_patients.json"


# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------
@pytest.fixture(scope="module")
def gov_service():
    return ClinicalTrialsGovService()


@pytest.fixture(scope="module")
def eval_cases():
    with open(EVALS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


# --------------------------------------------------------------------------
# Unit Tests for Individual Operators
# --------------------------------------------------------------------------
def test_operator_between():
    crit = StructuredCriterion(
        criterion_id="T-BETWEEN",
        type="inclusion",
        field="age",
        operator="between",
        value=[18.0, 75.0],
        description="Age between 18 and 75"
    )
    engine = EligibilityRuleEngine({"structured_criteria": [crit.model_dump()]})

    # Exact lower boundary
    assert engine.evaluate_patient({"age": 18.0})["eligibility_status"] == "POTENTIALLY_ELIGIBLE"
    # Exact upper boundary
    assert engine.evaluate_patient({"age": 75.0})["eligibility_status"] == "POTENTIALLY_ELIGIBLE"
    # Inside range
    assert engine.evaluate_patient({"age": 45.0})["eligibility_status"] == "POTENTIALLY_ELIGIBLE"
    # Below lower boundary
    res_under = engine.evaluate_patient({"age": 17.9})
    assert res_under["eligibility_status"] == "INELIGIBLE"
    assert res_under["failed"] == 1
    # Above upper boundary
    res_over = engine.evaluate_patient({"age": 75.1})
    assert res_over["eligibility_status"] == "INELIGIBLE"
    assert res_over["failed"] == 1
    # Missing value
    res_missing = engine.evaluate_patient({"age": None})
    assert res_missing["eligibility_status"] == "NEEDS_REVIEW"
    assert res_missing["unknown"] == 1


def test_operator_greater_than_or_equal():
    crit = StructuredCriterion(
        criterion_id="T-GE",
        type="inclusion",
        field="egfr",
        operator="greater_than_or_equal",
        value=60.0,
        description="eGFR >= 60"
    )
    engine = EligibilityRuleEngine({"structured_criteria": [crit.model_dump()]})
    assert engine.evaluate_patient({"egfr": 60.0})["eligibility_status"] == "POTENTIALLY_ELIGIBLE"
    assert engine.evaluate_patient({"egfr": 59.9})["eligibility_status"] == "INELIGIBLE"
    assert engine.evaluate_patient({"egfr": None})["eligibility_status"] == "NEEDS_REVIEW"


def test_operator_less_than():
    crit = StructuredCriterion(
        criterion_id="T-LT",
        type="inclusion",
        field="fasting_glucose",
        operator="less_than",
        value=270.0,
        description="FPG < 270"
    )
    engine = EligibilityRuleEngine({"structured_criteria": [crit.model_dump()]})
    assert engine.evaluate_patient({"fasting_glucose": 269.9})["eligibility_status"] == "POTENTIALLY_ELIGIBLE"
    assert engine.evaluate_patient({"fasting_glucose": 270.0})["eligibility_status"] == "INELIGIBLE"


def test_operator_is_true():
    crit = StructuredCriterion(
        criterion_id="T-BOOL",
        type="inclusion",
        field="consent",
        operator="is_true",
        value=True,
        description="Consent provided"
    )
    engine = EligibilityRuleEngine({"structured_criteria": [crit.model_dump()]})
    assert engine.evaluate_patient({"Consent_for_Trial": "Yes"})["eligibility_status"] == "POTENTIALLY_ELIGIBLE"
    assert engine.evaluate_patient({"Consent_for_Trial": "No"})["eligibility_status"] == "INELIGIBLE"
    assert engine.evaluate_patient({"Consent_for_Trial": None})["eligibility_status"] == "NEEDS_REVIEW"


# --------------------------------------------------------------------------
# Negation Handling Tests (Ensuring No False Positive Substring Matches)
# --------------------------------------------------------------------------
def test_negation_awareness_stroke():
    norm_neg = normalize_patient({
        "Other_Medical_Conditions": "Patient denies any history of stroke; mild hypertension"
    })
    assert norm_neg["history_of_stroke"] is False

    norm_pos = normalize_patient({
        "Other_Medical_Conditions": "History of acute ischemic stroke in 2021"
    })
    assert norm_pos["history_of_stroke"] is True


def test_negation_awareness_pancreatitis():
    norm_neg = normalize_patient({
        "Other_Medical_Conditions": "Negative for pancreatitis; no gallbladder issues"
    })
    assert norm_neg["history_of_pancreatitis"] is False

    norm_pos = normalize_patient({
        "Other_Medical_Conditions": "Prior episode of acute pancreatitis"
    })
    assert norm_pos["history_of_pancreatitis"] is True


# --------------------------------------------------------------------------
# Benchmark Cohort Evaluation Against Synthetic Dataset
# --------------------------------------------------------------------------
def test_benchmark_synthetic_cohort(eval_cases, gov_service):
    """
    Evaluates every test case in the synthetic benchmark dataset.
    Verifies that criterion-level counts and final eligibility status match
    the expected ground truth without false positives or negatives.
    """
    for tc in eval_cases:
        trial_id = tc["trial_id"]
        trial_data = gov_service.get_trial(trial_id)
        assert trial_data is not None, f"Trial {trial_id} must be in registry"

        engine = EligibilityRuleEngine(trial_data)
        res = engine.evaluate_patient(tc["patient"])

        # 1. Assert final status
        assert res["eligibility_status"] == tc["expected_status"], (
            f"Test {tc['test_id']} ({tc['description']}): "
            f"Expected {tc['expected_status']}, got {res['eligibility_status']}. "
            f"Failed details: {[c for c in res['criteria_detail'] if c['status'] == 'FAIL']}"
        )

        # 2. Assert failure count
        assert res["failed"] == tc["expected_failures"], (
            f"Test {tc['test_id']}: Expected {tc['expected_failures']} failures, got {res['failed']}"
        )

        # 3. Assert unknown count
        assert res["unknown"] == tc["expected_unknowns"], (
            f"Test {tc['test_id']}: Expected {tc['expected_unknowns']} unknowns, got {res['unknown']}"
        )
