"""
backend/app/db/models.py — SQLAlchemy ORM models

Tables:
  - matching_runs          — Records each deterministic matching execution
  - eligibility_results    — Per-patient eligibility decisions from a run
  - enrollments            — Patient enrollment records
  - follow_ups             — Daily trial follow-up observations
  - audit_trail            — Immutable audit log of important actions
  - trial_versions         — Tracks trial criteria versions for reproducibility
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean, CheckConstraint, Column, DateTime, Float,
    ForeignKey, Integer, String, Text, UniqueConstraint, JSON,
)
from sqlalchemy.orm import DeclarativeBase, relationship


def _now():
    return datetime.now(timezone.utc)


def _uuid():
    return str(uuid.uuid4())


class Base(DeclarativeBase):
    pass


class TrialVersion(Base):
    """
    Records each version of a trial's structured criteria.
    A matching run always references the exact version used.
    """
    __tablename__ = "trial_versions"

    id = Column(String, primary_key=True, default=_uuid)
    trial_id = Column(String, nullable=False, index=True)
    criteria_version = Column(String, nullable=False, default="1.0")
    engine_version = Column(String, nullable=False, default="1.2.0")
    source = Column(String, default="ClinicalTrials.gov")
    source_url = Column(String, nullable=True)
    source_date = Column(String, nullable=True)
    criteria_snapshot = Column(JSON, nullable=True)   # snapshot of structured_criteria at time of version
    created_at = Column(DateTime, default=_now, nullable=False)

    __table_args__ = (
        UniqueConstraint("trial_id", "criteria_version", name="uq_trial_criteria_version"),
    )


class MatchingRun(Base):
    """
    Records each deterministic matching engine execution for reproducibility.
    """
    __tablename__ = "matching_runs"

    id = Column(String, primary_key=True, default=_uuid)
    trial_id = Column(String, nullable=False, index=True)
    disease = Column(String, nullable=False)
    trial_version_id = Column(String, ForeignKey("trial_versions.id"), nullable=True)
    engine_version = Column(String, nullable=False, default="1.2.0")
    criteria_version = Column(String, nullable=False, default="1.0")
    dataset_identifier = Column(String, nullable=True)    # e.g. "type2_diabetes_200"
    total_patients = Column(Integer, nullable=False, default=0)
    potentially_eligible = Column(Integer, nullable=False, default=0)
    needs_review = Column(Integer, nullable=False, default=0)
    ineligible = Column(Integer, nullable=False, default=0)
    executed_at = Column(DateTime, default=_now, nullable=False)
    request_id = Column(String, nullable=True)

    results = relationship("EligibilityResult", back_populates="run", cascade="all, delete-orphan")
    trial_version = relationship("TrialVersion")


class EligibilityResult(Base):
    """
    Per-patient eligibility result from a matching run.
    """
    __tablename__ = "eligibility_results"

    id = Column(String, primary_key=True, default=_uuid)
    run_id = Column(String, ForeignKey("matching_runs.id"), nullable=False, index=True)
    patient_id = Column(String, nullable=False, index=True)
    trial_id = Column(String, nullable=False)
    eligibility_status = Column(
        String, nullable=False,
        # Canonical values only
    )
    compatibility_score = Column(Float, nullable=False, default=0.0)
    passed = Column(Integer, nullable=False, default=0)
    failed = Column(Integer, nullable=False, default=0)
    unknown = Column(Integer, nullable=False, default=0)
    reasons = Column(JSON, default=list)
    criteria_detail = Column(JSON, default=list)
    evaluated_at = Column(DateTime, default=_now, nullable=False)

    run = relationship("MatchingRun", back_populates="results")

    __table_args__ = (
        CheckConstraint(
            "eligibility_status IN ('POTENTIALLY_ELIGIBLE', 'NEEDS_REVIEW', 'INELIGIBLE')",
            name="ck_eligibility_status_canonical",
        ),
        UniqueConstraint("run_id", "patient_id", name="uq_run_patient"),
    )


class Enrollment(Base):
    """Patient enrollment record."""
    __tablename__ = "enrollments"

    id = Column(String, primary_key=True, default=_uuid)
    trial_id = Column(String, nullable=False, index=True)
    patient_id = Column(String, nullable=False, index=True)
    status = Column(String, nullable=False, default="ENROLLED")
    consent_confirmed = Column(Boolean, nullable=False, default=False)
    enrolled_at = Column(DateTime, default=_now, nullable=False)
    completed_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)

    follow_ups = relationship("FollowUp", back_populates="enrollment", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("trial_id", "patient_id", name="uq_trial_patient_enrollment"),
        CheckConstraint(
            "status IN ('ENROLLED', 'ACTIVE', 'WITHDRAWN', 'COMPLETED')",
            name="ck_enrollment_status",
        ),
    )


class FollowUp(Base):
    """Daily trial follow-up observations for an enrolled patient."""
    __tablename__ = "follow_ups"

    id = Column(String, primary_key=True, default=_uuid)
    enrollment_id = Column(String, ForeignKey("enrollments.id"), nullable=False, index=True)
    trial_id = Column(String, nullable=False)
    patient_id = Column(String, nullable=False)
    day = Column(Integer, nullable=False)
    observations = Column(JSON, default=dict)
    adverse_events = Column(JSON, default=list)
    withdrawn = Column(Boolean, default=False)
    withdrawal_reason = Column(Text, nullable=True)
    recorded_at = Column(DateTime, default=_now, nullable=False)

    enrollment = relationship("Enrollment", back_populates="follow_ups")

    __table_args__ = (
        UniqueConstraint("enrollment_id", "day", name="uq_enrollment_day"),
        CheckConstraint("day >= 0", name="ck_followup_day_positive"),
    )


class AuditTrail(Base):
    """
    Immutable audit log — records important clinical research actions.
    Never UPDATE or DELETE rows in this table.
    """
    __tablename__ = "audit_trail"

    id = Column(String, primary_key=True, default=_uuid)
    timestamp = Column(DateTime, default=_now, nullable=False, index=True)
    action = Column(String, nullable=False, index=True)   # e.g. MATCHING_RUN, ENROLLMENT, FOLLOW_UP_RECORDED
    entity = Column(String, nullable=False)               # e.g. "matching_run", "enrollment"
    entity_id = Column(String, nullable=True, index=True)
    trial_id = Column(String, nullable=True, index=True)
    patient_id = Column(String, nullable=True)
    actor = Column(String, default="system")              # "system" | user identifier
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    request_id = Column(String, nullable=True)
    notes = Column(Text, nullable=True)


class CommunicationLog(Base):
    """
    Asynchronous, investigator-initiated communication log for consent requests,
    trial updates, and follow-up reminders. Responses are logged by the investigator
    on the patient's behalf.
    """
    __tablename__ = "communication_logs"

    id = Column(String, primary_key=True, default=_uuid)
    trial_id = Column(String, nullable=False, index=True)
    patient_id = Column(String, nullable=False, index=True)
    message_type = Column(String, nullable=False)  # 'CONSENT_REQUEST' | 'FOLLOW_UP_REMINDER' | 'TRIAL_UPDATE'
    message_text = Column(Text, nullable=False)
    status = Column(String, nullable=False, default="SENT")  # 'SENT'
    response_status = Column(String, nullable=True, default="PENDING")  # 'PENDING' | 'CONSENTED' | 'DECLINED' | 'NO_RESPONSE'
    response_note = Column(Text, nullable=True)
    sent_at = Column(DateTime, default=_now, nullable=False)
    responded_at = Column(DateTime, nullable=True)

    __table_args__ = (
        CheckConstraint(
            "message_type IN ('CONSENT_REQUEST', 'FOLLOW_UP_REMINDER', 'TRIAL_UPDATE')",
            name="ck_communication_message_type",
        ),
        CheckConstraint(
            "response_status IN ('PENDING', 'CONSENTED', 'DECLINED', 'NO_RESPONSE')",
            name="ck_communication_response_status",
        ),
    )

