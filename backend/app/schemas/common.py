"""
schemas/common.py — Shared Pydantic models used across the API
"""
from typing import Generic, List, Optional, TypeVar
from pydantic import BaseModel, Field


T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    """Standard paginated API response wrapper."""
    items: List[T]
    total: int
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int


class ErrorDetail(BaseModel):
    code: str
    message: str
    request_id: Optional[str] = None
    field: Optional[str] = None


class ErrorResponse(BaseModel):
    error: ErrorDetail
