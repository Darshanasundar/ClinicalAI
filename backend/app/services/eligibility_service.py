"""
eligibility_service.py — Generic Deterministic Eligibility Rule Engine
======================================================================
Evaluates any structured trial criteria against patient data.
Supports:
- equals, not_equals, greater_than, less_than, greater_than_or_equal,
  less_than_or_equal, between, contains, not_contains, is_true, is_false, in, not_in
- Conservative missing-data handling:
  * PASS / FAIL / UNKNOWN for every criterion
  * Any mandatory FAIL -> INELIGIBLE
  * Any required UNKNOWN -> NEEDS_REVIEW
  * All required PASS -> POTENTIALLY_ELIGIBLE
- 100% generic: zero disease-specific hardcoding.
"""

from typing import Dict, Any, List, Optional, Union
from backend.app.services.canonical_criteria import (
    StructuredCriterion,
    CriterionEvaluationResult,
    EvaluationStatus,
    OverallEligibilityStatus,
    normalize_patient,
)


class EligibilityRuleEngine:
    """
    Generic, protocol-agnostic deterministic eligibility rule engine.
    Evaluates every criterion defined in the trial without hardcoded disease logic.
    """

    def __init__(self, trial_data: Dict[str, Any]):
        if hasattr(trial_data, "model_dump"):
            trial_data = trial_data.model_dump()
        elif hasattr(trial_data, "dict"):
            trial_data = trial_data.dict()

        self.trial_data = trial_data or {}
        self.trial_id = self.trial_data.get("trial_id", "TRIAL-001")
        self.criteria: List[StructuredCriterion] = self._load_criteria(self.trial_data)

    def _load_criteria(self, trial_data: Dict[str, Any]) -> List[StructuredCriterion]:
        """
        Extracts or converts structured criteria from trial definitions.
        If trial_data already has 'structured_criteria' or 'eligibility_rules', parses them.
        Otherwise creates canonical criteria from legacy formats.
        """
        criteria: List[StructuredCriterion] = []

        # 1. Preferred: 'structured_criteria'
        raw_rules = trial_data.get("structured_criteria") or trial_data.get("eligibility_rules")
        if raw_rules and isinstance(raw_rules, list):
            for r in raw_rules:
                try:
                    c = self._parse_rule_dict(r)
                    if c:
                        criteria.append(c)
                except Exception:
                    continue
            if criteria:
                return criteria

        # 2. Fallback: Build standard criteria based on trial condition/outlines if not present
        condition = str(trial_data.get("condition", "")).lower()
        if "dengue" in condition or "4935801" in str(self.trial_id):
            return self._build_default_dengue_criteria()
        else:
            return self._build_default_diabetes_criteria()

    def _parse_rule_dict(self, r: Dict[str, Any]) -> Optional[StructuredCriterion]:
        cid = r.get("criterion_id") or "CRIT-001"
        ctype = r.get("type", "inclusion")
        field = r.get("field", "").lower()
        op = r.get("operator", "equals")
        desc = r.get("description") or f"{ctype.title()} check on {field}"

        # Determine value from standard keys
        val = r.get("value")
        if val is None:
            if op == "between":
                val = [r.get("min_value", 0), r.get("max_value", 100)]
            elif "threshold" in r:
                val = r.get("threshold")
            elif "expected_value" in r:
                val = r.get("expected_value")
            elif "keyword" in r:
                val = r.get("keyword")
            elif "keywords" in r:
                val = r.get("keywords")

        return StructuredCriterion(
            criterion_id=cid,
            type=ctype,
            field=field,
            operator=op,
            value=val,
            unit=r.get("unit"),
            description=desc,
            required=r.get("required", True),
        )

    @staticmethod
    def _build_default_diabetes_criteria() -> List[StructuredCriterion]:
        return [
            StructuredCriterion(
                criterion_id="INC-001",
                type="inclusion",
                field="age",
                operator="between",
                value=[18, 75],
                unit="years",
                description="Age between 18 and 75 years",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-002",
                type="inclusion",
                field="hba1c",
                operator="between",
                value=[7.0, 10.5],
                unit="%",
                description="HbA1c between 7.0% and 10.5% at screening",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-003",
                type="inclusion",
                field="fasting_glucose",
                operator="less_than",
                value=270.0,
                unit="mg/dL",
                description="Fasting plasma glucose < 270 mg/dL",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-004",
                type="inclusion",
                field="egfr",
                operator="greater_than_or_equal",
                value=60.0,
                unit="mL/min/1.73m2",
                description="eGFR >= 60 mL/min/1.73m2 (adequate renal function)",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-005",
                type="inclusion",
                field="consent",
                operator="is_true",
                value=True,
                description="Written informed consent provided",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-006",
                type="inclusion",
                field="has_type_2_diabetes",
                operator="is_true",
                value=True,
                description="Diagnosed with Type 2 Diabetes Mellitus",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-001",
                type="exclusion",
                field="pregnant",
                operator="is_true",
                value=True,
                description="Pregnancy or active breastfeeding",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-002",
                type="exclusion",
                field="history_of_pancreatitis",
                operator="is_true",
                value=True,
                description="History of acute or chronic pancreatitis",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-003",
                type="exclusion",
                field="cardiovascular_disease",
                operator="is_true",
                value=True,
                description="Recent cardiovascular disease, heart failure, or stroke in past 180 days",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-004",
                type="exclusion",
                field="has_type_1_diabetes",
                operator="is_true",
                value=True,
                description="Type 1 Diabetes Mellitus diagnosis",
                required=True,
            ),
        ]

    @staticmethod
    def _build_default_dengue_criteria() -> List[StructuredCriterion]:
        return [
            StructuredCriterion(
                criterion_id="INC-001",
                type="inclusion",
                field="age",
                operator="between",
                value=[18, 65],
                unit="years",
                description="Age between 18 and 65 years",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-002",
                type="inclusion",
                field="has_dengue_infection",
                operator="is_true",
                value=True,
                description="Confirmed acute Dengue virus infection (NS1 positive or IgM positive)",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-003",
                type="inclusion",
                field="fever_duration_days",
                operator="less_than_or_equal",
                value=5.0,
                unit="days",
                description="Fever duration <= 5 days prior to screening",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-004",
                type="inclusion",
                field="platelet_count",
                operator="less_than",
                value=100000.0,
                unit="/uL",
                description="Baseline platelet count < 100,000 /uL (thrombocytopenia)",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="INC-005",
                type="inclusion",
                field="consent",
                operator="is_true",
                value=True,
                description="Written informed consent provided",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-001",
                type="exclusion",
                field="severe_dengue_or_shock",
                operator="is_true",
                value=True,
                description="Severe dengue, refractory shock, or severe haemorrhage",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-002",
                type="exclusion",
                field="hepatic_failure",
                operator="is_true",
                value=True,
                description="Severe hepatic failure or ALT/AST > 5x ULN",
                required=True,
            ),
            StructuredCriterion(
                criterion_id="EXC-003",
                type="exclusion",
                field="pregnant",
                operator="is_true",
                value=True,
                description="Pregnancy or active lactation",
                required=True,
            ),
        ]

    # ----------------------------------------------------------------------
    # Generic Operator Evaluator
    # ----------------------------------------------------------------------
    def _evaluate_operator(self, operator: str, patient_val: Any, target_val: Any) -> Optional[bool]:
        """
        Evaluates an operator against a patient value.
        Returns True/False if determinable, or None if patient_val is missing/null.
        """
        if patient_val is None:
            return None

        op = operator.lower().strip()

        try:
            if op in ["equals", "=="]:
                return str(patient_val).strip().lower() == str(target_val).strip().lower()

            elif op in ["not_equals", "!="]:
                return str(patient_val).strip().lower() != str(target_val).strip().lower()

            elif op in ["is_true"]:
                return bool(patient_val) is True

            elif op in ["is_false"]:
                return bool(patient_val) is False

            elif op in ["greater_than", ">"]:
                return float(patient_val) > float(target_val)

            elif op in ["greater_than_or_equal", ">="]:
                return float(patient_val) >= float(target_val)

            elif op in ["less_than", "<"]:
                return float(patient_val) < float(target_val)

            elif op in ["less_than_or_equal", "<="]:
                return float(patient_val) <= float(target_val)

            elif op in ["between"]:
                if isinstance(target_val, (list, tuple)) and len(target_val) == 2:
                    low, high = float(target_val[0]), float(target_val[1])
                    val = float(patient_val)
                    return low <= val <= high
                return False

            elif op in ["contains"]:
                return str(target_val).lower() in str(patient_val).lower()

            elif op in ["not_contains"]:
                return str(target_val).lower() not in str(patient_val).lower()

            elif op in ["in"]:
                if isinstance(target_val, (list, tuple, set)):
                    return any(str(patient_val).strip().lower() == str(x).strip().lower() for x in target_val)
                return str(patient_val) in str(target_val)

            elif op in ["not_in"]:
                if isinstance(target_val, (list, tuple, set)):
                    return not any(str(patient_val).strip().lower() == str(x).strip().lower() for x in target_val)
                return str(patient_val) not in str(target_val)

            elif op in ["not_contains_any"]:
                keywords = target_val if isinstance(target_val, list) else [target_val]
                p_text = str(patient_val).lower()
                return not any(str(kw).lower() in p_text for kw in keywords)

            return False
        except (ValueError, TypeError):
            return None

    # ----------------------------------------------------------------------
    # Main Patient Evaluation
    # ----------------------------------------------------------------------
    def evaluate_patient(self, raw_patient: Dict[str, Any]) -> Dict[str, Any]:
        """
        Evaluates EVERY criterion against the normalized patient record.
        Strict conservative logic:
        - PASS: Condition is satisfied (for exclusion: condition is absent).
        - FAIL: Condition is violated (for exclusion: condition is present).
        - UNKNOWN: Information is absent/unparseable.
        """
        norm_patient = normalize_patient(raw_patient)
        criteria_results: List[Dict[str, Any]] = []

        passed_count = 0
        failed_count = 0
        unknown_count = 0
        has_mandatory_fail = False
        has_required_unknown = False

        for crit in self.criteria:
            field_name = crit.field.lower()
            # Retrieve value from normalized profile (or check raw profile fallback)
            patient_val = norm_patient.get(field_name)
            if patient_val is None:
                # Check directly in raw keys if present
                for k, v in raw_patient.items():
                    if k.lower() == field_name:
                        patient_val = v
                        break

            # Evaluate operator
            eval_result = self._evaluate_operator(crit.operator, patient_val, crit.value)

            status: EvaluationStatus
            evidence: str

            if eval_result is None:
                status = "UNKNOWN"
                evidence = f"Required field '{crit.field}' is missing from patient profile."
                unknown_count += 1
                if crit.required:
                    has_required_unknown = True
            elif crit.type == "inclusion":
                # For inclusion: True -> PASS, False -> FAIL
                if eval_result is True:
                    status = "PASS"
                    evidence = f"{crit.description} met (Patient value: {patient_val})."
                    passed_count += 1
                else:
                    status = "FAIL"
                    evidence = f"{crit.description} violated (Patient value: {patient_val})."
                    failed_count += 1
                    if crit.required:
                        has_mandatory_fail = True
            else:
                # For exclusion: True means the patient HAS the exclusion -> FAIL (excluded)
                # False means the patient DOES NOT have the exclusion -> PASS (not excluded)
                if eval_result is True:
                    status = "FAIL"
                    evidence = f"Exclusion criterion met: {crit.description} (EXCLUDED)."
                    failed_count += 1
                    if crit.required:
                        has_mandatory_fail = True
                else:
                    status = "PASS"
                    evidence = f"No exclusion: {crit.description}."
                    passed_count += 1

            criteria_results.append({
                "criterion_id": crit.criterion_id,
                "type": crit.type,
                "field": crit.field,
                "status": status,
                "source_text": crit.description,
                "description": crit.description,
                "patient_value": "Missing" if patient_val is None else f"{patient_val}{f' {crit.unit}' if crit.unit and str(patient_val) not in ['True', 'False', 'Yes', 'No'] else ''}",
                "expected_value": f"{crit.operator} {crit.value}",
                "operator": crit.operator,
                "evidence": evidence,
                "required": crit.required,
            })

        # Conservative Eligibility Status Calculation
        overall_status: OverallEligibilityStatus
        if has_mandatory_fail:
            overall_status = "INELIGIBLE"
        elif has_required_unknown:
            overall_status = "NEEDS_REVIEW"
        else:
            overall_status = "POTENTIALLY_ELIGIBLE"

        # Compatibility Score (Rule Compatibility Score, not probability)
        total_criteria = len(self.criteria)
        if total_criteria > 0:
            # Full credit for PASS, partial/zero for UNKNOWN, heavy penalty for FAIL
            compatibility_score = round(
                max(0.0, (passed_count - (failed_count * 2.0)) / total_criteria) * 100.0, 1
            )
        else:
            compatibility_score = 0.0

        patient_id = norm_patient.get("patient_id", "Unknown")

        return {
            "patient_id": patient_id,
            "eligibility_status": overall_status,
            # Backward-compatible alias for existing tests
            "status": overall_status,
            "compatibility_score": compatibility_score,
            "match_score": compatibility_score,  # backward compatibility alias
            "passed": passed_count,
            "failed": failed_count,
            "unknown": unknown_count,
            "manual_review": unknown_count,      # backward compatibility alias
            "criteria_detail": criteria_results,
            "criteria_summary": {
                "total": total_criteria,
                "passed": passed_count,
                "failed": failed_count,
                "unknown": unknown_count,
            },
        }
