"""
patient_matching_service.py — Generic Patient-Trial Matching & Ranking Engine
=============================================================================
Evaluates cohorts against trial criteria using the generic deterministic
EligibilityRuleEngine.

Guarantees:
- Protocol-agnostic: No disease-specific branching.
- Evaluates every inclusion and exclusion criterion.
- Conservative missing-data handling (PASS / FAIL / UNKNOWN).
- Truthful score naming: "Eligibility Compatibility Score".
- Structured candidate reasoning ("Why this match?").
"""

from typing import List, Dict, Any, Optional
import math
from backend.app.services.eligibility_service import EligibilityRuleEngine


class PatientMatchingService:
    """
    Protocol-agnostic Patient-Trial Matching Engine.
    Uses the deterministic EligibilityRuleEngine for all evaluations.
    """

    def __init__(self, trial_data: Dict[str, Any]):
        if hasattr(trial_data, "model_dump"):
            trial_data = trial_data.model_dump()
        elif hasattr(trial_data, "dict"):
            trial_data = trial_data.dict()

        self.trial_data = trial_data or {}
        self.trial_id = str(self.trial_data.get("trial_id", "")).upper()
        self.condition = str(self.trial_data.get("condition", ""))
        self.rule_engine = EligibilityRuleEngine(self.trial_data)

    def evaluate_patient(self, patient: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generic deterministic evaluation of a patient profile against the trial.
        Delegates 100% to the EligibilityRuleEngine.
        """
        result = self.rule_engine.evaluate_patient(patient)

        # Extract explicit human-readable reasons for non-pass criteria
        reasons = []
        for crit in result.get("criteria_detail", []):
            if crit["status"] == "FAIL":
                reasons.append(f"Failed {crit['type']}: {crit['description']} ({crit.get('evidence', '')})")
            elif crit["status"] == "UNKNOWN" and crit.get("required", True):
                reasons.append(f"Missing data on {crit['type']}: {crit['description']}")

        result["reasons"] = reasons
        result["hard_exclusion"] = result["eligibility_status"] == "INELIGIBLE"
        return result

    def match_and_rank(
        self,
        patients: List[Dict[str, Any]],
        weights: Optional[Dict[str, float]] = None
    ) -> List[Dict[str, Any]]:
        """
        Evaluates and ranks a cohort of candidate volunteers for this trial.
        Ranking hierarchy:
        1. Eligibility tier: POTENTIALLY_ELIGIBLE > NEEDS_REVIEW > INELIGIBLE
        2. Within tier: Compatibility score (percentage of criteria met)
        """
        ranked_candidates = []

        for patient in patients:
            eval_res = self.evaluate_patient(patient)
            status = eval_res["eligibility_status"]
            total_crit = eval_res["criteria_summary"]["total"] or 1
            passed_crit = eval_res["passed"]
            failed_crit = eval_res["failed"]
            unknown_crit = eval_res["unknown"]

            # Compute Rule Compatibility Score (0 - 100)
            # Tier-scaled score so ranking is logically transparent:
            # - Potentially Eligible: 80 - 100
            # - Needs Review: 50 - 79
            # - Ineligible: 0 - 49
            if status == "POTENTIALLY_ELIGIBLE":
                compat_ratio = passed_crit / total_crit
                score = round(80.0 + (compat_ratio * 20.0), 1)
            elif status == "NEEDS_REVIEW":
                compat_ratio = passed_crit / total_crit
                score = round(50.0 + (compat_ratio * 29.0), 1)
            else:
                compat_ratio = max(0.0, (passed_crit - failed_crit) / total_crit)
                score = round(compat_ratio * 45.0, 1)

            # Normalizing demographics and metrics for UI inspection
            p_id = (
                patient.get("Patient_ID")
                or patient.get("patient_id")
                or patient.get("id")
                or "Unknown"
            )

            ranked_candidates.append({
                "patient_id": p_id,
                "trial_id": self.trial_id,
                "eligibility_status": status,
                # Truthful terminology: Eligibility Compatibility Score
                "compatibility_score": score,
                "match_score": score,  # backward compatibility alias
                "score_label": "Rule Compatibility Score",
                "passed": passed_crit,
                "failed": failed_crit,
                "unknown": unknown_crit,
                "manual_review": 1 if status == "NEEDS_REVIEW" else 0,
                "hard_exclusion": eval_res.get("hard_exclusion", False),
                "reasons": eval_res.get("reasons", []),
                "criteria_detail": eval_res.get("criteria_detail", []),
                "criteria_summary": eval_res.get("criteria_summary", {}),
                "demographics": {
                    "age": patient.get("Age") or patient.get("age"),
                    "gender": patient.get("Gender") or patient.get("gender"),
                    "location": patient.get("Location") or patient.get("location", "Standard Site"),
                },
                "clinical_metrics": {
                    "hba1c": patient.get("HbA1c_percent") or patient.get("hba1c"),
                    "fasting_glucose": patient.get("Fasting_Glucose_mg_dL") or patient.get("fasting_glucose"),
                    "egfr": patient.get("eGFR_mL_min_1_73m2") or patient.get("egfr"),
                    "platelets": patient.get("Platelet_Count") or patient.get("platelet_count") or patient.get("Platelets_per_uL"),
                    "temperature": patient.get("Temperature_C") or patient.get("temperature"),
                    "ns1": patient.get("NS1_Antigen") or patient.get("ns1"),
                    "consent": patient.get("Consent_for_Trial") or patient.get("consent"),
                    "pregnancy": patient.get("Pregnancy") or patient.get("pregnant"),
                    "current_medication": patient.get("Current_Medication") or patient.get("medication"),
                    "other_conditions": patient.get("Other_Medical_Conditions") or patient.get("conditions"),
                }
            })

        # Sort by tier hierarchy, then by compatibility score descending
        tier_weight = {
            "POTENTIALLY_ELIGIBLE": 3,
            "NEEDS_REVIEW": 2,
            "INELIGIBLE": 1,
            "NOT_ELIGIBLE": 1,
        }

        ranked_candidates.sort(
            key=lambda c: (
                tier_weight.get(c["eligibility_status"], 0),
                c["compatibility_score"]
            ),
            reverse=True
        )

        return ranked_candidates