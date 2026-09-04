"""
backend/app/api/communication_routes.py — Consent & Communication Log API
========================================================================
Asynchronous, investigator-initiated communication log for consent requests,
trial updates, and follow-up reminders. Responses are recorded by investigators
on the patient's behalf.
"""
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.app.db.session import get_db
from backend.app.db.models import CommunicationLog, AuditTrail
from backend.app.schemas.communication import (
    MessageSendRequest,
    MessageRespondRequest,
    CommunicationLogSchema,
)

logger = logging.getLogger("clinicalai.communications")
router = APIRouter()


def _format_entry(entry: CommunicationLog) -> Dict[str, Any]:
    return {
        "id": entry.id,
        "trial_id": entry.trial_id,
        "patient_id": entry.patient_id,
        "message_type": entry.message_type,
        "message_text": entry.message_text,
        "status": entry.status,
        "response_status": entry.response_status,
        "response_note": entry.response_note,
        "sent_at": entry.sent_at.isoformat() if entry.sent_at else datetime.now(timezone.utc).isoformat(),
        "responded_at": entry.responded_at.isoformat() if entry.responded_at else None,
    }


@router.post("/send", response_model=Dict[str, Any], status_code=status.HTTP_201_CREATED)
def send_communication(req: MessageSendRequest, db: Session = Depends(get_db)):
    """
    Creates a new communication log entry with status 'SENT' and a timestamp.
    """
    trial_id = req.trial_id.strip().upper()
    patient_id = req.patient_id.strip().upper()

    log_entry = CommunicationLog(
        id=str(uuid.uuid4()),
        trial_id=trial_id,
        patient_id=patient_id,
        message_type=req.message_type,
        message_text=req.message_text,
        status="SENT",
        response_status="PENDING",
        response_note=None,
        sent_at=datetime.now(timezone.utc),
        responded_at=None,
    )

    db.add(log_entry)

    # Record in audit trail
    audit = AuditTrail(
        id=str(uuid.uuid4()),
        timestamp=datetime.now(timezone.utc),
        action="COMMUNICATION_SENT",
        entity="communication_log",
        entity_id=log_entry.id,
        trial_id=trial_id,
        patient_id=patient_id,
        actor="investigator",
        new_value={
            "message_type": req.message_type,
            "message_text": req.message_text[:120],
        },
        notes=f"Investigator initiated {req.message_type} to patient {patient_id}",
    )
    db.add(audit)
    db.commit()
    db.refresh(log_entry)

    logger.info(
        f"Communication sent to patient {patient_id} for trial {trial_id} (type: {req.message_type})"
    )
    return _format_entry(log_entry)


@router.get("/{patient_id}", response_model=List[Dict[str, Any]])
def get_patient_communications(patient_id: str, db: Session = Depends(get_db)):
    """
    Returns all communication log entries for a patient, ordered newest first.
    """
    pid = patient_id.strip().upper()
    entries = (
        db.query(CommunicationLog)
        .filter(CommunicationLog.patient_id == pid)
        .order_by(desc(CommunicationLog.sent_at))
        .all()
    )
    return [_format_entry(e) for e in entries]


@router.post("/respond", response_model=Dict[str, Any])
def record_patient_response(req: MessageRespondRequest, db: Session = Depends(get_db)):
    """
    Records the patient's response and timestamp on their behalf after investigator contact.
    """
    entry = db.query(CommunicationLog).filter(CommunicationLog.id == req.communication_id).first()
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Communication log entry '{req.communication_id}' not found",
        )

    previous_status = entry.response_status
    entry.response_status = req.response_status
    entry.response_note = req.response_note
    entry.responded_at = datetime.now(timezone.utc)

    # Record in audit trail
    audit = AuditTrail(
        id=str(uuid.uuid4()),
        timestamp=datetime.now(timezone.utc),
        action="COMMUNICATION_RESPONSE_LOGGED",
        entity="communication_log",
        entity_id=entry.id,
        trial_id=entry.trial_id,
        patient_id=entry.patient_id,
        actor="investigator",
        previous_value={"response_status": previous_status},
        new_value={
            "response_status": req.response_status,
            "response_note": req.response_note,
        },
        notes=f"Investigator logged patient response: {req.response_status}",
    )
    db.add(audit)
    db.commit()
    db.refresh(entry)

    logger.info(
        f"Recorded response for comm {entry.id} (Patient {entry.patient_id}): {req.response_status}"
    )
    return _format_entry(entry)
