"""
endpoint_service.py — Clinical Trial Endpoint Evaluation Service
================================================================
Purely deterministic Python mathematics — NO LLM calls.
Evaluates whether the primary/secondary endpoints of supported trials:
- NCT05502562 (Type 2 Diabetes: HbA1c, Body Weight, Fasting Glucose)
- NCT04935801 (Dengue: Platelet Count Recovery, Fever Resolution, NS1 Reduction)
are achieved based on observed baseline vs follow-up measurements.
"""

from typing import Dict, Any, List, Optional
import numpy as np


class EndpointService:
    DIABETES_PRIMARY = {
        "name": "Change in HbA1c from baseline to week 40",
        "type": "primary",
        "field_baseline": "HbA1c_percent",
        "field_followup": "HbA1c_percent",
        "unit": "%",
        "achievement_threshold": -1.0,
        "direction": "decrease",
    }

    DIABETES_SECONDARY = [
        {
            "name": "Change in body weight from baseline to week 40",
            "type": "secondary",
            "field_baseline": "Weight_kg",
            "field_followup": "Weight_kg",
            "unit": "kg",
            "achievement_threshold": -2.0,
            "direction": "decrease",
        },
        {
            "name": "Change in fasting plasma glucose from baseline to week 40",
            "type": "secondary",
            "field_baseline": "Fasting_Glucose_mg_dL",
            "field_followup": "Fasting_Glucose_mg_dL",
            "unit": "mg/dL",
            "achievement_threshold": -20.0,
            "direction": "decrease",
        },
        {
            "name": "Proportion achieving HbA1c < 7.0%",
            "type": "secondary",
            "field_baseline": "HbA1c_percent",
            "field_followup": "HbA1c_percent",
            "unit": "%",
            "achievement_threshold": 7.0,
            "direction": "target_below",
        },
    ]

    DENGUE_PRIMARY = {
        "name": "Time to Platelet Count Recovery (>= 100,000 /uL) by Day 7",
        "type": "primary",
        "field_baseline": "Platelets_per_uL",
        "field_followup": "Platelets_per_uL",
        "unit": "/uL",
        "achievement_threshold": 100000.0,
        "direction": "target_above",
    }

    DENGUE_SECONDARY = [
        {
            "name": "Fever Defervescence (Temperature < 37.5°C)",
            "type": "secondary",
            "field_baseline": "Temperature_C",
            "field_followup": "Temperature_C",
            "unit": "°C",
            "achievement_threshold": 37.5,
            "direction": "target_below",
        },
        {
            "name": "Hematocrit Stabilization (< 45%)",
            "type": "secondary",
            "field_baseline": "Hematocrit_percent",
            "field_followup": "Hematocrit_percent",
            "unit": "%",
            "achievement_threshold": 45.0,
            "direction": "target_below",
        },
    ]

    @property
    def PRIMARY_ENDPOINT(self):
        return self.DIABETES_PRIMARY

    @property
    def SECONDARY_ENDPOINTS(self):
        return self.DIABETES_SECONDARY

    @staticmethod
    def _safe_float(value: Any) -> Optional[float]:
        if value is None:
            return None
        try:
            v = float(str(value).replace(",", "").strip())
            return None if (v != v) else v
        except (ValueError, TypeError):
            return None

    def _evaluate_single(
        self,
        endpoint_def: Dict,
        baseline: Dict,
        followup: Dict,
    ) -> Dict:
        name = endpoint_def["name"]
        ep_type = endpoint_def.get("type", "primary")
        b_field = endpoint_def["field_baseline"]
        f_field = endpoint_def["field_followup"]
        unit = endpoint_def.get("unit", "")
        threshold = endpoint_def["achievement_threshold"]
        direction = endpoint_def["direction"]

        b_val = self._safe_float(baseline.get(b_field))
        f_val = self._safe_float(followup.get(f_field))

        if b_val is None or f_val is None:
            missing = []
            if b_val is None: missing.append(f"baseline {b_field}")
            if f_val is None: missing.append(f"followup {f_field}")
            return {
                "endpoint_name": name,
                "endpoint_type": ep_type,
                "baseline_value": b_val,
                "followup_value": f_val,
                "observed_change": None,
                "unit": unit,
                "result": "UNKNOWN",
                "threshold_used": threshold,
                "note": f"Missing data: {', '.join(missing)}.",
                "source": "endpoint_service (deterministic)",
            }

        change = round(f_val - b_val, 4)
        pct_change = round((change / b_val) * 100, 2) if b_val != 0 else 0.0

        if direction == "decrease":
            achieved = change <= threshold
        elif direction == "increase":
            achieved = change >= threshold
        elif direction == "target_below":
            achieved = f_val < threshold
        elif direction == "target_above":
            achieved = f_val >= threshold
        else:
            achieved = False

        return {
            "endpoint_name": name,
            "endpoint_type": ep_type,
            "baseline_value": b_val,
            "followup_value": f_val,
            "observed_change": change,
            "percentage_change": pct_change,
            "unit": unit,
            "result": "ACHIEVED" if achieved else "NOT_ACHIEVED",
            "threshold_used": threshold,
            "direction": direction,
            "source": "endpoint_service (deterministic)",
        }

    def evaluate_endpoint(
        self,
        baseline: Dict[str, Any],
        followup: Dict[str, Any],
        trial_id: str = "NCT05502562"
    ) -> Dict[str, Any]:
        """
        Backward compatible single patient evaluator expected by test_endpoint_service.py
        """
        is_dengue = "4935801" in str(trial_id) or "dengue" in str(baseline.get("Condition", "")).lower()
        primary_def = self.DENGUE_PRIMARY if is_dengue else self.DIABETES_PRIMARY
        secondary_defs = self.DENGUE_SECONDARY if is_dengue else self.DIABETES_SECONDARY

        primary_result = self._evaluate_single(primary_def, baseline, followup)
        secondary_results = [
            self._evaluate_single(defn, baseline, followup)
            for defn in secondary_defs
        ]

        return {
            "trial_id": trial_id,
            "primary": primary_result,
            "secondary": secondary_results,
            "disclaimer": "Endpoint evaluations are calculated deterministically based on protocol definitions."
        }

    def evaluate_endpoints(
        self,
        baseline: Dict[str, Any],
        followup: Dict[str, Any],
        trial_id: str = "NCT05502562"
    ) -> Dict[str, Any]:
        res = self.evaluate_endpoint(baseline, followup, trial_id)
        achieved_sec = sum(1 for r in res["secondary"] if r["result"] == "ACHIEVED")
        total_sec = len(res["secondary"])
        return {
            "trial_id": trial_id,
            "primary_endpoint": res["primary"],
            "secondary_endpoints": res["secondary"],
            "summary": {
                "primary_achieved": res["primary"]["result"] == "ACHIEVED",
                "secondary_achieved_count": achieved_sec,
                "secondary_total_count": total_sec,
                "secondary_achievement_ratio": round(achieved_sec / total_sec, 2) if total_sec else 0.0
            },
            "disclaimer": res["disclaimer"],
            "source": "endpoint_service (deterministic)",
        }

    def calculate_clinical_changes(
        self,
        baseline: Dict[str, Any],
        followup: Dict[str, Any]
    ) -> Dict[str, Any]:
        def calc(field, unit):
            b = self._safe_float(baseline.get(field))
            f = self._safe_float(followup.get(field))
            if b is not None and f is not None:
                return {"baseline": b, "followup": f, "change": round(f - b, 2), "unit": unit}
            return {"baseline": b, "followup": f, "change": None, "unit": unit}

        return {
            "hba1c_change": calc("HbA1c_percent", "%"),
            "weight_change": calc("Weight_kg", "kg"),
            "glucose_change": calc("Fasting_Glucose_mg_dL", "mg/dL"),
            "bmi_change": calc("BMI", "kg/m2"),
            "bp_systolic_change": calc("BP_Systolic_mmHg", "mmHg"),
            "source": "endpoint_service (deterministic)"
        }

    def evaluate_cohort_endpoints(
        self,
        cohort_data: List[Dict[str, Any]],
        trial_id: str = "NCT05502562"
    ) -> Dict[str, Any]:
        if not cohort_data:
            return {
                "trial_id": trial_id,
                "evaluable_count": 0,
                "primary": {},
                "secondary": []
            }

        is_dengue = "4935801" in str(trial_id)
        primary_def = self.DENGUE_PRIMARY if is_dengue else self.DIABETES_PRIMARY
        secondary_defs = self.DENGUE_SECONDARY if is_dengue else self.DIABETES_SECONDARY

        evaluable_count = len(cohort_data)
        primary_changes = []
        primary_baselines = []
        primary_followups = []
        primary_achieved = 0

        for item in cohort_data:
            base = item.get("baseline", {})
            foll = item.get("followup", {})
            res = self._evaluate_single(primary_def, base, foll)
            if res["result"] == "ACHIEVED":
                primary_achieved += 1
            if res.get("baseline_value") is not None: primary_baselines.append(res["baseline_value"])
            if res.get("followup_value") is not None: primary_followups.append(res["followup_value"])
            if res.get("observed_change") is not None: primary_changes.append(res["observed_change"])

        primary_summary = {
            "name": primary_def["name"],
            "type": "PRIMARY",
            "unit": primary_def.get("unit", ""),
            "mean_baseline": round(float(np.mean(primary_baselines)), 2) if primary_baselines else 0.0,
            "mean_followup": round(float(np.mean(primary_followups)), 2) if primary_followups else 0.0,
            "mean_change": round(float(np.mean(primary_changes)), 2) if primary_changes else 0.0,
            "evaluable_participants": evaluable_count,
            "achieved_count": primary_achieved,
            "achievement_rate_pct": round((primary_achieved / evaluable_count) * 100, 1) if evaluable_count else 0.0,
            "target_met": (primary_achieved / evaluable_count >= 0.60) if evaluable_count else False
        }

        secondary_summary = []
        for sec_def in secondary_defs:
            s_changes = []
            s_baselines = []
            s_followups = []
            s_achieved = 0
            for item in cohort_data:
                base = item.get("baseline", {})
                foll = item.get("followup", {})
                res = self._evaluate_single(sec_def, base, foll)
                if res["result"] == "ACHIEVED":
                    s_achieved += 1
                if res.get("baseline_value") is not None: s_baselines.append(res["baseline_value"])
                if res.get("followup_value") is not None: s_followups.append(res["followup_value"])
                if res.get("observed_change") is not None: s_changes.append(res["observed_change"])

            secondary_summary.append({
                "name": sec_def["name"],
                "type": "SECONDARY",
                "unit": sec_def.get("unit", ""),
                "mean_baseline": round(float(np.mean(s_baselines)), 2) if s_baselines else 0.0,
                "mean_followup": round(float(np.mean(s_followups)), 2) if s_followups else 0.0,
                "mean_change": round(float(np.mean(s_changes)), 2) if s_changes else 0.0,
                "evaluable_participants": evaluable_count,
                "achieved_count": s_achieved,
                "achievement_rate_pct": round((s_achieved / evaluable_count) * 100, 1) if evaluable_count else 0.0,
                "target_met": (s_achieved / evaluable_count >= 0.50) if evaluable_count else False
            })

        return {
            "trial_id": trial_id,
            "evaluable_count": evaluable_count,
            "primary": primary_summary,
            "secondary": secondary_summary
        }
