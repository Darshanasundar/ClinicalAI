"""
schemas/enrollment.py — Enrollment and follow-up schemas
"""
from typing import List, Optional
from pydantic import BaseModel, Field


class EnrollmentCreateSchema(BaseModel):
    trial_id: str
    patient_ids: List[str] = Field(min_length=1)
    consent_confirmed: bool = Field(description="Investigator confirms written informed consent obtained")
    notes: Optional[str] = None


class EnrollmentSchema(BaseModel):
    enrollment_id: str
    trial_id: str
    patient_id: str
    status: str                 # ENROLLED | WITHDRAWN | COMPLETED
    enrolled_at: Optional[str] = None
    completed_at: Optional[str] = None
    notes: Optional[str] = None


class FollowUpCreateSchema(BaseModel):
    trial_id: str
    patient_id: str
    day: int = Field(ge=0)
    observations: dict
    adverse_events: List[str] = Field(default_factory=list)
    withdrawn: bool = False
    withdrawal_reason: Optional[str] = None


class FollowUpSchema(BaseModel):
    followup_id: str
    trial_id: str
    patient_id: str
    day: int
    observations: dict
    adverse_events: List[str] = Field(default_factory=list)
    withdrawn: bool = False
    withdrawal_reason: Optional[str] = None
    recorded_at: Optional[str] = None
