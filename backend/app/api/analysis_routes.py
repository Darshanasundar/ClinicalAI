from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional, List
from pathlib import Path
import numpy as np

from backend.app.api.patient_routes import _load_patient, load_patients
from backend.app.services.endpoint_service import EndpointService
from backend.app.services.safety_service import SafetyService
from backend.app.services.ml_service import MLService
from backend.app.services.shap_service import SHAPService
from backend.app.services.trial_outcome_service import TrialOutcomeService
from backend.app.services.trial_parser import TrialParser

router = APIRouter()

endpoint_service = EndpointService()
safety_service = SafetyService()
ml_service = MLService()
shap_service = SHAPService(ml_service)
outcome_service = TrialOutcomeService()
trial_parser = TrialParser()
from backend.app.services.followup_service import followup_service


# ============================================================
# REQUEST SCHEMAS
# ============================================================

class AnalysisRequest(BaseModel):
    patient_id: str
    trial_id: Optional[str] = "NCT05502562"
    followup_overrides: Optional[Dict[str, Any]] = None


class CohortSimulationRequest(BaseModel):
    trial_id: str = "NCT05502562"
    patient_ids: Optional[List[str]] = None
    timepoints: Optional[List[str]] = None
    protocol_type: Optional[str] = "weekly"  # "weekly", "hourly", or "milestones"


# ============================================================
# HELPER: BUILD FOLLOW-UP FOR A PATIENT
# ============================================================

def _build_followup(
    patient: Dict[str, Any],
    overrides: Optional[Dict[str, Any]] = None,
    trial_id: str = "NCT05502562"
) -> Dict[str, Any]:
    followup = {}
    is_dengue = "4935801" in str(trial_id) or "dengue" in str(patient.get("Condition", "")).lower()

    if is_dengue:
        base_plt = float(patient.get("Platelets_per_uL", 60000) or 60000)
        base_temp = float(patient.get("Temperature_C", 38.8) or 38.8)
        base_hct = float(patient.get("Hematocrit_percent", 44.0) or 44.0)
        
        # Simulating Day 7 follow-up response under DENV-01 antiviral
        followup["Platelets_per_uL"] = round(min(220000, base_plt + float(np.random.normal(75000, 15000))))
        followup["Temperature_C"] = round(max(36.6, float(np.random.normal(36.9, 0.2))), 1)
        followup["Hematocrit_percent"] = round(max(37.0, base_hct - float(np.random.normal(4.0, 1.0))), 1)
        followup["Warning_Signs"] = "None"
        followup["adverse_events"] = [{"event": "Mild headache", "severity": "mild", "serious": False}]
    else:
        field_map = {
            "HbA1c_percent": "HbA1c_Followup_percent",
            "Weight_kg": "Weight_Followup_kg",
            "Fasting_Glucose_mg_dL": "Fasting_Glucose_Followup_mg_dL",
            "BMI": "BMI_Followup",
            "BP_Systolic_mmHg": "BP_Systolic_Followup_mmHg",
        }
        for base_field, followup_field in field_map.items():
            if followup_field in patient and patient[followup_field] is not None:
                followup[base_field] = patient[followup_field]
            elif base_field in patient and patient[base_field] is not None:
                val = float(patient[base_field])
                if base_field == "HbA1c_percent":
                    followup[base_field] = round(max(5.8, val - float(np.random.normal(1.35, 0.3))), 2)
                elif base_field == "Weight_kg":
                    followup[base_field] = round(val - float(np.random.normal(4.2, 1.2)), 2)
                elif base_field == "Fasting_Glucose_mg_dL":
                    followup[base_field] = round(max(85, val - float(np.random.normal(28.0, 6.0))), 2)
                elif base_field == "BMI":
                    followup[base_field] = round(val - 1.4, 2)
                elif base_field == "BP_Systolic_mmHg":
                    followup[base_field] = round(val - 4.0, 2)

        followup["adverse_events"] = [{"event": "Mild transient nausea", "severity": "mild", "serious": False}]

    if overrides:
        followup.update(overrides)

    return followup


# ============================================================
# 1. CLINICAL CHANGES (Single Patient)
# ============================================================

@router.post("/clinical-changes", response_model=Dict[str, Any])
def compute_clinical_changes(req: AnalysisRequest):
    patient = _load_patient(req.patient_id)
    followup = _build_followup(patient, req.followup_overrides, req.trial_id or "NCT05502562")

    is_dengue = "4935801" in str(req.trial_id) or "dengue" in str(patient.get("Condition", "")).lower()

    if is_dengue:
        changes = {
            "platelet_change": {
                "baseline": patient.get("Platelets_per_uL"),
                "followup": followup.get("Platelets_per_uL"),
                "change": round((followup.get("Platelets_per_uL", 0) or 0) - (patient.get("Platelets_per_uL", 0) or 0)),
                "unit": "/uL"
            },
            "temperature_change": {
                "baseline": patient.get("Temperature_C"),
                "followup": followup.get("Temperature_C"),
                "change": round((followup.get("Temperature_C", 0) or 0) - (patient.get("Temperature_C", 0) or 0), 1),
                "unit": "°C"
            },
            "hematocrit_change": {
                "baseline": patient.get("Hematocrit_percent"),
                "followup": followup.get("Hematocrit_percent"),
                "change": round((followup.get("Hematocrit_percent", 0) or 0) - (patient.get("Hematocrit_percent", 0) or 0), 1),
                "unit": "%"
            },
            "source": "deterministic clinical tracker"
        }
    else:
        def calc(field, unit):
            b = patient.get(field)
            f = followup.get(field)
            if b is not None and f is not None:
                return {"baseline": float(b), "followup": float(f), "change": round(float(f) - float(b), 2), "unit": unit}
            return {"baseline": None, "followup": None, "change": None, "unit": unit}

        changes = {
            "hba1c_change": calc("HbA1c_percent", "%"),
            "weight_change": calc("Weight_kg", "kg"),
            "glucose_change": calc("Fasting_Glucose_mg_dL", "mg/dL"),
            "bmi_change": calc("BMI", "kg/m2"),
            "bp_systolic_change": calc("BP_Systolic_mmHg", "mmHg"),
            "source": "deterministic clinical tracker"
        }

    return {
        "patient_id": req.patient_id,
        "trial_id": req.trial_id,
        "baseline": patient,
        "followup": followup,
        "changes": changes
    }


# ============================================================
# 2. ENDPOINTS (Single Patient)
# ============================================================

@router.post("/endpoints", response_model=Dict[str, Any])
def evaluate_patient_endpoints(req: AnalysisRequest):
    patient = _load_patient(req.patient_id)
    followup = _build_followup(patient, req.followup_overrides, req.trial_id or "NCT05502562")
    return endpoint_service.evaluate_endpoints(patient, followup, req.trial_id or "NCT05502562")


# ============================================================
# 3. SAFETY
# ============================================================

@router.post("/safety", response_model=Dict[str, Any])
def evaluate_patient_safety(req: AnalysisRequest):
    patient = _load_patient(req.patient_id)
    followup = _build_followup(patient, req.followup_overrides, req.trial_id or "NCT05502562")
    return safety_service.analyze_adverse_events(followup)


# ============================================================
# 4. ML PREDICTION & SHAP
# ============================================================

@router.post("/ml-predict", response_model=Dict[str, Any])
def get_ml_prediction(req: AnalysisRequest):
    patient = _load_patient(req.patient_id)
    return ml_service.predict_patient(patient)


@router.post("/shap-explain", response_model=Dict[str, Any])
def get_shap_explanation(req: AnalysisRequest):
    patient = _load_patient(req.patient_id)
    raw_list = shap_service.explain_patient(patient)
    feat_dict = {item["feature"]: item["contribution"] for item in raw_list}
    return {
        "features": feat_dict,
        "contributions": raw_list
    }


# ============================================================
# 5. COHORT TRIAL SIMULATION & LONGITUDINAL TRAJECTORIES
# ============================================================

@router.post("/simulate-trial", response_model=Dict[str, Any])
def simulate_trial_execution(req: CohortSimulationRequest):
    trial_id = req.trial_id.strip().upper()
    is_dengue = "4935801" in trial_id
    
    # Select patients
    if req.patient_ids:
        patient_ids = req.patient_ids
    else:
        enrolled_pids = followup_service.get_enrolled_patient_ids(trial_id)
        if enrolled_pids:
            patient_ids = enrolled_pids
        else:
            df = load_patients(disease="dengue" if is_dengue else "type2_diabetes")
            patient_ids = df["Patient_ID"].head(10).tolist()

    # Timepoints
    if is_dengue:
        timepoints = ["Baseline (Day 0)", "Day 2", "Day 4", "Day 7", "Day 14"]
    else:
        if req.protocol_type == "hourly":
            timepoints = ["Hour 0", "Hour 4", "Hour 8", "Hour 16", "Hour 24", "Hour 48"]
        else:
            timepoints = ["Baseline", "Week 4", "Week 12", "Week 24", "Week 40"]

    participant_results = []
    cohort_paired_data = []

    for pid in patient_ids:
        try:
            patient = _load_patient(pid)
        except Exception:
            continue

        followup = _build_followup(patient, trial_id=trial_id)
        cohort_paired_data.append({"baseline": patient, "followup": followup})

        # Generate smooth trajectory across timepoints
        trajectory = []
        if is_dengue:
            base_plt = float(patient.get("Platelets_per_uL", 55000) or 55000)
            end_plt = float(followup.get("Platelets_per_uL", 140000))
            base_temp = float(patient.get("Temperature_C", 39.0) or 39.0)
            end_temp = float(followup.get("Temperature_C", 36.8))

            for idx, tp in enumerate(timepoints):
                frac = idx / (len(timepoints) - 1)
                cur_plt = round(base_plt + (end_plt - base_plt) * (frac ** 1.3))
                cur_temp = round(base_temp - (base_temp - end_temp) * (frac ** 0.8), 1)
                trajectory.append({
                    "timepoint": tp,
                    "Platelets": cur_plt,
                    "Temperature": cur_temp
                })

            efficacy_score = round(min(100.0, (end_plt / 100000.0) * 85.0 + 15.0), 1)
        else:
            base_hba1c = float(patient.get("HbA1c_percent", 8.6) or 8.6)
            end_hba1c = float(followup.get("HbA1c_percent", 7.2))
            base_wt = float(patient.get("Weight_kg", 82.0) or 82.0)
            end_wt = float(followup.get("Weight_kg", 78.0))
            base_fpg = float(patient.get("Fasting_Glucose_mg_dL", 160) or 160)
            end_fpg = float(followup.get("Fasting_Glucose_mg_dL", 130))

            for idx, tp in enumerate(timepoints):
                frac = idx / (len(timepoints) - 1)
                cur_hba1c = round(base_hba1c - (base_hba1c - end_hba1c) * frac, 2)
                cur_wt = round(base_wt - (base_wt - end_wt) * frac, 1)
                cur_fpg = round(base_fpg - (base_fpg - end_fpg) * frac, 1)
                trajectory.append({
                    "timepoint": tp,
                    "HbA1c": cur_hba1c,
                    "Weight": cur_wt,
                    "Glucose": cur_fpg
                })

            hba1c_reduction = base_hba1c - end_hba1c
            efficacy_score = round(min(99.0, max(45.0, 70.0 + (hba1c_reduction * 18.0))), 1)

        participant_results.append({
            "patient_id": pid,
            "demographics": {
                "age": patient.get("Age"),
                "gender": patient.get("Gender"),
                "location": patient.get("Location")
            },
            "baseline": patient,
            "followup": followup,
            "trajectory": trajectory,
            "efficacy_score": efficacy_score,
            "adverse_events": followup.get("adverse_events", []),
            "compliance_rate": float(np.random.choice([96, 98, 100, 92, 95]))
        })

    # Sort participants from top matching / highest efficacy to least matching
    participant_results.sort(key=lambda x: x["efficacy_score"], reverse=True)

    # Evaluate cohort endpoints
    cohort_endpoints = endpoint_service.evaluate_cohort_endpoints(cohort_paired_data, trial_id)

    # Evaluate trial outcome
    trial_outcome = outcome_service.evaluate_outcome(
        cohort_endpoints,
        {"serious_adverse_events_count": 0},
        {"trial_id": trial_id}
    )

    return {
        "trial_id": trial_id,
        "protocol_type": req.protocol_type,
        "timepoints": timepoints,
        "total_simulated": len(participant_results),
        "ranked_participants": participant_results,
        "cohort_endpoints": cohort_endpoints,
        "trial_outcome": trial_outcome
    }


# ============================================================
# 6. COHORT ENDPOINTS & TRIAL OUTCOME ADJUDICATION
# ============================================================

@router.post("/cohort-endpoints", response_model=Dict[str, Any])
def get_cohort_endpoint_analysis(req: CohortSimulationRequest):
    sim = simulate_trial_execution(req)
    return {
        "trial_id": req.trial_id,
        "cohort_endpoints": sim["cohort_endpoints"],
        "trial_outcome": sim["trial_outcome"]
    }


# ============================================================
# 7. WHOLE-WEEK DAY-BY-DAY STATISTICAL RISE & FALL ANALYSIS
# ============================================================

@router.get("/day-by-day-stats", response_model=Dict[str, Any])
def get_day_by_day_statistics(trial_id: str = "NCT04935801"):
    """
    Get day-by-day statistical trajectories (Platelet recovery, Temperature defervescence,
    WBC recovery, Hematocrit normalization) across the whole 7-day trial cohort.
    """
    return followup_service.get_weekly_day_by_day_statistics(trial_id)


# ============================================================
# 8. ML DRUG EFFICACY & INDIVIDUAL OUTCOME EVALUATION
# ============================================================

@router.get("/ml-drug-evaluation", response_model=Dict[str, Any])
def get_ml_drug_evaluation(trial_id: str = "NCT04935801"):
    """
    Evaluate overall drug efficacy and individual responder probabilities using ML models,
    paired t-test significance, and key feature drivers.
    """
    return followup_service.get_ml_trial_evaluation(trial_id)