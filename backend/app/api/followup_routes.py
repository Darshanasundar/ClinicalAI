from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from backend.app.services.followup_service import followup_service
from backend.app.api.patient_routes import _load_patient

router = APIRouter()


class FollowUpEntryRequest(BaseModel):
    patient_id: str
    trial_id: str = "NCT04935801"
    visit_name: Optional[str] = None
    trial_day: Optional[int] = 1
    visit_number: Optional[int] = 1
    visit_date: Optional[str] = None
    
    # Dengue Clinical Measurements
    temperature: Optional[float] = None
    platelets: Optional[int] = None
    wbc: Optional[float] = None
    hematocrit: Optional[float] = None
    blood_pressure: Optional[str] = None
    heart_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    
    # Diabetes Measurements
    hba1c: Optional[float] = None
    fasting_glucose: Optional[float] = None
    weight: Optional[float] = None
    
    # Symptoms
    symptoms: Optional[str] = None
    has_fever: Optional[bool] = False
    has_headache: Optional[bool] = False
    has_body_pain: Optional[bool] = False
    has_nausea: Optional[bool] = False
    has_bleeding_signs: Optional[bool] = False
    
    # Treatment info
    treatment_status: Optional[str] = "ACTIVE"
    treatment: Optional[str] = "DENV-01 Antiviral 600mg BID"
    dose: Optional[str] = "600mg BID"
    adherence: Optional[str] = "Adherent (>=80%)"
    
    # Safety info
    adverse_event: Optional[str] = None
    adverse_event_severity: Optional[str] = None
    adverse_event_description: Optional[str] = None
    action_taken: Optional[str] = None
    
    # Additional
    clinical_notes: Optional[str] = None


class WithdrawPatientRequest(BaseModel):
    patient_id: str
    trial_id: str = "NCT04935801"
    reason: Optional[str] = "Patient requested withdrawal / Adverse event"


@router.get("/trial/{trial_id}/state", response_model=Dict[str, Any])
def get_trial_execution_state(trial_id: str):
    """
    Get current trial state, active day, completed days, locked days, progress percentage.
    """
    state = followup_service.get_trial_state(trial_id)
    expected_visits = followup_service.get_expected_visits(trial_id)
    return {
        "state": state,
        "timeline": expected_visits
    }


@router.post("/trial/{trial_id}/complete-day/{day_number}", response_model=Dict[str, Any])
def complete_trial_day(trial_id: str, day_number: int):
    """
    Strict validation: marks a day as completed ONLY when all active patients have submitted observations.
    """
    try:
        new_state = followup_service.complete_trial_day(trial_id, day_number)
        return {
            "message": f"Day {day_number} successfully validated and marked as completed.",
            "state": new_state
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/trial/{trial_id}/batch-save/{day_number}", response_model=Dict[str, Any])
def batch_save_day_data(trial_id: str, day_number: int):
    """
    Batch submit and save observations for all active patients for demo testing.
    """
    day_table = followup_service.batch_save_day_data(trial_id, day_number)
    state = followup_service.get_trial_state(trial_id)
    return {
        "message": f"Saved observations for Day {day_number}.",
        "day_table": day_table,
        "state": state
    }


@router.post("/trial/{trial_id}/withdraw-patient", response_model=Dict[str, Any])
def withdraw_patient_from_trial(trial_id: str, req: WithdrawPatientRequest):
    """
    Withdraw a patient from the trial in real-time and recalculate completion denominators.
    """
    res = followup_service.withdraw_patient(
        trial_id,
        req.patient_id,
        req.reason or "Patient requested withdrawal / Adverse event"
    )
    state = followup_service.get_trial_state(trial_id)
    return {
        "message": f"Patient {req.patient_id} has been withdrawn from trial {trial_id}.",
        "withdrawal": res,
        "state": state
    }


@router.get("/trial/{trial_id}/day/{day_number}", response_model=Dict[str, Any])
def get_daily_patient_data(trial_id: str, day_number: int):
    """
    Get all patient records and daily summary metrics for a specific trial day.
    """
    return followup_service.get_day_patient_table(trial_id, day_number)


@router.get("/trial/{trial_id}", response_model=Dict[str, Any])
def get_trial_followup_dashboard(trial_id: str):
    """
    Get all enrolled patients' follow-up status, progress metrics, and dashboard summary.
    """
    return followup_service.get_trial_dashboard(trial_id)


@router.get("/patient/{patient_id}", response_model=Dict[str, Any])
def get_patient_followup_timeline(
    patient_id: str,
    trial_id: str = Query("NCT04935801")
):
    """
    Get longitudinal timeline, visit history, latest measurements, and endpoint responder status for a single patient.
    """
    timeline_data = followup_service.get_patient_timeline(patient_id, trial_id)
    try:
        patient_info = _load_patient(patient_id)
    except Exception:
        patient_info = {
            "Patient_ID": patient_id,
            "Age": 32,
            "Gender": "Male",
            "Location": "Site 01 (Epidemic Center)",
            "Condition": "Dengue Fever" if "NCT04935801" in trial_id else "Type 2 Diabetes"
        }
        
    return {
        **timeline_data,
        "patient_profile": patient_info
    }


@router.post("/record", response_model=Dict[str, Any])
def add_followup_record(req: FollowUpEntryRequest):
    """
    Submit daily or follow-up clinical measurements and safety data for a specific patient.
    """
    record = followup_service.add_followup_record(req.model_dump())
    
    # Auto check if day is complete
    state = followup_service.get_trial_state(req.trial_id)
    day_data = followup_service.get_day_patient_table(req.trial_id, req.trial_day)
    active_count = state["active_count"]
    completed_in_day = day_data["data_completed"]
    
    day_completed = False
    if completed_in_day >= active_count and active_count > 0:
        followup_service.complete_trial_day(req.trial_id, req.trial_day)
        state = followup_service.get_trial_state(req.trial_id)
        day_completed = True

    return {
        "message": f"Daily data saved for {req.patient_id} (Day {req.trial_day})",
        "record": record,
        "day_completed": day_completed,
        "state": state
    }


@router.get("/trial/{trial_id}/patient-defaults", response_model=Dict[str, Any])
def get_patient_day_defaults(trial_id: str, patient_id: str, day_number: int):
    """
    Get recommended realistic clinical observations for pre-filling the daily form.
    """
    return followup_service.get_default_patient_day_values(trial_id, patient_id, day_number)


@router.get("/trial/{trial_id}/matrix", response_model=List[Dict[str, Any]])
def get_patient_7day_matrix(trial_id: str):
    """
    Get the complete 7-day longitudinal matrix across all active participants.
    """
    return followup_service.get_patient_7day_matrix(trial_id)


@router.post("/trial/{trial_id}/reset", response_model=Dict[str, Any])
def reset_trial_progress(trial_id: str):
    """
    Reset trial progression to Day 1 pending for a clean live demo run.
    """
    state = followup_service.reset_trial_data(trial_id)
    return {
        "message": f"Trial {trial_id} reset to Day 1 pending.",
        "state": state
    }
