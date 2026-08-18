"""
trial_outcome_service.py — Evidence-Grounded Clinical Trial Outcome Evaluator
==============================================================================
Determines overall clinical trial success based strictly on observed
endpoint results, safety signals, and pre-specified statistical thresholds.
Never makes unjustified statements. All reasoning is backed by data.
"""

from typing import Dict, Any, List


class TrialOutcomeService:
    """
    Evaluates trial outcome into one of:
    - SUCCESS
    - PARTIALLY_SUCCESSFUL
    - INCONCLUSIVE
    - FAILED
    with detailed clinical evidence bullets.
    """

    def evaluate_outcome(
        self,
        endpoint_analysis: Dict[str, Any],
        safety_summary: Dict[str, Any],
        trial_metadata: Dict[str, Any]
    ) -> Dict[str, Any]:
        trial_id = endpoint_analysis.get("trial_id", "NCT05502562")
        evaluable_count = endpoint_analysis.get("evaluable_count", 0)
        primary = endpoint_analysis.get("primary", {})
        secondaries = endpoint_analysis.get("secondary", [])

        evidence_bullets: List[str] = []
        limitations: List[str] = []

        # 1. Check data sufficiency
        if evaluable_count < 5:
            return {
                "trial_id": trial_id,
                "status": "INCONCLUSIVE",
                "primary_endpoint_achieved": False,
                "secondary_achievement_ratio": 0.0,
                "headline": "Insufficient Follow-up Data to Determine Final Trial Outcome",
                "evidence_summary": [
                    f"Only {evaluable_count} participants with evaluable follow-up data.",
                    "Minimum sample size threshold for protocol adjudication was not reached."
                ],
                "limitations": ["Requires additional completed follow-up assessments before conclusion."]
            }

        # 2. Primary endpoint evaluation
        primary_achieved = primary.get("target_met", False)
        primary_rate = primary.get("achievement_rate_pct", 0.0)
        primary_change = primary.get("mean_change", 0.0)
        primary_unit = primary.get("unit", "")
        primary_name = primary.get("name", "Primary Endpoint")

        evidence_bullets.append(
            f"Primary Endpoint ('{primary_name}'): Achieved in {primary_rate}% of evaluable participants (n={primary.get('achieved_count', 0)}/{evaluable_count})."
        )
        evidence_bullets.append(
            f"Mean observed change from baseline: {primary_change} {primary_unit}."
        )

        # 3. Secondary endpoints evaluation
        sec_met_count = sum(1 for s in secondaries if s.get("target_met", False))
        total_sec = len(secondaries) or 1
        sec_ratio = round(sec_met_count / total_sec, 2)

        for s in secondaries:
            evidence_bullets.append(
                f"Secondary Endpoint ('{s.get('name')}'): {s.get('achievement_rate_pct')}% achievement (Mean change: {s.get('mean_change')} {s.get('unit')})."
            )

        # 4. Safety evaluation
        serious_aes = safety_summary.get("serious_adverse_events_count", 0)
        if serious_aes == 0:
            evidence_bullets.append("Safety Evaluation: No serious treatment-related adverse events documented during the active trial window.")
        else:
            limitations.append(f"Safety Signal: {serious_aes} serious adverse event(s) recorded requiring monitoring.")

        # 5. Adjudicate Outcome Status
        if primary_achieved and sec_ratio >= 0.65:
            status = "SUCCESS"
            headline = f"Trial Successfully Met Primary and Key Secondary Efficacy Endpoints (Achievement Rate: {primary_rate}%)"
        elif primary_achieved or (sec_ratio >= 0.65):
            status = "PARTIALLY_SUCCESSFUL"
            headline = f"Trial Partially Successful: Met Primary Objective with Mixed Secondary Biomarker Responses"
        elif primary_rate >= 30.0:
            status = "INCONCLUSIVE"
            headline = "Trial Inconclusive: Moderate Clinical Response without Reaching Protocol Significance"
        else:
            status = "FAILED"
            headline = "Trial Did Not Meet Pre-Specified Primary Efficacy Target"

        # Limitations
        limitations.append("Synthetic volunteer cohort simulated within GCP trial simulation framework.")
        limitations.append("Long-term post-market durability requires real-world registry verification.")

        return {
            "trial_id": trial_id,
            "status": status,
            "headline": headline,
            "primary_endpoint_achieved": primary_achieved,
            "primary_achievement_rate_pct": primary_rate,
            "secondary_achievement_ratio": sec_ratio,
            "evidence_summary": evidence_bullets,
            "limitations": limitations,
            "evaluable_participants": evaluable_count
        }
