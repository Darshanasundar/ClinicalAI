"""
schemas/patient.py — Patient API schemas
"""
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class PatientSchema(BaseModel):
    """Patient record schema — all fields are Optional since data is real-world incomplete."""
    patient_id: str
    age: Optional[float] = None
    gender: Optional[str] = None
    location: Optional[str] = None
    condition: Optional[str] = None
    hba1c: Optional[float] = None
    fasting_glucose: Optional[float] = None
    egfr: Optional[float] = None
    platelet_count: Optional[float] = None
    temperature: Optional[float] = None
    fever_duration_days: Optional[float] = None
    ns1_antigen: Optional[str] = None
    consent_for_trial: Optional[str] = None
    pregnancy: Optional[str] = None
    other_medical_conditions: Optional[str] = None
    # Allow additional clinical fields not captured above
    extra: Dict[str, Any] = Field(default_factory=dict)


class PatientCreateSchema(BaseModel):
    """Schema for creating/uploading a new patient record."""
    patient_id: str = Field(min_length=1)
    age: Optional[float] = Field(None, ge=0, le=130)
    gender: Optional[str] = None
    condition: Optional[str] = None
    consent_for_trial: Optional[str] = None
