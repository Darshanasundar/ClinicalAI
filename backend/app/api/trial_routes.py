from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from pathlib import Path
from backend.app.services.trial_parser import TrialParser
from backend.app.services.clinical_trials_gov_service import ClinicalTrialsGovService

router = APIRouter()

PROJECT_ROOT = Path(__file__).resolve().parents[3]
TRIALS_DIR = PROJECT_ROOT
_parser = TrialParser()
_gov_service = ClinicalTrialsGovService()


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
    status: Optional[str] = "ACTIVE"
    intervention: InterventionSchema
    eligibility: EligibilitySchema
    structured_criteria: Optional[List[Dict[str, Any]]] = None
    outcomes: Dict[str, List[str]]
    study_design: Dict[str, Any]
    timeframes: List[str]


# ============================================================
# GET ALL AVAILABLE TRIALS (DYNAMIC)
# ============================================================

@router.get("/", response_model=List[Dict[str, Any]])
def list_trials():
    """
    List all available clinical trials in the dynamic registry/cache.
    """
    return _gov_service.list_available_trials()


# ============================================================
# GET TRIAL DETAILS
# ============================================================

@router.get("/{trial_id}", response_model=TrialSchema)
def get_trial_details(trial_id: str):
    """
    Get structured clinical trial information and canonical criteria.
    Example:
        GET /api/trials/NCT05502562
        GET /api/trials/NCT04935801
        GET /api/trials/NCT03552718
    """
    normalized_id = trial_id.strip().upper()
    csv_path = TRIALS_DIR / f"{normalized_id}.csv"

    try:
        parsed = _parser.parse(normalized_id, str(csv_path) if csv_path.exists() else None)
        return TrialSchema(
            trial_id=parsed["trial_id"],
            title=parsed.get("title", f"Study {normalized_id}"),
            condition=parsed.get("condition", "Clinical Research"),
            phase=parsed.get("phase", "Phase 2/3"),
            status=parsed.get("status", "COMPLETED"),
            intervention=InterventionSchema(**parsed.get("intervention", {"name": "Protocol Treatment", "type": "Drug"})),
            eligibility=EligibilitySchema(**parsed.get("eligibility", {"inclusion": [], "exclusion": []})),
            structured_criteria=parsed.get("structured_criteria", []),
            outcomes=parsed.get("outcomes", {"primary": [], "secondary": []}),
            study_design=parsed.get("study_design", {}),
            timeframes=parsed.get("timeframes", ["Baseline", "Follow-up"])
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load trial {trial_id}: {str(exc)}"
        )


# ============================================================
# INGEST TRIAL FROM CLINICALTRIALS.GOV
# ============================================================

@router.post("/fetch/{nct_id}", response_model=TrialSchema)
def fetch_and_ingest_trial(nct_id: str):
    """
    Dynamically ingest a new trial by NCT ID from ClinicalTrials.gov API.
    Example:
        POST /api/trials/fetch/NCT03552718
    """
    normalized_id = nct_id.strip().upper()
    fetched = _gov_service.fetch_from_api(normalized_id)
    if not fetched:
        # Fall back to parser or local registry
        fetched = _gov_service.get_trial(normalized_id)

    if not fetched:
        raise HTTPException(
            status_code=404,
            detail=f"Trial {nct_id} could not be retrieved from ClinicalTrials.gov API or local cache."
        )

    return get_trial_details(normalized_id)


# ============================================================
# UPLOAD / LOAD TRIAL
# ============================================================

@router.post("/upload", response_model=TrialSchema)
def upload_trial(trial_id: str = "NCT05502562"):
    return get_trial_details(trial_id)


# ============================================================
# RESET TRIAL ENROLLMENT & EXECUTION RECORDS
# ============================================================

@router.post("/{trial_id}/reset")
def reset_trial_records(trial_id: str):
    """
    Permanently clear enrollment and execution records for a specific trial protocol.
    """
    normalized_id = trial_id.strip().upper()
    from backend.app.api.enrollment_routes import clear_enrollment_records
    from backend.app.services.followup_service import followup_service

    cleared_enrolled = clear_enrollment_records(normalized_id)
    followup_service.reset_trial_data(normalized_id)

    return {
        "status": "success",
        "message": f"Successfully cleared all enrollment and execution records for trial {normalized_id}",
        "trial_id": normalized_id,
        "cleared_enrolled_count": cleared_enrolled
    }