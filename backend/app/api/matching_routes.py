from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional, List
import pandas as pd

from backend.app.api.trial_routes import get_trial_details
from backend.app.api.patient_routes import load_patients
from backend.app.services.patient_matching_service import PatientMatchingService

router = APIRouter()


class MatchingRequest(BaseModel):
    trial_id: str = "NCT05502562"
    disease: Optional[str] = None
    weights: Optional[Dict[str, float]] = None
    filters: Optional[Dict[str, Any]] = None


class SimpleMatchResponse(BaseModel):
    best_patient_id: str
    match_score: float
    status: str


@router.post("/run", response_model=Dict[str, Any])
def run_matching(req: MatchingRequest):
    try:
        # 1. Get trial
        trial = get_trial_details(req.trial_id)
        if hasattr(trial, "model_dump"):
            trial_data = trial.model_dump()
        else:
            trial_data = trial.dict()

        if "eligibility" not in trial_data:
            raise HTTPException(
                status_code=500,
                detail="Trial data missing 'eligibility'"
            )

        # 2. Determine disease dataset to load
        disease = req.disease
        if not disease:
            if "NCT04935801" in req.trial_id.upper() or "Dengue" in trial_data.get("condition", ""):
                disease = "dengue"
            else:
                disease = "type2_diabetes"

        df = load_patients(disease=disease)
        if df.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No patient records found for disease '{disease}'"
            )

        # 3. Apply any user-specified interactive filters if provided
        if req.filters:
            f = req.filters
            if "gender" in f and f["gender"] and f["gender"] != "All":
                df = df[df["Gender"].str.lower() == f["gender"].lower()]
            if "min_age" in f and f["min_age"] is not None:
                df = df[df["Age"] >= float(f["min_age"])]
            if "max_age" in f and f["max_age"] is not None:
                df = df[df["Age"] <= float(f["min_age"] if f.get("max_age") is None else f["max_age"])]
            if "require_consent" in f and f["require_consent"]:
                df = df[df["Consent_for_Trial"].astype(str).str.lower().isin(["yes", "true", "1"])]

        # 4. Convert DataFrame to patient dictionaries
        patients_list = []
        for _, row in df.iterrows():
            patient = row.to_dict()
            cleaned_patient = {
                key: None if pd.isna(value) else value
                for key, value in patient.items()
            }
            patients_list.append(cleaned_patient)

        # 5. Run matching service
        matching_service = PatientMatchingService(trial_data)
        ranked = matching_service.match_and_rank(patients_list, req.weights)

        if not ranked:
            raise HTTPException(
                status_code=404,
                detail="No patients found matching the criteria"
            )

        best_patient = ranked[0]

        # Calculate cohort eligibility breakdown
        eligible_count = sum(1 for p in ranked if p["eligibility_status"] == "POTENTIALLY_ELIGIBLE")
        review_count = sum(1 for p in ranked if p["eligibility_status"] == "NEEDS_REVIEW")
        ineligible_count = sum(1 for p in ranked if p["eligibility_status"] in ["INELIGIBLE", "NOT_ELIGIBLE"])

        return {
            "trial_id": req.trial_id,
            "disease": disease,
            "total_patients_analyzed": len(patients_list),
            "eligible_count": eligible_count,
            "needs_review_count": review_count,
            "ineligible_count": ineligible_count,
            "best_patient_id": best_patient["patient_id"],
            "match_score": best_patient["match_score"],
            "status": best_patient["eligibility_status"],
            "candidates": ranked
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Matching failed: {type(e).__name__}: {str(e)}"
        )


@router.post("/run_simple", response_model=SimpleMatchResponse)
def run_simple_matching(req: MatchingRequest):
    result = run_matching(req)
    return SimpleMatchResponse(
        best_patient_id=result["best_patient_id"],
        match_score=result["match_score"],
        status=result["status"]
    )