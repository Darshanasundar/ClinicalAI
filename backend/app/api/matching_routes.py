"""
matching_routes.py — Patient-Trial Deterministic Matching API
=============================================================
Uses the canonical EligibilityRuleEngine (no LLM, no probability claims).
Results are persisted to the database for reproducibility and audit.
"""
import logging
import uuid
from datetime import datetime, timezone

import pandas as pd
from fastapi import APIRouter, HTTPException, Depends, Request, Query
from sqlalchemy.orm import Session

from backend.app.config import get_settings
from backend.app.api.trial_routes import get_trial_details
from backend.app.api.patient_routes import load_patients
from backend.app.services.patient_matching_service import PatientMatchingService
from backend.app.db.session import get_db
from backend.app.db.models import MatchingRun, EligibilityResult, AuditTrail, TrialVersion
from backend.app.schemas.matching import MatchingRequest, MatchingResultSchema

logger = logging.getLogger("clinicalai.matching")
router = APIRouter()
settings = get_settings()


@router.post("/run", response_model=MatchingResultSchema)
def run_matching(req: MatchingRequest, request: Request, db: Session = Depends(get_db)):
    """
    Run deterministic eligibility matching for a trial.
    Results use 'Eligibility Compatibility Score' — NOT clinical probability.
    """
    request_id = getattr(request.state, "request_id", str(uuid.uuid4()))

    logger.info(
        "matching_run_started",
        extra={"request_id": request_id, "trial_id": req.trial_id, "disease": req.disease},
    )

    try:
        # 1. Get trial data
        trial = get_trial_details(req.trial_id)
        trial_data = trial.model_dump() if hasattr(trial, "model_dump") else trial.dict()

        # 2. Determine dataset to load
        disease = req.disease
        if not disease:
            cond_str = str(trial_data.get("condition", "")).lower()
            disease = "dengue" if "dengue" in cond_str else "type2_diabetes"

        df = load_patients(disease=disease)
        if df.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No patient records found for condition '{disease}'"
            )

        # 3. Apply filters
        if req.filters:
            f = req.filters
            if f.get("gender") and f["gender"] != "All":
                df = df[df["Gender"].str.lower() == f["gender"].lower()]
            if f.get("min_age") is not None:
                df = df[df["Age"] >= float(f["min_age"])]
            if f.get("max_age") is not None:
                df = df[df["Age"] <= float(f["max_age"])]
            if f.get("require_consent"):
                df = df[df["Consent_for_Trial"].astype(str).str.lower().isin(["yes", "true", "1"])]

        # 4. Convert rows to dicts
        patients_list = [
            {k: (None if pd.isna(v) else v) for k, v in row.to_dict().items()}
            for _, row in df.iterrows()
        ]

        # 5. Run matching
        matching_service = PatientMatchingService(trial_data)
        ranked = matching_service.match_and_rank(patients_list, req.weights)

        if not ranked:
            raise HTTPException(status_code=404, detail="No patients matched")

        # 6. Cohort summary
        pe_count = sum(1 for p in ranked if p["eligibility_status"] == "POTENTIALLY_ELIGIBLE")
        nr_count = sum(1 for p in ranked if p["eligibility_status"] == "NEEDS_REVIEW")
        in_count = sum(1 for p in ranked if p["eligibility_status"] in ("INELIGIBLE", "NOT_ELIGIBLE"))
        best = ranked[0]

        # 7. Persist matching run to DB
        run_id = str(uuid.uuid4())
        try:
            # Upsert trial version record
            tv = db.query(TrialVersion).filter_by(
                trial_id=req.trial_id, criteria_version=settings.criteria_schema_version
            ).first()
            if not tv:
                tv = TrialVersion(
                    trial_id=req.trial_id,
                    criteria_version=settings.criteria_schema_version,
                    engine_version=settings.matching_engine_version,
                    source="ClinicalTrials.gov",
                    criteria_snapshot=trial_data.get("structured_criteria"),
                    created_at=datetime.now(timezone.utc),
                )
                db.add(tv)
                db.flush()

            run = MatchingRun(
                id=run_id,
                trial_id=req.trial_id,
                disease=disease,
                trial_version_id=tv.id,
                engine_version=settings.matching_engine_version,
                criteria_version=settings.criteria_schema_version,
                dataset_identifier=f"{disease}_{len(patients_list)}",
                total_patients=len(patients_list),
                potentially_eligible=pe_count,
                needs_review=nr_count,
                ineligible=in_count,
                request_id=request_id,
            )
            db.add(run)

            # Persist individual results (paginated — only store all, limit retrieval)
            for candidate in ranked:
                er = EligibilityResult(
                    run_id=run_id,
                    patient_id=candidate["patient_id"],
                    trial_id=req.trial_id,
                    eligibility_status=candidate["eligibility_status"],
                    compatibility_score=float(candidate.get("compatibility_score", 0)),
                    passed=int(candidate.get("passed", 0)),
                    failed=int(candidate.get("failed", 0)),
                    unknown=int(candidate.get("unknown", 0)),
                    reasons=candidate.get("reasons", []),
                    criteria_detail=candidate.get("criteria_detail", []),
                )
                db.add(er)

            # Audit trail
            db.add(AuditTrail(
                action="MATCHING_RUN",
                entity="matching_run",
                entity_id=run_id,
                trial_id=req.trial_id,
                actor="system",
                new_value={
                    "disease": disease,
                    "total": len(patients_list),
                    "potentially_eligible": pe_count,
                    "needs_review": nr_count,
                    "ineligible": in_count,
                },
                request_id=request_id,
            ))
            db.commit()
            logger.info(
                "matching_run_persisted",
                extra={"request_id": request_id, "run_id": run_id, "trial_id": req.trial_id},
            )
        except Exception as db_err:
            db.rollback()
            logger.error(
                "matching_run_persist_failed",
                extra={"request_id": request_id, "error": str(db_err)},
                exc_info=True,
            )
            # Non-fatal — still return results

        # 8. Apply pagination to candidates in response
        page, page_size = req.page, req.page_size
        paginated_candidates = ranked[(page - 1) * page_size: page * page_size]

        return MatchingResultSchema(
            run_id=run_id,
            trial_id=req.trial_id,
            disease=disease,
            score_label="Eligibility Compatibility Score",
            cohort_summary={
                "total_patients_analyzed": len(patients_list),
                "potentially_eligible_count": pe_count,
                "needs_review_count": nr_count,
                "ineligible_count": in_count,
                "eligible_count": pe_count,
            },
            total_patients_analyzed=len(patients_list),
            potentially_eligible_count=pe_count,
            eligible_count=pe_count,
            needs_review_count=nr_count,
            ineligible_count=in_count,
            best_patient_id=best["patient_id"],
            compatibility_score=best.get("compatibility_score"),
            match_score=best.get("match_score"),
            status=best["eligibility_status"],
            candidates=paginated_candidates,
            engine_version=settings.matching_engine_version,
            criteria_version=settings.criteria_schema_version,
        )

    except HTTPException:
        raise
    except Exception as exc:
        logger.error(
            "matching_run_error",
            extra={"request_id": request_id, "trial_id": req.trial_id, "error": str(exc)},
            exc_info=True,
        )
        raise HTTPException(status_code=500, detail=f"Matching engine error: {type(exc).__name__}")


@router.get("/runs", summary="List past matching runs")
def list_matching_runs(
    trial_id: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return paginated list of past matching runs for reproducibility."""
    q = db.query(MatchingRun)
    if trial_id:
        q = q.filter(MatchingRun.trial_id == trial_id)
    total = q.count()
    runs = q.order_by(MatchingRun.executed_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "run_id": r.id,
                "trial_id": r.trial_id,
                "disease": r.disease,
                "engine_version": r.engine_version,
                "criteria_version": r.criteria_version,
                "total_patients": r.total_patients,
                "potentially_eligible": r.potentially_eligible,
                "needs_review": r.needs_review,
                "ineligible": r.ineligible,
                "executed_at": r.executed_at.isoformat() if r.executed_at else None,
            }
            for r in runs
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }


@router.get("/runs/{run_id}", summary="Get a matching run's results")
def get_matching_run(
    run_id: str,
    status: str | None = Query(None, description="Filter by eligibility_status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Retrieve persisted eligibility results from a past matching run."""
    run = db.get(MatchingRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"Matching run '{run_id}' not found")

    q = db.query(EligibilityResult).filter_by(run_id=run_id)
    if status:
        q = q.filter(EligibilityResult.eligibility_status == status.upper())
    total = q.count()
    results = q.order_by(EligibilityResult.compatibility_score.desc()) \
               .offset((page - 1) * page_size).limit(page_size).all()

    return {
        "run_id": run_id,
        "trial_id": run.trial_id,
        "executed_at": run.executed_at.isoformat() if run.executed_at else None,
        "engine_version": run.engine_version,
        "items": [
            {
                "patient_id": r.patient_id,
                "eligibility_status": r.eligibility_status,
                "compatibility_score": r.compatibility_score,
                "passed": r.passed,
                "failed": r.failed,
                "unknown": r.unknown,
                "reasons": r.reasons,
            }
            for r in results
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }