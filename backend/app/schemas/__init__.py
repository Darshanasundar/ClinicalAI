"""
backend/app/schemas/__init__.py
"""
from backend.app.schemas.common import PaginatedResponse, ErrorDetail, ErrorResponse
from backend.app.schemas.trial import TrialSchema, TrialSummarySchema
from backend.app.schemas.patient import PatientSchema, PatientCreateSchema
from backend.app.schemas.matching import (
    MatchingRequest, CriterionResultSchema, MatchCandidateSchema, MatchingResultSchema
)
from backend.app.schemas.enrollment import EnrollmentSchema, EnrollmentCreateSchema
from backend.app.schemas.ml import MLPredictionSchema
from backend.app.schemas.research import RAGResultSchema, RAGResponseSchema
from backend.app.schemas.communication import (
    MessageSendRequest, MessageRespondRequest, CommunicationLogSchema
)

__all__ = [
    "PaginatedResponse", "ErrorDetail", "ErrorResponse",
    "TrialSchema", "TrialSummarySchema",
    "PatientSchema", "PatientCreateSchema",
    "MatchingRequest", "CriterionResultSchema", "MatchCandidateSchema", "MatchingResultSchema",
    "EnrollmentSchema", "EnrollmentCreateSchema",
    "MLPredictionSchema",
    "RAGResultSchema", "RAGResponseSchema",
    "MessageSendRequest", "MessageRespondRequest", "CommunicationLogSchema",
]

