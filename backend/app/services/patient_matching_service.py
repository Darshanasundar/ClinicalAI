from typing import List, Dict, Any, Optional
import math


class PatientMatchingService:
    """
    Patient-Trial Matching Engine

    Performs:
    1. Eligibility evaluation (Disease & Trial aware)
    2. Hard exclusion priority enforcement
    3. Clinical similarity scoring
    4. Demographic compatibility
    5. Semantic relevance
    6. Data completeness
    7. Final ranking
    """

    def __init__(self, trial_data: Dict[str, Any]):
        if hasattr(trial_data, "model_dump"):
            trial_data = trial_data.model_dump()
        elif hasattr(trial_data, "dict"):
            trial_data = trial_data.dict()

        self.trial_data = trial_data or {}
        self.trial_id = str(self.trial_data.get("trial_id", "NCT05502562")).upper()
        self.condition = str(self.trial_data.get("condition", "")).lower()

    # ---------------------------------------------------------
    # Utility functions
    # ---------------------------------------------------------

    def _safe_float(self, value, default=None):
        try:
            if value is None:
                return default
            if isinstance(value, str):
                value = value.strip()
            number = float(value)
            if math.isnan(number):
                return default
            return number
        except (ValueError, TypeError):
            return default

    def _text(self, value):
        if value is None:
            return ""
        return str(value).strip().lower()

    def _get_value(self, patient, *fields, default=None):
        for field in fields:
            if field in patient:
                value = patient.get(field)
                if value is not None:
                    text = str(value).strip().lower()
                    if text not in ["", "nan", "none", "unknown"]:
                        return value
        return default

    # ---------------------------------------------------------
    # Eligibility Evaluation
    # ---------------------------------------------------------

    def evaluate_patient(self, patient: Dict[str, Any]) -> Dict[str, Any]:
        if "dengue" in self.condition or self.trial_id == "NCT04935801":
            return self._evaluate_dengue(patient)
        return self._evaluate_diabetes(patient)

    def _evaluate_diabetes(self, patient: Dict[str, Any]) -> Dict[str, Any]:
        criteria_detail = []
        passed = 0
        failed = 0
        unknown = 0
        hard_exclusion = False
        reasons = []

        # 1. Age >= 18 and <= 75
        age = self._safe_float(self._get_value(patient, "Age", "age"))
        if age is None:
            status = "UNKNOWN"; unknown += 1
        elif 18 <= age <= 75:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"Age {age} outside 18-75 eligibility window")

        criteria_detail.append({
            "criterion": "Age between 18 and 75 years",
            "type": "inclusion",
            "status": status,
            "patient_value": age
        })

        # 2. Type 2 Diabetes
        diabetes_type = self._text(self._get_value(patient, "Diabetes_Type", "diabetes_type", "Condition"))
        if not diabetes_type:
            status = "UNKNOWN"; unknown += 1
        elif "type 2" in diabetes_type or "type2" in diabetes_type or "t2dm" in diabetes_type:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"Condition '{diabetes_type}' is not Type 2 Diabetes")

        criteria_detail.append({
            "criterion": "Diagnosed with Type 2 Diabetes Mellitus",
            "type": "inclusion",
            "status": status,
            "patient_value": diabetes_type
        })

        # 3. HbA1c 7.0 - 10.5
        hba1c = self._safe_float(self._get_value(patient, "HbA1c_percent", "HbA1c", "HBA1C"))
        if hba1c is None:
            status = "UNKNOWN"; unknown += 1
        elif 7.0 <= hba1c <= 10.5:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"HbA1c {hba1c}% is outside 7.0% - 10.5%")

        criteria_detail.append({
            "criterion": "HbA1c between 7.0% and 10.5%",
            "type": "inclusion",
            "status": status,
            "patient_value": hba1c
        })

        # 4. Fasting glucose < 270
        glucose = self._safe_float(self._get_value(patient, "Fasting_Glucose_mg_dL", "Fasting_Glucose", "Glucose"))
        if glucose is None:
            status = "UNKNOWN"; unknown += 1
        elif glucose < 270:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"Fasting glucose {glucose} mg/dL >= 270 mg/dL")

        criteria_detail.append({
            "criterion": "Fasting plasma glucose < 270 mg/dL",
            "type": "inclusion",
            "status": status,
            "patient_value": glucose
        })

        # 5. eGFR >= 60
        egfr = self._safe_float(self._get_value(patient, "eGFR_mL_min_1_73m2", "eGFR", "EGFR"))
        if egfr is None:
            status = "UNKNOWN"; unknown += 1
        elif egfr >= 60:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            hard_exclusion = True
            reasons.append(f"eGFR {egfr} mL/min indicates severe renal impairment (<60)")

        criteria_detail.append({
            "criterion": "eGFR >= 60 mL/min/1.73m2 (Kidney function)",
            "type": "inclusion",
            "status": status,
            "patient_value": egfr
        })

        # 6. Consent
        consent = self._text(self._get_value(patient, "Consent_for_Trial", "Consent", "Informed_Consent"))
        if consent in ["yes", "true", "1", "consented"]:
            status = "PASS"; passed += 1
        elif consent in ["no", "false", "0", "withdrawn"]:
            status = "FAIL"; failed += 1
            hard_exclusion = True
            reasons.append("Written informed consent not provided")
        else:
            status = "UNKNOWN"; unknown += 1

        criteria_detail.append({
            "criterion": "Written informed consent provided",
            "type": "inclusion",
            "status": status,
            "patient_value": consent
        })

        # Exclusions:
        other_conds = self._text(self._get_value(patient, "Other_Medical_Conditions", "Comorbidities", "allergies"))
        if "pancreatitis" in other_conds:
            status = "FAIL"; failed += 1; hard_exclusion = True
            reasons.append("History of pancreatitis documented")
        else:
            status = "PASS"; passed += 1

        criteria_detail.append({
            "criterion": "No history of pancreatitis",
            "type": "exclusion",
            "status": status,
            "patient_value": other_conds
        })

        # Final Status
        if hard_exclusion:
            eligibility_status = "INELIGIBLE"
        elif failed == 0 and unknown == 0:
            eligibility_status = "POTENTIALLY_ELIGIBLE"
        elif failed <= 1 and unknown <= 2 and consent in ["yes", "true", "1", "consented"]:
            eligibility_status = "NEEDS_REVIEW"
        else:
            eligibility_status = "INELIGIBLE"

        return {
            "eligibility_status": eligibility_status,
            "passed": passed,
            "failed": failed,
            "unknown": unknown,
            "manual_review": 1 if eligibility_status == "NEEDS_REVIEW" else 0,
            "hard_exclusion": hard_exclusion,
            "reasons": reasons,
            "criteria_detail": criteria_detail
        }

    def _evaluate_dengue(self, patient: Dict[str, Any]) -> Dict[str, Any]:
        criteria_detail = []
        passed = 0
        failed = 0
        unknown = 0
        hard_exclusion = False
        reasons = []

        # 1. Age 18 - 65
        age = self._safe_float(self._get_value(patient, "Age", "age"))
        if age is None:
            status = "UNKNOWN"; unknown += 1
        elif 18 <= age <= 65:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"Age {age} outside 18-65 range")

        criteria_detail.append({
            "criterion": "Age between 18 and 65 years",
            "type": "inclusion",
            "status": status,
            "patient_value": age
        })

        # 2. Confirmed Dengue (NS1 or IgM)
        ns1 = self._text(self._get_value(patient, "NS1_Antigen", "ns1"))
        igm = self._text(self._get_value(patient, "IgM_Antibody", "igm"))
        if "pos" in ns1 or "pos" in igm or "yes" in ns1:
            status = "PASS"; passed += 1
        elif "neg" in ns1 and "neg" in igm:
            status = "FAIL"; failed += 1
            hard_exclusion = True
            reasons.append("Negative for acute Dengue NS1/IgM biomarkers")
        else:
            status = "UNKNOWN"; unknown += 1

        criteria_detail.append({
            "criterion": "Confirmed Dengue (NS1 Antigen or IgM Positive)",
            "type": "inclusion",
            "status": status,
            "patient_value": f"NS1: {ns1}, IgM: {igm}"
        })

        # 3. Fever Duration <= 5 days
        fever_days = self._safe_float(self._get_value(patient, "Days_Since_Fever_Onset", "days_fever"))
        if fever_days is None:
            status = "UNKNOWN"; unknown += 1
        elif fever_days <= 5.0:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"Fever duration {fever_days} days > 5 days (120h limit)")

        criteria_detail.append({
            "criterion": "Fever duration <= 5 days prior to screening",
            "type": "inclusion",
            "status": status,
            "patient_value": fever_days
        })

        # 4. Platelets < 100,000 /uL
        plt = self._safe_float(self._get_value(patient, "Platelets_per_uL", "Platelets", "platelet_count"))
        if plt is None:
            status = "UNKNOWN"; unknown += 1
        elif plt < 100000:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            reasons.append(f"Platelet count {plt} /uL >= 100,000 (No thrombocytopenia)")

        criteria_detail.append({
            "criterion": "Platelet count < 100,000 /uL (Thrombocytopenia)",
            "type": "inclusion",
            "status": status,
            "patient_value": plt
        })

        # 5. Consent
        consent = self._text(self._get_value(patient, "Consent_for_Trial", "Consent"))
        if consent in ["yes", "true", "1", "consented"]:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            hard_exclusion = True
            reasons.append("Written informed consent not provided")

        criteria_detail.append({
            "criterion": "Written informed consent provided",
            "type": "inclusion",
            "status": status,
            "patient_value": consent
        })

        # 6. Exclusion: Creatinine <= 2.0
        creat = self._safe_float(self._get_value(patient, "Creatinine_mg_dL", "Creatinine"))
        if creat is None:
            status = "PASS"; passed += 1
        elif creat <= 2.0:
            status = "PASS"; passed += 1
        else:
            status = "FAIL"; failed += 1
            hard_exclusion = True
            reasons.append(f"Serum creatinine {creat} mg/dL > 2.0 (Renal impairment)")

        criteria_detail.append({
            "criterion": "No severe renal impairment (Creatinine <= 2.0 mg/dL)",
            "type": "exclusion",
            "status": status,
            "patient_value": creat
        })

        # 7. Exclusion: Warning signs severe bleeding
        warning = self._text(self._get_value(patient, "Warning_Signs", "warning_signs"))
        if "bleeding" in warning or "shock" in warning or "icu" in warning:
            status = "FAIL"; failed += 1; hard_exclusion = True
            reasons.append("Severe dengue warning sign requiring intensive care")
        else:
            status = "PASS"; passed += 1

        criteria_detail.append({
            "criterion": "No refractory shock or active severe internal hemorrhage",
            "type": "exclusion",
            "status": status,
            "patient_value": warning
        })

        # Final Status
        if hard_exclusion:
            eligibility_status = "INELIGIBLE"
        elif failed == 0 and unknown == 0:
            eligibility_status = "POTENTIALLY_ELIGIBLE"
        elif failed <= 1 and consent in ["yes", "true", "1", "consented"]:
            eligibility_status = "NEEDS_REVIEW"
        else:
            eligibility_status = "INELIGIBLE"

        return {
            "eligibility_status": eligibility_status,
            "passed": passed,
            "failed": failed,
            "unknown": unknown,
            "manual_review": 1 if eligibility_status == "NEEDS_REVIEW" else 0,
            "hard_exclusion": hard_exclusion,
            "reasons": reasons,
            "criteria_detail": criteria_detail
        }

    # ---------------------------------------------------------
    # Match & Rank Engine
    # ---------------------------------------------------------

    def match_and_rank(self, patients: List[Dict[str, Any]], weights: Optional[Dict[str, float]] = None) -> List[Dict[str, Any]]:
        weights = weights or {}
        ranked_patients = []

        for patient in patients:
            elig_res = self.evaluate_patient(patient)
            total_criteria = len(elig_res["criteria_detail"]) or 1
            eligibility_compatibility = elig_res["passed"] / total_criteria

            # Demographic & Clinical Score
            if elig_res["hard_exclusion"]:
                match_score = round(eligibility_compatibility * 45.0, 1)
            elif elig_res["eligibility_status"] == "POTENTIALLY_ELIGIBLE":
                match_score = round(85.0 + (eligibility_compatibility * 15.0), 1)
            elif elig_res["eligibility_status"] == "NEEDS_REVIEW":
                match_score = round(60.0 + (eligibility_compatibility * 20.0), 1)
            else:
                match_score = round(eligibility_compatibility * 50.0, 1)

            ranked_patients.append({
                "patient_id": patient.get("Patient_ID"),
                "disease": patient.get("_disease") or ("Dengue" if "DEN" in str(patient.get("Patient_ID")) else "Type 2 Diabetes"),
                "eligibility_status": elig_res["eligibility_status"],
                "match_score": match_score,
                "passed": elig_res["passed"],
                "failed": elig_res["failed"],
                "unknown": elig_res["unknown"],
                "manual_review": elig_res["manual_review"],
                "reasons": elig_res["reasons"],
                "criteria_detail": elig_res["criteria_detail"],
                "demographics": {
                    "age": patient.get("Age"),
                    "gender": patient.get("Gender"),
                    "location": patient.get("Location")
                },
                "clinical_metrics": {
                    "hba1c": patient.get("HbA1c_percent"),
                    "fasting_glucose": patient.get("Fasting_Glucose_mg_dL"),
                    "weight": patient.get("Weight_kg"),
                    "bmi": patient.get("BMI"),
                    "egfr": patient.get("eGFR_mL_min_1_73m2"),
                    "platelets": patient.get("Platelets_per_uL"),
                    "temperature": patient.get("Temperature_C"),
                    "ns1": patient.get("NS1_Antigen"),
                    "warning_signs": patient.get("Warning_Signs"),
                    "current_medication": patient.get("Current_Medication")
                }
            })

        status_rank = {
            "POTENTIALLY_ELIGIBLE": 3,
            "NEEDS_REVIEW": 2,
            "INELIGIBLE": 1,
            "NOT_ELIGIBLE": 1
        }

        ranked_patients.sort(
            key=lambda item: (
                status_rank.get(item["eligibility_status"], 0),
                item["match_score"]
            ),
            reverse=True
        )

        return ranked_patients