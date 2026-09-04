"""
schemas/research.py — RAG research response schemas
"""
from typing import List, Optional
from pydantic import BaseModel, Field


class RAGResultSchema(BaseModel):
    """A single retrieved document chunk with full provenance."""
    text: str
    score: float = Field(ge=0.0, le=1.0)
    # Provenance — every result must carry its source
    source: str = "ClinicalTrials.gov"
    trial_id: Optional[str] = None
    section: Optional[str] = None
    criterion_id: Optional[str] = None
    chunk_id: Optional[int] = None
    url: Optional[str] = None
    retrieval_method: str = "hybrid_bm25_dense"   # "bm25" | "dense" | "hybrid_bm25_dense" | "reranked"


class RAGResponseSchema(BaseModel):
    """Full RAG response including generated answer and retrieved evidence."""
    query: str
    answer: str
    answer_type: str = "research_summary"   # "research_summary" | "criteria_explanation"
    disclaimer: str = (
        "This response is generated from retrieved clinical trial documents and is for research purposes only. "
        "It is NOT a clinical recommendation or eligibility decision."
    )
    results: List[RAGResultSchema] = Field(default_factory=list)
    total_retrieved: int = 0
    trial_id: Optional[str] = None
