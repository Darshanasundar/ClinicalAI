"""
schemas/ml.py — ML prediction schemas
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class SHAPFeatureSchema(BaseModel):
    feature: str
    value: Any
    shap_value: float
    direction: str  # "increases_risk" | "reduces_risk"


class MLPredictionSchema(BaseModel):
    """
    Experimental Clinical Outcome Analytics (30-Day Readmission Risk).
    This is NOT a clinical trial eligibility decision.
    """
    analytics_type: str = "Experimental Clinical Outcome Analytics (30-Day Readmission Risk)"
    model_name: str
    prediction: int             # 0 = low risk, 1 = high risk
    probability: float          # 0.0–1.0 raw model output
    disclaimer: str = (
        "This analytical risk score estimates post-acute hospital readmission risk "
        "and does NOT evaluate clinical trial eligibility. "
        "It should not be used for clinical decision-making."
    )
    explanation_estimate: Optional[str] = None
    top_features: List[SHAPFeatureSchema] = []
    error: Optional[str] = None
