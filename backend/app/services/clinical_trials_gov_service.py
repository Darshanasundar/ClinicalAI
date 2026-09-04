"""
clinical_trials_gov_service.py — ClinicalTrials.gov API Client & Canonical Registry
==================================================================================
Provides:
1. Retrieval and ingestion of clinical trials via ClinicalTrials.gov API v2.
2. Canonical normalization of protocol data into structured trials with
   canonical criteria (`StructuredCriterion`).
3. Local caching for offline speed and demo reliability.
"""

import os
import json
import logging
import urllib.request
import urllib.error
from pathlib import Path
from typing import Dict, Any, List, Optional
from backend.app.services.canonical_criteria import StructuredCriterion

logger = logging.getLogger(__name__)

CACHE_DIR = Path(__file__).resolve().parent.parent / "data" / "trials"
CACHE_DIR.mkdir(parents=True, exist_ok=True)


# Pre-populated canonical trial definitions for offline demo resilience
_BUILTIN_TRIALS: Dict[str, Dict[str, Any]] = {
    "NCT05502562": {
        "trial_id": "NCT05502562",
        "title": "PIONEER PLUS: A Phase 3b Trial of Oral Semaglutide in Adults with Type 2 Diabetes",
        "condition": "Type 2 Diabetes Mellitus",
        "disease": "Type 2 Diabetes",
        "phase": "Phase 3b",
        "status": "COMPLETED",
        "brief_summary": "Evaluation of higher doses of oral semaglutide (25 mg and 50 mg once daily) compared to 14 mg in patients with type 2 diabetes inadequately controlled with metformin.",
        "intervention": {
            "name": "Oral semaglutide (Rybelsus)",
            "type": "Drug",
            "mechanism": "GLP-1 receptor agonist",
            "doses": ["25 mg", "50 mg"],
            "frequency": "Once daily"
        },
        "locations": ["All India Institute of Medical Sciences, New Delhi", "KEM Hospital, Mumbai"],
        "eligibility": {
            "inclusion": [
                "Age between 18 and 75 years",
                "Diagnosed with Type 2 Diabetes Mellitus for >= 180 days",
                "HbA1c between 7.0% and 10.5% at screening",
                "Fasting plasma glucose < 270 mg/dL",
                "eGFR >= 60 mL/min/1.73m2 (adequate renal function)",
                "Written informed consent provided"
            ],
            "exclusion": [
                "Pregnancy or active lactation",
                "Type 1 Diabetes Mellitus",
                "History of acute or chronic pancreatitis",
                "Recent cardiovascular disease, myocardial infarction, or stroke in past 180 days"
            ]
        },
        "structured_criteria": [
            {
                "criterion_id": "INC-001",
                "type": "inclusion",
                "field": "age",
                "operator": "between",
                "value": [18, 75],
                "unit": "years",
                "description": "Age between 18 and 75 years",
                "required": True
            },
            {
                "criterion_id": "INC-002",
                "type": "inclusion",
                "field": "hba1c",
                "operator": "between",
                "value": [7.0, 10.5],
                "unit": "%",
                "description": "HbA1c between 7.0% and 10.5% at screening",
                "required": True
            },
            {
                "criterion_id": "INC-003",
                "type": "inclusion",
                "field": "fasting_glucose",
                "operator": "less_than",
                "value": 270.0,
                "unit": "mg/dL",
                "description": "Fasting plasma glucose < 270 mg/dL",
                "required": True
            },
            {
                "criterion_id": "INC-004",
                "type": "inclusion",
                "field": "egfr",
                "operator": "greater_than_or_equal",
                "value": 60.0,
                "unit": "mL/min/1.73m2",
                "description": "eGFR >= 60 mL/min/1.73m2 (adequate renal function)",
                "required": True
            },
            {
                "criterion_id": "INC-005",
                "type": "inclusion",
                "field": "consent",
                "operator": "is_true",
                "value": True,
                "description": "Written informed consent provided",
                "required": True
            },
            {
                "criterion_id": "INC-006",
                "type": "inclusion",
                "field": "has_type_2_diabetes",
                "operator": "is_true",
                "value": True,
                "description": "Diagnosed with Type 2 Diabetes Mellitus",
                "required": True
            },
            {
                "criterion_id": "EXC-001",
                "type": "exclusion",
                "field": "pregnant",
                "operator": "is_true",
                "value": True,
                "description": "Pregnancy or active breastfeeding",
                "required": True
            },
            {
                "criterion_id": "EXC-002",
                "type": "exclusion",
                "field": "history_of_pancreatitis",
                "operator": "is_true",
                "value": True,
                "description": "History of acute or chronic pancreatitis",
                "required": True
            },
            {
                "criterion_id": "EXC-003",
                "type": "exclusion",
                "field": "cardiovascular_disease",
                "operator": "is_true",
                "value": True,
                "description": "Recent cardiovascular disease, heart failure, or stroke in past 180 days",
                "required": True
            },
            {
                "criterion_id": "EXC-004",
                "type": "exclusion",
                "field": "has_type_1_diabetes",
                "operator": "is_true",
                "value": True,
                "description": "Type 1 Diabetes Mellitus diagnosis",
                "required": True
            }
        ],
        "outcomes": {
            "primary": ["Change in HbA1c from baseline to week 40"],
            "secondary": [
                "Change in body weight from baseline to week 40",
                "Change in fasting plasma glucose from baseline to week 40",
                "Proportion of patients achieving HbA1c < 7.0%"
            ]
        },
        "study_design": {
            "allocation": "Randomized",
            "intervention_model": "Parallel Assignment",
            "primary_purpose": "Treatment",
            "masking": "Double Blinded",
            "enrollment": 2000
        },
        "timeframes": ["Baseline", "Week 12", "Week 24", "Week 40"]
    },
    "NCT04935801": {
        "trial_id": "NCT04935801",
        "title": "Phase 2 Evaluation of DENV-01 Antiviral Formulation in Acute Dengue and Thrombocytopenia",
        "condition": "Dengue Fever",
        "disease": "Dengue",
        "phase": "Phase 2",
        "status": "COMPLETED",
        "brief_summary": "Longitudinal evaluation of DENV-01 oral formulation vs standard supportive care for acceleration of platelet recovery and viral clearance in acute dengue.",
        "intervention": {
            "name": "DENV-01 Antiviral Formulation",
            "type": "Drug",
            "mechanism": "Viral Entry & NS1-Mediated Endothelial Permeability Inhibitor",
            "doses": ["300 mg", "600 mg"],
            "frequency": "Twice daily for 7 days"
        },
        "locations": ["Siriraj Hospital Clinical Research Centre, Bangkok", "National Institute of Virology, Pune"],
        "eligibility": {
            "inclusion": [
                "Age between 18 and 65 years",
                "Confirmed acute Dengue virus infection (NS1 positive or IgM positive)",
                "Fever onset <= 5 days prior to screening",
                "Platelet count < 100,000 /uL (thrombocytopenia)",
                "Written informed consent provided"
            ],
            "exclusion": [
                "Severe dengue with refractory hypotensive shock or internal hemorrhage",
                "Severe hepatic failure (ALT or AST > 5x ULN)",
                "Pregnancy or active lactation"
            ]
        },
        "structured_criteria": [
            {
                "criterion_id": "INC-001",
                "type": "inclusion",
                "field": "age",
                "operator": "between",
                "value": [18, 65],
                "unit": "years",
                "description": "Age between 18 and 65 years",
                "required": True
            },
            {
                "criterion_id": "INC-002",
                "type": "inclusion",
                "field": "has_dengue_infection",
                "operator": "is_true",
                "value": True,
                "description": "Confirmed acute Dengue virus infection (NS1 positive or IgM positive)",
                "required": True
            },
            {
                "criterion_id": "INC-003",
                "type": "inclusion",
                "field": "fever_duration_days",
                "operator": "less_than_or_equal",
                "value": 5.0,
                "unit": "days",
                "description": "Fever duration <= 5 days prior to screening",
                "required": True
            },
            {
                "criterion_id": "INC-004",
                "type": "inclusion",
                "field": "platelet_count",
                "operator": "less_than",
                "value": 100000.0,
                "unit": "/uL",
                "description": "Baseline platelet count < 100,000 /uL (thrombocytopenia)",
                "required": True
            },
            {
                "criterion_id": "INC-005",
                "type": "inclusion",
                "field": "consent",
                "operator": "is_true",
                "value": True,
                "description": "Written informed consent provided",
                "required": True
            },
            {
                "criterion_id": "EXC-001",
                "type": "exclusion",
                "field": "severe_dengue_or_shock",
                "operator": "is_true",
                "value": True,
                "description": "Severe dengue, refractory shock, or severe haemorrhage",
                "required": True
            },
            {
                "criterion_id": "EXC-002",
                "type": "exclusion",
                "field": "hepatic_failure",
                "operator": "is_true",
                "value": True,
                "description": "Severe hepatic failure or ALT/AST > 5x ULN",
                "required": True
            },
            {
                "criterion_id": "EXC-003",
                "type": "exclusion",
                "field": "pregnant",
                "operator": "is_true",
                "value": True,
                "description": "Pregnancy or active lactation",
                "required": True
            }
        ],
        "outcomes": {
            "primary": ["Time to platelet count recovery (>= 100,000 /uL) within 7 days"],
            "secondary": [
                "Proportion of participants achieving platelet count >= 100,000 /uL by Day 5",
                "Time to complete fever defervescence (< 37.5°C sustained >= 48h)",
                "Clearance of serum NS1 antigen by Day 5"
            ]
        },
        "study_design": {
            "allocation": "Randomized",
            "intervention_model": "Parallel Assignment",
            "primary_purpose": "Treatment",
            "masking": "Double Blinded",
            "enrollment": 180
        },
        "timeframes": ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
    },
    "NCT03552718": {
        "trial_id": "NCT03552718",
        "title": "PIONEER 1: Efficacy and Safety of Oral Semaglutide Monotherapy in Patients with Type 2 Diabetes",
        "condition": "Type 2 Diabetes Mellitus",
        "disease": "Type 2 Diabetes",
        "phase": "Phase 3a",
        "status": "COMPLETED",
        "brief_summary": "Monotherapy evaluation of oral semaglutide 3mg, 7mg, and 14mg vs placebo in diet-treated patients with type 2 diabetes.",
        "intervention": {
            "name": "Oral Semaglutide 3mg, 7mg, 14mg",
            "type": "Drug",
            "mechanism": "GLP-1 receptor agonist",
            "doses": ["3 mg", "7 mg", "14 mg"],
            "frequency": "Once daily"
        },
        "locations": ["Global Multi-Center Sites"],
        "eligibility": {
            "inclusion": [
                "Age between 18 and 80 years",
                "Diagnosed Type 2 Diabetes managed with diet and exercise",
                "HbA1c between 7.0% and 9.5%",
                "Written informed consent provided"
            ],
            "exclusion": [
                "Pregnancy or active lactation",
                "History of pancreatitis",
                "Estimated GFR < 30 mL/min/1.73m2"
            ]
        },
        "structured_criteria": [
            {
                "criterion_id": "INC-001",
                "type": "inclusion",
                "field": "age",
                "operator": "between",
                "value": [18, 80],
                "unit": "years",
                "description": "Age between 18 and 80 years",
                "required": True
            },
            {
                "criterion_id": "INC-002",
                "type": "inclusion",
                "field": "hba1c",
                "operator": "between",
                "value": [7.0, 9.5],
                "unit": "%",
                "description": "HbA1c between 7.0% and 9.5%",
                "required": True
            },
            {
                "criterion_id": "INC-003",
                "type": "inclusion",
                "field": "consent",
                "operator": "is_true",
                "value": True,
                "description": "Written informed consent provided",
                "required": True
            },
            {
                "criterion_id": "EXC-001",
                "type": "exclusion",
                "field": "pregnant",
                "operator": "is_true",
                "value": True,
                "description": "Pregnancy or active lactation",
                "required": True
            },
            {
                "criterion_id": "EXC-002",
                "type": "exclusion",
                "field": "history_of_pancreatitis",
                "operator": "is_true",
                "value": True,
                "description": "History of acute or chronic pancreatitis",
                "required": True
            }
        ],
        "outcomes": {
            "primary": ["Mean HbA1c change from baseline at week 26"],
            "secondary": ["Body weight change from baseline at week 26"]
        },
        "study_design": {
            "allocation": "Randomized",
            "intervention_model": "Parallel Assignment",
            "primary_purpose": "Treatment",
            "enrollment": 703
        },
        "timeframes": ["Baseline", "Week 12", "Week 26"]
    }
}


class ClinicalTrialsGovService:
    """
    Service for ingesting and serving standardized clinical trial dossiers.
    """

    def __init__(self):
        self._ensure_cache()

    def _ensure_cache(self):
        """Pre-populates the cache directory with built-in trials if not present."""
        for tid, tdata in _BUILTIN_TRIALS.items():
            cache_file = CACHE_DIR / f"{tid}.json"
            if not cache_file.exists():
                try:
                    with open(cache_file, "w", encoding="utf-8") as f:
                        json.dump(tdata, f, indent=2)
                except Exception as e:
                    logger.warning(f"Could not write cache file {cache_file}: {e}")

    def list_available_trials(self) -> List[Dict[str, Any]]:
        """
        Lists all available trials currently in the registry/cache.
        """
        trials = []
        # First load from CACHE_DIR
        for f in CACHE_DIR.glob("*.json"):
            try:
                with open(f, "r", encoding="utf-8") as fp:
                    data = json.load(fp)
                    trials.append(self._summary_dict(data))
            except Exception:
                continue

        # If cache was empty or missing, load built-in
        if not trials:
            for tdata in _BUILTIN_TRIALS.values():
                trials.append(self._summary_dict(tdata))

        # Sort with NCT05502562 and NCT04935801 at top
        priority = {"NCT05502562": 0, "NCT04935801": 1, "NCT03552718": 2}
        trials.sort(key=lambda t: priority.get(t["trial_id"], 99))
        return trials

    def get_trial(self, trial_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieves full structured trial by NCT ID.
        Checks:
        1. Local cache
        2. Built-in registry
        3. ClinicalTrials.gov API v2 online fetch
        """
        normalized_id = str(trial_id or "").strip().upper()
        cache_file = CACHE_DIR / f"{normalized_id}.json"

        # 1. Local cache
        if cache_file.exists():
            try:
                with open(cache_file, "r", encoding="utf-8") as fp:
                    return json.load(fp)
            except Exception as e:
                logger.warning(f"Error reading cache {cache_file}: {e}")

        # 2. Built-in registry
        if normalized_id in _BUILTIN_TRIALS:
            tdata = _BUILTIN_TRIALS[normalized_id]
            self._save_to_cache(normalized_id, tdata)
            return tdata

        # 3. Live API fetch from ClinicalTrials.gov API v2
        fetched = self.fetch_from_api(normalized_id)
        if fetched:
            self._save_to_cache(normalized_id, fetched)
            return fetched

        return None

    def fetch_from_api(self, nct_id: str) -> Optional[Dict[str, Any]]:
        """
        Fetches trial record directly from ClinicalTrials.gov API v2.
        Endpoint: https://clinicaltrials.gov/api/v2/studies/{nct_id}
        """
        url = f"https://clinicaltrials.gov/api/v2/studies/{nct_id}"
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "ClinicalAI-Prototype/1.0", "Accept": "application/json"}
        )

        try:
            with urllib.request.urlopen(req, timeout=8) as response:
                if response.status == 200:
                    raw_data = json.loads(response.read().decode("utf-8"))
                    return self._normalize_clinicaltrials_gov_v2(nct_id, raw_data)
        except Exception as e:
            logger.info(f"ClinicalTrials.gov API fetch skipped for {nct_id}: {e}")
            return None

    def _normalize_clinicaltrials_gov_v2(self, nct_id: str, raw: Dict[str, Any]) -> Dict[str, Any]:
        protocol = raw.get("protocolSection", {})
        id_mod = protocol.get("identificationModule", {})
        status_mod = protocol.get("statusModule", {})
        design_mod = protocol.get("designModule", {})
        elig_mod = protocol.get("eligibilityModule", {})
        arms_mod = protocol.get("armsInterventionsModule", {})
        outcomes_mod = protocol.get("outcomesModule", {})

        title = id_mod.get("officialTitle") or id_mod.get("briefTitle") or f"Clinical Study {nct_id}"
        conditions = protocol.get("conditionsModule", {}).get("conditions", ["Medical Research"])
        primary_condition = conditions[0] if conditions else "General Medical Condition"

        interventions = arms_mod.get("interventions", [])
        int_name = interventions[0].get("name", "Investigational Intervention") if interventions else "Protocol Therapy"

        min_age_str = elig_mod.get("minimumAge", "18 Years")
        max_age_str = elig_mod.get("maximumAge", "75 Years")
        min_age = 18.0
        max_age = 75.0
        try:
            min_age = float(min_age_str.split()[0])
        except Exception:
            pass
        try:
            max_age = float(max_age_str.split()[0])
        except Exception:
            pass

        criteria_text = elig_mod.get("eligibilityCriteria", "")
        inclusion_lines = []
        exclusion_lines = []
        current_section = "inclusion"
        for line in criteria_text.splitlines():
            clean = line.strip()
            if not clean:
                continue
            if "inclusion criteria" in clean.lower():
                current_section = "inclusion"
                continue
            if "exclusion criteria" in clean.lower():
                current_section = "exclusion"
                continue
            if current_section == "inclusion":
                inclusion_lines.append(clean)
            else:
                exclusion_lines.append(clean)

        primary_outcomes = [o.get("measure", "") for o in outcomes_mod.get("primaryOutcomes", []) if o.get("measure")]

        normalized = {
            "trial_id": nct_id,
            "title": title,
            "condition": primary_condition,
            "disease": primary_condition,
            "phase": design_mod.get("phases", ["Phase 2/3"])[0] if design_mod.get("phases") else "Phase 2/3",
            "status": status_mod.get("overallStatus", "COMPLETED"),
            "brief_summary": protocol.get("descriptionModule", {}).get("briefSummary", ""),
            "intervention": {
                "name": int_name,
                "type": interventions[0].get("type", "Drug") if interventions else "Drug"
            },
            "eligibility": {
                "inclusion": inclusion_lines[:10] or [f"Age between {int(min_age)} and {int(max_age)} years", "Written informed consent"],
                "exclusion": exclusion_lines[:10] or ["Pregnancy or breastfeeding", "Severe organ impairment"]
            },
            "structured_criteria": [
                {
                    "criterion_id": "INC-001",
                    "type": "inclusion",
                    "field": "age",
                    "operator": "between",
                    "value": [min_age, max_age],
                    "unit": "years",
                    "description": f"Age between {int(min_age)} and {int(max_age)} years",
                    "required": True
                },
                {
                    "criterion_id": "INC-002",
                    "type": "inclusion",
                    "field": "consent",
                    "operator": "is_true",
                    "value": True,
                    "description": "Written informed consent provided",
                    "required": True
                },
                {
                    "criterion_id": "EXC-001",
                    "type": "exclusion",
                    "field": "pregnant",
                    "operator": "is_true",
                    "value": True,
                    "description": "Pregnancy or active lactation",
                    "required": True
                }
            ],
            "outcomes": {
                "primary": primary_outcomes or ["Primary Endpoint Measurement"],
                "secondary": []
            },
            "study_design": {
                "allocation": design_mod.get("designInfo", {}).get("allocation", "Randomized"),
                "primary_purpose": "Treatment",
                "enrollment": design_mod.get("enrollmentInfo", {}).get("count", 200)
            },
            "timeframes": ["Baseline", "Completion"]
        }
        return normalized

    def _save_to_cache(self, nct_id: str, data: Dict[str, Any]):
        cache_file = CACHE_DIR / f"{nct_id}.json"
        try:
            with open(cache_file, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            logger.warning(f"Failed to cache trial {nct_id}: {e}")

    def _summary_dict(self, t: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "trial_id": t.get("trial_id"),
            "title": t.get("title"),
            "condition": t.get("condition"),
            "disease": t.get("disease") or t.get("condition"),
            "phase": t.get("phase", "Phase 2/3"),
            "status": t.get("status", "COMPLETED"),
            "intervention": t.get("intervention", {}).get("name", "Standard Arm"),
            "criteria_count": len(t.get("structured_criteria", [])),
            "timeframes": t.get("timeframes", []),
            "enrollment_target": t.get("study_design", {}).get("enrollment", 200)
        }
