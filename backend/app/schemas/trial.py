"""
schemas/trial.py — Clinical Trial API schemas
"""
from typing import Any, Dict, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field


class InterventionSchema(BaseModel):
    name: str
    type: str
    mechanism: Optional[str] = None
    doses: Optional[List[str]] = None
    frequency: Optional[str] = None


class EligibilityTextSchema(BaseModel):
    inclusion: List[str] = Field(default_factory=list)
    exclusion: List[str] = Field(default_factory=list)


class StudyDesignSchema(BaseModel):
    allocation: Optional[str] = None
    intervention_model: Optional[str] = None
    primary_purpose: Optional[str] = None
    masking: Optional[str] = None
    enrollment: Optional[int] = None


class OutcomesSchema(BaseModel):
    primary: List[str] = Field(default_factory=list)
    secondary: List[str] = Field(default_factory=list)


class StructuredCriterionSchema(BaseModel):
    """A single canonical structured eligibility criterion with provenance."""
    criterion_id: str
    type: str  # "inclusion" | "exclusion"
    field: str
    operator: str
    value: Optional[Any] = None
    unit: Optional[str] = None
    description: str
    required: bool = True
    # Provenance fields
    source: str = "ClinicalTrials.gov"
    source_url: Optional[str] = None
    section: str = "Eligibility Criteria"
    retrieved_at: Optional[str] = None


class TrialSummarySchema(BaseModel):
    """Lightweight trial listing schema."""
    trial_id: str
    title: Optional[str] = None
    condition: str
    disease: Optional[str] = None
    phase: Optional[str] = None
    status: Optional[str] = None
    intervention: Optional[str] = None
    criteria_count: int = 0
    enrollment_target: Optional[int] = None


class TrialSchema(BaseModel):
    """Full clinical trial schema with criteria and metadata."""
    trial_id: str
    title: Optional[str] = None
    condition: str
    phase: Optional[str] = None
    status: Optional[str] = None
    brief_summary: Optional[str] = None
    intervention: InterventionSchema
    eligibility: EligibilityTextSchema
    structured_criteria: List[StructuredCriterionSchema] = Field(default_factory=list)
    outcomes: OutcomesSchema
    study_design: StudyDesignSchema
    timeframes: List[str] = Field(default_factory=list)
    # Versioning
    criteria_version: str = "1.0"
    source_date: Optional[str] = None
    source_url: Optional[str] = None
