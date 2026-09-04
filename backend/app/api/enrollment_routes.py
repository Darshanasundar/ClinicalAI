from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
import uuid

router = APIRouter()

# In-memory enrollment registry
_ENROLLMENT_REGISTRY: Dict[str, Dict[str, Any]] = {}


def clear_enrollment_records(trial_id: str) -> int:
    """Clear in-memory enrollment records for a given trial ID."""
    trial_id = trial_id.strip().upper()
    keys_to_remove = [k for k, v in _ENROLLMENT_REGISTRY.items() if v.get("trial_id", "").strip().upper() == trial_id]
    for k in keys_to_remove:
        _ENROLLMENT_REGISTRY.pop(k, None)
    return len(keys_to_remove)


class EnrollRequest(BaseModel):
    trial_id: str
    patient_ids: List[str]
    assigned_arm: Optional[str] = "Standard Investigational Arm"
    notes: Optional[str] = "Approved after clinical eligibility review"
    replace_existing: Optional[bool] = True


class UpdateEnrollmentStatusRequest(BaseModel):
    trial_id: str
    patient_id: str
    status: str  # "ENROLLED", "WITHDRAWN", "COMPLETED", "SCREEN_FAILED"
    reason: Optional[str] = None


@router.get("/{trial_id}", response_model=List[Dict[str, Any]])
def get_enrolled_patients(trial_id: str):
    """
    Get all enrolled participants for a given trial.
    """
    trial_id = trial_id.strip().upper()
    return [
        record for record in _ENROLLMENT_REGISTRY.values()
        if record["trial_id"] == trial_id
    ]


@router.post("/enroll", response_model=Dict[str, Any])
def enroll_patients(req: EnrollRequest):
    """
    Enroll a batch of approved patients into the trial.
    Replaces previous registry cohort for this trial when replace_existing is True,
    ensuring exact candidate count synchronization.
    """
    trial_id = req.trial_id.strip().upper()

    # Clear previous cohort for this trial to match exactly the approved batch
    if req.replace_existing:
        keys_to_remove = [k for k, v in _ENROLLMENT_REGISTRY.items() if v["trial_id"] == trial_id]
        for k in keys_to_remove:
            _ENROLLMENT_REGISTRY.pop(k, None)

    enrolled_now = []
    
    for pid in req.patient_ids:
        key = f"{trial_id}_{pid.strip().upper()}"
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        
        record = {
            "enrollment_id": f"ENR-{uuid.uuid4().hex[:8].upper()}",
            "patient_id": pid.strip(),
            "trial_id": trial_id,
            "enrollment_date": now_iso,
            "status": "ENROLLED",
            "assigned_arm": req.assigned_arm or "Standard Investigational Arm",
            "current_timepoint": "Baseline",
            "notes": req.notes,
            "adverse_events_count": 0,
            "compliance_rate": 98.0
        }
        _ENROLLMENT_REGISTRY[key] = record
        enrolled_now.append(record)
        
    return {
        "message": f"Successfully enrolled {len(enrolled_now)} participants into {trial_id}",
        "trial_id": trial_id,
        "enrolled_count": len(enrolled_now),
        "enrolled_participants": enrolled_now
    }


@router.post("/update-status", response_model=Dict[str, Any])
def update_enrollment_status(req: UpdateEnrollmentStatusRequest):
    trial_id = req.trial_id.strip().upper()
    key = f"{trial_id}_{req.patient_id.strip().upper()}"
    
    if key not in _ENROLLMENT_REGISTRY:
        raise HTTPException(
            status_code=404,
            detail=f"Enrollment record not found for Patient {req.patient_id} in Trial {trial_id}"
        )
        
    record = _ENROLLMENT_REGISTRY[key]
    record["status"] = req.status.upper()
    if req.reason:
        record["status_change_reason"] = req.reason
        
    return {
        "message": f"Updated enrollment status to {req.status}",
        "record": record
    }


@router.get("/stats/{trial_id}", response_model=Dict[str, Any])
def get_enrollment_stats(trial_id: str):
    trial_id = trial_id.strip().upper()
    records = [r for r in _ENROLLMENT_REGISTRY.values() if r["trial_id"] == trial_id]
    
    enrolled = sum(1 for r in records if r["status"] == "ENROLLED")
    completed = sum(1 for r in records if r["status"] == "COMPLETED")
    withdrawn = sum(1 for r in records if r["status"] == "WITHDRAWN")
    screen_failed = sum(1 for r in records if r["status"] == "SCREEN_FAILED")
    
    return {
        "trial_id": trial_id,
        "total_enrolled": len(records),
        "active_enrolled": enrolled,
        "completed": completed,
        "withdrawn": withdrawn,
        "screen_failed": screen_failed
    }
