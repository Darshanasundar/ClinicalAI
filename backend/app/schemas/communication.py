"""
backend/app/schemas/communication.py — Communication Log Schemas
"""
from typing import Optional, Literal
from pydantic import BaseModel, Field


class MessageSendRequest(BaseModel):
    trial_id: str = Field(..., description="Associated trial ID (e.g. NCT05502562)")
    patient_id: str = Field(..., description="Target patient ID")
    message_type: Literal["CONSENT_REQUEST", "FOLLOW_UP_REMINDER", "TRIAL_UPDATE"] = Field(
        ..., description="Type of structured communication"
    )
    message_text: str = Field(..., min_length=1, description="Message content")


class MessageRespondRequest(BaseModel):
    communication_id: str = Field(..., description="ID of the communication log entry")
    response_status: Literal["CONSENTED", "DECLINED", "NO_RESPONSE"] = Field(
        ..., description="Patient response outcome recorded by investigator"
    )
    response_note: Optional[str] = Field(None, description="Optional investigator context notes")


class CommunicationLogSchema(BaseModel):
    id: str
    trial_id: str
    patient_id: str
    message_type: str
    message_text: str
    status: str
    response_status: Optional[str] = "PENDING"
    response_note: Optional[str] = None
    sent_at: str
    responded_at: Optional[str] = None

    class Config:
        from_attributes = True
