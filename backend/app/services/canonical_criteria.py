"""
canonical_criteria.py — Canonical Criteria Schema & Patient Clinical Normalization
===================================================================================
Defines:
1. StructuredCriterion: The single canonical representation of trial eligibility criteria.
2. Clinical patient normalization layer that extracts structured clinical fields
   from diverse tabular or text records with negation awareness (preventing unsafe
   raw substring matches).
"""

from typing import Any, Dict, List, Literal, Optional, Union
import re
import math
from pydantic import BaseModel, Field


CriterionType = Literal["inclusion", "exclusion"]
EvaluationStatus = Literal["PASS", "FAIL", "UNKNOWN"]
OverallEligibilityStatus = Literal["POTENTIALLY_ELIGIBLE", "NEEDS_REVIEW", "INELIGIBLE"]


class StructuredCriterion(BaseModel):
    """
    Single canonical structured eligibility criterion used by:
    - Deterministic Rule Engine
    - Candidate Explanation System
    - Frontend Inspection UI
    - RAG Document Synthesis
    """
    criterion_id: str
    type: CriterionType  # 'inclusion' or 'exclusion'
    field: str           # normalized patient profile key, e.g. 'age', 'hba1c', 'history_of_pancreatitis'
    operator: str        # 'equals', 'not_equals', 'greater_than', 'less_than', 'greater_than_or_equal',
                         # 'less_than_or_equal', 'between', 'contains', 'not_contains', 'in', 'not_in',
                         # 'is_true', 'is_false'
    value: Any           # Target value (number, list [min, max], bool, or string)
    unit: Optional[str] = None
    description: str     # Clinical description
    required: bool = True


class CriterionEvaluationResult(BaseModel):
    criterion_id: str
    type: CriterionType
    field: str
    description: str
    status: EvaluationStatus
    patient_value: Any
    expected_value: Any
    operator: str
    evidence: str
    required: bool = True


def _safe_float(val: Any) -> Optional[float]:
    if val is None:
        return None
    try:
        text = str(val).strip().replace("%", "").replace(",", "")
        if text.lower() in ["", "nan", "none", "unknown", "null", "n/a"]:
            return None
        f = float(text)
        return None if math.isnan(f) else f
    except (ValueError, TypeError):
        return None


def _is_negated(text: str, term: str) -> bool:
    """
    Detects if a term is explicitly negated in free-text clinical notes.
    Prevents false positives on 'no history of stroke' or 'negative for pancreatitis'.
    """
    clean_text = text.lower()
    clean_term = term.lower()
    if clean_term not in clean_text:
        return False

    negation_patterns = [
        rf"\b(no|not|denies|denied|without|negative for|free of|absence of|never had|no history of)\s+([a-z0-9_\-\s]{{0,30}}\s+)?{re.escape(clean_term)}\b",
        rf"\b{re.escape(clean_term)}\s*:\s*(no|none|negative|nil|false|absent)\b",
    ]
    for pattern in negation_patterns:
        if re.search(pattern, clean_text):
            return True
    return False


def _has_positive_finding(text: str, term: str) -> Optional[bool]:
    """
    Returns:
    - True if term is positively stated (and not negated)
    - False if explicitly negated
    - None if term is not mentioned at all
    """
    clean_text = str(text or "").lower()
    clean_term = str(term or "").lower()
    if clean_term not in clean_text:
        return None
    if _is_negated(clean_text, clean_term):
        return False
    return True


def normalize_patient(raw: Dict[str, Any]) -> Dict[str, Any]:
    """
    Normalizes a patient profile into a standardized schema with typed values.
    Standardizes key variants, parses numbers, and handles clinical conditions with
    negation-aware semantics.
    """
    norm: Dict[str, Any] = {}

    # Store patient ID
    norm["patient_id"] = (
        raw.get("Patient_ID")
        or raw.get("patient_id")
        or raw.get("id")
        or raw.get("ID")
        or "Unknown"
    )

    # 1. Demographics
    norm["age"] = _safe_float(
        raw.get("Age") if raw.get("Age") is not None else raw.get("age")
    )
    gender_raw = str(raw.get("Gender") or raw.get("gender") or "").strip().lower()
    if gender_raw in ["female", "f"]:
        norm["gender"] = "Female"
    elif gender_raw in ["male", "m"]:
        norm["gender"] = "Male"
    else:
        norm["gender"] = None

    # 2. Key Biomarkers & Vitals
    norm["hba1c"] = _safe_float(
        raw.get("HbA1c_percent") if raw.get("HbA1c_percent") is not None
        else raw.get("hba1c") if raw.get("hba1c") is not None
        else raw.get("HbA1c")
    )
    norm["fasting_glucose"] = _safe_float(
        raw.get("Fasting_Glucose_mg_dL") if raw.get("Fasting_Glucose_mg_dL") is not None
        else raw.get("fasting_glucose") if raw.get("fasting_glucose") is not None
        else raw.get("Fasting_Glucose")
    )
    norm["egfr"] = _safe_float(
        raw.get("eGFR_mL_min_1_73m2") if raw.get("eGFR_mL_min_1_73m2") is not None
        else raw.get("egfr") if raw.get("egfr") is not None
        else raw.get("eGFR")
    )
    norm["creatinine"] = _safe_float(
        raw.get("Creatinine_mg_dl") or raw.get("creatinine") or raw.get("Creatinine")
    )
    norm["platelet_count"] = _safe_float(
        raw.get("Platelet_Count") or raw.get("platelet_count") or raw.get("platelets")
    )
    norm["wbc_count"] = _safe_float(
        raw.get("WBC_Count") or raw.get("wbc_count") or raw.get("wbc")
    )
    norm["hematocrit"] = _safe_float(
        raw.get("Hematocrit_percent") or raw.get("hematocrit")
    )
    norm["temperature"] = _safe_float(
        raw.get("Temperature_C") or raw.get("temperature")
    )
    norm["fever_duration_days"] = _safe_float(
        raw.get("Fever_Duration_Days") or raw.get("fever_duration_days") or raw.get("Duration_Fever_Days")
    )
    norm["bmi"] = _safe_float(raw.get("BMI") or raw.get("bmi"))
    norm["weight"] = _safe_float(raw.get("Weight_kg") or raw.get("weight"))

    # 3. Trial Consent
    consent_val = raw.get("Consent_for_Trial")
    if consent_val is None:
        consent_val = raw.get("consent")
    if consent_val is not None:
        norm["consent"] = str(consent_val).strip().lower() in ["yes", "y", "true", "1"]
    else:
        norm["consent"] = None

    # 4. Pregnancy / Lactation
    preg_val = raw.get("Pregnancy")
    if preg_val is None:
        preg_val = raw.get("pregnant")
    if preg_val is not None:
        norm["pregnant"] = str(preg_val).strip().lower() in ["yes", "y", "true", "pregnant", "1"]
    else:
        norm["pregnant"] = False if norm.get("gender") == "Male" else None

    # 5. Conditions & Diagnoses
    cond_text = " ".join(filter(None, [
        str(raw.get("Condition") or ""),
        str(raw.get("Diabetes_Type") or ""),
        str(raw.get("Other_Medical_Conditions") or ""),
        str(raw.get("Medical_History") or ""),
        str(raw.get("Diagnosis") or ""),
        str(raw.get("Symptoms") or ""),
    ])).lower()

    # Type 2 Diabetes
    t2d_pos = _has_positive_finding(cond_text, "type 2") or _has_positive_finding(cond_text, "t2dm") or _has_positive_finding(cond_text, "type ii")
    norm["has_type_2_diabetes"] = t2d_pos if t2d_pos is not None else ("diabetes" in cond_text and "type 1" not in cond_text)

    # Type 1 Diabetes
    t1d_pos = _has_positive_finding(cond_text, "type 1") or _has_positive_finding(cond_text, "t1dm") or _has_positive_finding(cond_text, "type i")
    norm["has_type_1_diabetes"] = bool(t1d_pos) if t1d_pos is not None else False

    # Dengue infection
    dengue_pos = _has_positive_finding(cond_text, "dengue")
    ns1_raw = str(raw.get("NS1_Antigen") or raw.get("ns1") or "").strip().lower()
    igm_raw = str(raw.get("Dengue_IgM") or raw.get("igm") or "").strip().lower()
    ns1_pos = ns1_raw in ["positive", "pos", "1", "true"]
    igm_pos = igm_raw in ["positive", "pos", "1", "true"]

    norm["has_dengue_infection"] = (
        bool(dengue_pos)
        or ns1_pos
        or igm_pos
        or (ns1_raw != "" and ns1_raw != "negative")
    )
    norm["ns1_positive"] = ns1_pos
    norm["dengue_igm_positive"] = igm_pos

    # Medical exclusions with explicit negation check
    # Pancreatitis
    panc = _has_positive_finding(cond_text, "pancreatitis")
    norm["history_of_pancreatitis"] = bool(panc) if panc is not None else False

    # Cardiovascular / Heart failure / Stroke
    stroke = _has_positive_finding(cond_text, "stroke")
    hf = _has_positive_finding(cond_text, "heart failure")
    cvd = _has_positive_finding(cond_text, "cardiovascular disease")
    mi = _has_positive_finding(cond_text, "myocardial infarction")
    norm["history_of_stroke"] = bool(stroke) if stroke is not None else False
    norm["history_of_heart_failure"] = bool(hf) if hf is not None else False
    norm["cardiovascular_disease"] = any(x is True for x in [stroke, hf, cvd, mi])

    # Hypersensitivity / Allergy
    allergy = _has_positive_finding(cond_text, "allergy") or _has_positive_finding(cond_text, "hypersensitivity")
    norm["has_drug_hypersensitivity"] = bool(allergy) if allergy is not None else False

    # Severe dengue / shock
    shock = _has_positive_finding(cond_text, "shock") or _has_positive_finding(cond_text, "severe dengue")
    norm["severe_dengue_or_shock"] = bool(shock) if shock is not None else False

    # Hepatic failure
    hepatic = _has_positive_finding(cond_text, "hepatic failure") or _has_positive_finding(cond_text, "liver failure")
    norm["hepatic_failure"] = bool(hepatic) if hepatic is not None else False

    # Medications
    meds_text = str(raw.get("Current_Medication") or "").lower()
    norm["on_metformin"] = _has_positive_finding(meds_text, "metformin") is True
    norm["on_insulin"] = _has_positive_finding(meds_text, "insulin") is True

    # Keep original raw values accessible for fallback/audit
    norm["_raw"] = raw
    return norm
