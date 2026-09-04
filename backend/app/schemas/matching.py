"""
schemas/matching.py — Patient Matching API schemas
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class MatchingRequest(BaseModel):
    trial_id: str = Field(default="NCT05502562", min_length=1)
    disease: Optional[str] = None
    weights: Optional[Dict[str, float]] = None
    filters: Optional[Dict[str, Any]] = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=200)


class CriterionResultSchema(BaseModel):
    """Result of evaluating one structured eligibility criterion."""
    criterion_id: str
    type: str           # "inclusion" | "exclusion"
    field: str
    description: str
    operator: str
    status: str         # "PASS" | "FAIL" | "UNKNOWN"
    patient_value: Optional[Any] = None
    expected_value: Optional[Any] = None
    evidence: Optional[str] = None
    required: bool = True
    # Provenance
    source: str = "ClinicalTrials.gov"
    source_url: Optional[str] = None
    section: str = "Eligibility Criteria"


class DemographicsSchema(BaseModel):
    age: Optional[float] = None
    gender: Optional[str] = None
    location: Optional[str] = None


class CriteriaSummarySchema(BaseModel):
    total: int
    passed: int
    failed: int
    unknown: int


class MatchCandidateSchema(BaseModel):
    """A single ranked eligibility candidate from a matching run."""
    patient_id: str
    trial_id: str
    # Eligibility
    eligibility_status: str     # POTENTIALLY_ELIGIBLE | NEEDS_REVIEW | INELIGIBLE
    compatibility_score: float  # 0–100 rule fulfillment score (NOT a clinical probability)
    match_score: float          # Alias for backward compatibility
    score_label: str = "Eligibility Compatibility Score"
    # Criterion breakdown
    passed: int
    failed: int
    unknown: int
    manual_review: int = 0
    reasons: List[str] = Field(default_factory=list)
    criteria_detail: List[CriterionResultSchema] = Field(default_factory=list)
    criteria_summary: Optional[CriteriaSummarySchema] = None
    # Demographics and clinical values
    demographics: DemographicsSchema = Field(default_factory=DemographicsSchema)
    clinical_metrics: Dict[str, Any] = Field(default_factory=dict)
    # Reproducibility metadata
    engine_version: Optional[str] = None
    criteria_version: Optional[str] = None
    evaluated_at: Optional[str] = None


class CohortSummarySchema(BaseModel):
    total_patients_analyzed: int
    potentially_eligible_count: int
    needs_review_count: int
    ineligible_count: int
    eligible_count: int         # Alias for potentially_eligible_count


class MatchingResultSchema(BaseModel):
    """Full result from a matching run."""
    run_id: Optional[str] = None
    trial_id: str
    disease: str
    score_label: str = "Eligibility Compatibility Score"
    cohort_summary: CohortSummarySchema
    # Backward-compat top-level fields
    total_patients_analyzed: int
    potentially_eligible_count: int
    eligible_count: int
    needs_review_count: int
    ineligible_count: int
    best_patient_id: Optional[str] = None
    compatibility_score: Optional[float] = None
    match_score: Optional[float] = None
    status: Optional[str] = None
    candidates: List[MatchCandidateSchema] = Field(default_factory=list)
    # Reproducibility
    engine_version: Optional[str] = None
    criteria_version: Optional[str] = None
