from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from pathlib import Path
import pandas as pd
from backend.app.services.trial_parser import TrialParser

router = APIRouter()

PROJECT_ROOT = Path(__file__).resolve().parents[3]
TRIALS_DIR = PROJECT_ROOT
_parser = TrialParser()


# ============================================================
# PYDANTIC SCHEMAS
# ============================================================

class InterventionSchema(BaseModel):
    name: str
    type: str
    mechanism: Optional[str] = None
    doses: Optional[List[str]] = None
    frequency: Optional[str] = None


class EligibilitySchema(BaseModel):
    inclusion: List[str]
    exclusion: List[str]


class TrialSchema(BaseModel):
    trial_id: str
    title: Optional[str] = None
    condition: str
    phase: Optional[str] = "Phase 2/3"
    intervention: InterventionSchema
    eligibility: EligibilitySchema
    outcomes: Dict[str, List[str]]
    study_design: Dict[str, Any]
    timeframes: List[str]


# ============================================================
# GET ALL SUPPORTED TRIALS
# ============================================================

@router.get("/", response_model=List[Dict[str, Any]])
def list_trials():
    """
    List all supported clinical trials across diseases.
    """
    trials = []
    for tid in ["NCT05502562", "NCT04935801"]:
        parsed = _parser.parse(tid)
        trials.append({
            "trial_id": parsed["trial_id"],
            "title": parsed["title"],
            "condition": parsed["condition"],
            "phase": parsed.get("phase", "Phase 3b"),
            "disease": "Type 2 Diabetes" if "Diabetes" in parsed["condition"] else "Dengue",
            "intervention": parsed["intervention"]["name"],
            "timeframes": parsed.get("timeframes", []),
            "enrollment_target": parsed.get("study_design", {}).get("enrollment", 200)
        })
    return trials


# ============================================================
# GET TRIAL DETAILS
# ============================================================

@router.get("/{trial_id}", response_model=TrialSchema)
def get_trial_details(trial_id: str):
    """
    Get structured clinical trial information.
    Example:
        GET /api/trials/NCT05502562
        GET /api/trials/NCT04935801
    """
    normalized_id = trial_id.strip().upper()
    csv_path = TRIALS_DIR / f"{normalized_id}.csv"

    try:
        parsed = _parser.parse(normalized_id, str(csv_path) if csv_path.exists() else None)
        return TrialSchema(
            trial_id=parsed["trial_id"],
            title=parsed.get("title", f"Study {normalized_id}"),
            condition=parsed["condition"],
            phase=parsed.get("phase", "Phase 3b"),
            intervention=InterventionSchema(**parsed["intervention"]),
            eligibility=EligibilitySchema(**parsed["eligibility"]),
            outcomes=parsed["outcomes"],
            study_design=parsed.get("study_design", {}),
            timeframes=parsed.get("timeframes", ["Baseline", "Follow-up"])
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load trial {trial_id}: {str(exc)}"
        )


# ============================================================
# UPLOAD / LOAD TRIAL
# ============================================================

@router.post("/upload", response_model=TrialSchema)
def upload_trial(trial_id: str = "NCT05502562"):
    return get_trial_details(trial_id)