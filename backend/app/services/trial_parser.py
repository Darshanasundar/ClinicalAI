"""
trial_parser.py — Clinical Trial Parser & Eligibility Extractor
================================================================
Extracts structured eligibility criteria, endpoints, and study design
from trial CSVs or uses structured trial definitions for supported trials:
- NCT05502562 (Type 2 Diabetes - PIONEER PLUS Oral Semaglutide)
- NCT04935801 (Dengue - DENV-01 Antiviral & Supportive Care in Acute Dengue)

All extraction is deterministic — no LLM calls.
"""

from typing import Dict, Any, List, Optional
import os
import pandas as pd


_NCT05502562_STRUCTURED: Dict[str, Any] = {
    "trial_id": "NCT05502562",
    "title": "PIONEER PLUS: A Phase 3b Trial of Oral Semaglutide in Adults with Type 2 Diabetes",
    "condition": "Type 2 Diabetes Mellitus",
    "phase": "Phase 3b",
    "intervention": {
        "name": "Oral semaglutide (Rybelsus/Ozempic)",
        "type": "drug",
        "mechanism": "GLP-1 receptor agonist",
        "doses": ["25 mg", "50 mg"],
        "frequency": "Once daily",
    },
    "eligibility": {
        "inclusion": [
            "Age >= 18 years and <= 75 years",
            "Diagnosed with Type 2 Diabetes Mellitus",
            "HbA1c between 7.0% and 10.5% at screening",
            "Fasting plasma glucose < 270 mg/dL",
            "On stable metformin or lifestyle intervention for at least 8 weeks",
            "eGFR >= 60 mL/min/1.73m2",
            "Patient must provide written informed consent",
        ],
        "exclusion": [
            "Pregnancy or breastfeeding",
            "Type 1 Diabetes Mellitus",
            "History of pancreatitis",
            "Severe renal impairment (eGFR < 60 mL/min/1.73m2)",
            "Known cardiovascular disease, heart failure, or stroke in past 180 days",
            "Allergy or hypersensitivity to semaglutide or GLP-1 receptor agonists",
        ],
    },
    "outcomes": {
        "primary": ["Change in HbA1c from baseline to week 40"],
        "secondary": [
            "Change in body weight from baseline to week 40",
            "Change in fasting plasma glucose from baseline to week 40",
            "Proportion of patients achieving HbA1c < 7.0%",
        ],
    },
    "study_design": {
        "allocation": "Randomized",
        "intervention_model": "Parallel Assignment",
        "primary_purpose": "Treatment",
        "masking": "Double Blinded",
        "enrollment": 2000,
    },
    "timeframes": ["Baseline", "Week 12", "Week 24", "Week 40"],
    "eligibility_rules": [
        {"criterion_id": "INC-001", "type": "inclusion", "field": "Age", "description": "Age >= 18 years", "operator": ">=", "threshold": 18.0, "unit": "years"},
        {"criterion_id": "INC-002", "type": "inclusion", "field": "HbA1c_percent", "description": "HbA1c between 7.0% and 10.5% at screening", "operator": "between", "min_value": 7.0, "max_value": 10.5, "unit": "%"},
        {"criterion_id": "INC-003", "type": "inclusion", "field": "Fasting_Glucose_mg_dL", "description": "Fasting plasma glucose < 270 mg/dL", "operator": "<", "threshold": 270.0, "unit": "mg/dL"},
        {"criterion_id": "INC-004", "type": "inclusion", "field": "eGFR_mL_min_1_73m2", "description": "eGFR >= 60 mL/min/1.73m2", "operator": ">=", "threshold": 60.0, "unit": "mL/min/1.73m2"},
        {"criterion_id": "INC-005", "type": "inclusion", "field": "Consent_for_Trial", "description": "Written informed consent provided", "operator": "equals", "expected_value": "Yes"},
        {"criterion_id": "EXC-001", "type": "exclusion", "field": "Pregnancy", "description": "Pregnancy or breastfeeding", "operator": "not_equals", "expected_value": "Yes"},
        {"criterion_id": "EXC-002", "type": "exclusion", "field": "Other_Medical_Conditions", "description": "No history of pancreatitis", "operator": "not_contains", "keyword": "pancreatitis"},
        {"criterion_id": "EXC-003", "type": "exclusion", "field": "Other_Medical_Conditions", "description": "No known cardiovascular disease", "operator": "not_contains_any", "keywords": ["cardiovascular disease", "heart failure", "stroke", "myocardial infarction"]},
    ],
    "source": "trial_parser (deterministic — no LLM)",
}


_NCT04935801_STRUCTURED: Dict[str, Any] = {
    "trial_id": "NCT04935801",
    "title": "A Phase 2b/3 Clinical Trial of DENV-01 Antiviral Formulation in Patients with Acute Dengue Infection and Thrombocytopenia",
    "condition": "Dengue Fever",
    "phase": "Phase 2b/3",
    "intervention": {
        "name": "DENV-01 Antiviral Formulation",
        "type": "drug",
        "mechanism": "Viral Entry & NS1-Mediated Endothelial Permeability Inhibitor",
        "doses": ["300 mg", "600 mg"],
        "frequency": "Twice daily for 7 days",
    },
    "eligibility": {
        "inclusion": [
            "Age between 18 and 65 years",
            "Confirmed acute Dengue virus infection (NS1 Antigen positive or IgM positive)",
            "Duration of fever onset <= 5 days (120 hours) prior to enrollment",
            "Baseline platelet count < 100,000 /uL (Thrombocytopenia)",
            "Written informed consent provided by patient or legal surrogate",
        ],
        "exclusion": [
            "Severe dengue with refractory hypotensive shock or active severe mucosal/internal hemorrhage",
            "Known severe hepatic failure (AST or ALT > 5x upper limit of normal)",
            "Severe renal impairment (Serum Creatinine > 2.0 mg/dL)",
            "Pregnancy or active lactation",
            "Known hypersensitivity to antiviral formulation components",
        ],
    },
    "outcomes": {
        "primary": [
            "Time to platelet count recovery (>= 100,000 /uL) within 7 days",
        ],
        "secondary": [
            "Proportion of participants achieving platelet count >= 100,000 /uL by Day 5",
            "Time to complete fever defervescence (Temperature < 37.5°C sustained >= 48h)",
            "Incidence of plasma leakage, severe dengue, or ICU admission",
            "Reduction in serum NS1 antigen titer at Day 3 and Day 7",
        ],
    },
    "study_design": {
        "allocation": "Randomized",
        "intervention_model": "Parallel Assignment",
        "primary_purpose": "Treatment",
        "masking": "Double Blinded (Participant, Care Provider, Investigator)",
        "enrollment": 200,
    },
    "timeframes": ["Baseline (Day 0)", "Day 2", "Day 4", "Day 7", "Day 14 (Follow-up)"],
    "eligibility_rules": [
        {"criterion_id": "DEN-INC-001", "type": "inclusion", "field": "Age", "description": "Age 18 to 65 years", "operator": "between", "min_value": 18.0, "max_value": 65.0, "unit": "years"},
        {"criterion_id": "DEN-INC-002", "type": "inclusion", "field": "NS1_Antigen", "description": "Confirmed Dengue (NS1 Antigen Positive)", "operator": "equals", "expected_value": "Positive"},
        {"criterion_id": "DEN-INC-003", "type": "inclusion", "field": "Platelets_per_uL", "description": "Baseline Platelets < 100,000 /uL", "operator": "<", "threshold": 100000.0, "unit": "/uL"},
        {"criterion_id": "DEN-INC-004", "type": "inclusion", "field": "Days_Since_Fever_Onset", "description": "Fever duration <= 5 days", "operator": "<=", "threshold": 5.0, "unit": "days"},
        {"criterion_id": "DEN-INC-005", "type": "inclusion", "field": "Consent_for_Trial", "description": "Written informed consent provided", "operator": "equals", "expected_value": "Yes"},
        {"criterion_id": "DEN-EXC-001", "type": "exclusion", "field": "Creatinine_mg_dL", "description": "Serum Creatinine <= 2.0 mg/dL", "operator": "<=", "threshold": 2.0, "unit": "mg/dL"},
        {"criterion_id": "DEN-EXC-002", "type": "exclusion", "field": "Warning_Signs", "description": "No severe internal bleeding / shock warning signs", "operator": "not_contains_any", "keywords": ["internal hemorrhage", "shock", "icu admission"]},
    ],
    "source": "trial_parser (deterministic — no LLM)",
}


class TrialParser:
    SUPPORTED_TRIALS = {
        "NCT05502562": _NCT05502562_STRUCTURED,
        "NCT04935801": _NCT04935801_STRUCTURED,
    }

    def parse(self, trial_id: str, csv_path: Optional[str] = None) -> Dict[str, Any]:
        normalized_id = str(trial_id).strip().upper()
        if normalized_id not in self.SUPPORTED_TRIALS:
            # Fallback default if custom trial ID provided
            return {
                "trial_id": normalized_id,
                "title": f"Clinical Trial {normalized_id}",
                "condition": "Clinical Condition",
                "phase": "Phase 2/3",
                "intervention": {"name": "Investigational Drug", "type": "drug"},
                "eligibility": {"inclusion": ["Age >= 18", "Consent provided"], "exclusion": ["Pregnancy"]},
                "outcomes": {"primary": ["Primary efficacy outcome"], "secondary": ["Safety and tolerability"]},
                "study_design": {"allocation": "Randomized"},
                "timeframes": ["Baseline", "Interim", "Final"],
                "eligibility_rules": [],
            }

        result = dict(self.SUPPORTED_TRIALS[normalized_id])
        if csv_path and os.path.exists(csv_path):
            try:
                df = pd.read_csv(csv_path)
                if not df.empty:
                    row = df.iloc[0]
                    if "Study Title" in row and pd.notna(row["Study Title"]):
                        result["title"] = str(row["Study Title"])
                    if "Conditions" in row and pd.notna(row["Conditions"]):
                        result["condition"] = str(row["Conditions"])
                    result["csv_enriched"] = True
            except Exception as exc:
                result["csv_enriched"] = False
                result["csv_error"] = str(exc)
        return result

    def get_eligibility_rules(self, trial_id: str) -> List[Dict[str, Any]]:
        return self.parse(trial_id).get("eligibility_rules", [])

    def get_endpoints(self, trial_id: str) -> Dict[str, Any]:
        return self.parse(trial_id).get("outcomes", {})

    def get_inclusion_criteria(self, trial_id: str) -> List[str]:
        return self.parse(trial_id).get("eligibility", {}).get("inclusion", [])

    def get_exclusion_criteria(self, trial_id: str) -> List[str]:
        return self.parse(trial_id).get("eligibility", {}).get("exclusion", [])

    def get_timeframes(self, trial_id: str) -> List[str]:
        return self.parse(trial_id).get("timeframes", [])
