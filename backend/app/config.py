"""
config.py — Centralized Configuration Management
=================================================
All runtime configuration is loaded from environment variables.
Never hard-code deployment-specific values here.
"""

from functools import lru_cache
from typing import List
try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:
    from pydantic import BaseModel as BaseSettings  # type: ignore
    SettingsConfigDict = dict  # type: ignore


class Settings(BaseSettings):
    """
    Application settings resolved from environment variables.
    See .env.example for all available variables.
    """

    # -- Application -----------------------------------------------------------
    app_name: str = "ClinicalAI Research Platform"
    app_version: str = "1.2.0"
    environment: str = "development"         # development | production | test
    log_level: str = "INFO"
    debug: bool = False

    # -- Server ----------------------------------------------------------------
    host: str = "0.0.0.0"
    port: int = 8000
    api_prefix: str = "/api/v1"

    # -- CORS ------------------------------------------------------------------
    cors_origins: List[str] = ["http://localhost:5180", "http://localhost:5173", "http://localhost:3000"]

    # -- Database --------------------------------------------------------------
    database_url: str = "sqlite:///./clinicalai.db"
    db_echo: bool = False                    # Set True to log all SQL queries

    # -- ClinicalTrials.gov API ------------------------------------------------
    clinicaltrials_api_url: str = "https://clinicaltrials.gov/api/v2"
    clinicaltrials_api_timeout: int = 10     # seconds

    # -- ML Model --------------------------------------------------------------
    model_path: str = "models"
    model_cache_dir: str = ".model_cache"

    # -- RAG / Embeddings ------------------------------------------------------
    embedding_model: str = "BAAI/bge-small-en-v1.5"
    reranker_model: str = "cross-encoder/ms-marco-MiniLM-L-6-v2"
    rag_top_k: int = 5
    rag_candidates: int = 20

    # -- Pagination defaults ---------------------------------------------------
    default_page_size: int = 20
    max_page_size: int = 100

    # -- Matching Engine -------------------------------------------------------
    matching_engine_version: str = "1.2.0"
    criteria_schema_version: str = "1.0"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """
    Returns cached application settings singleton.
    Use as a FastAPI dependency: Depends(get_settings)
    """
    return Settings()
