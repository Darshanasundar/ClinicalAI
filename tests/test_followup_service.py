import pytest
from backend.app.services.followup_service import FollowUpService

@pytest.fixture
def service():
    return FollowUpService()

def test_initial_state_strict(service):
    state = service.get_trial_state("NCT04935801")
    assert state["current_day"] == 1
    assert state["progress_pct"] == 0
    assert state["completed_days"] == []
    assert state["unlocked_days"] == [1]

def test_get_expected_visits_dengue(service):
    visits = service.get_expected_visits("NCT04935801")
    assert len(visits) == 7
    assert visits[0]["status"] == "CURRENT"
    assert visits[1]["status"] == "LOCKED"

def test_cannot_complete_day_without_data(service):
    # Day 1 without data should fail
    with pytest.raises(ValueError) as excinfo:
        service.complete_trial_day("NCT04935801", 1)
    assert "Cannot complete Day 1" in str(excinfo.value)

    # Save Day 1 and complete
    service.batch_save_day_data("NCT04935801", 1)
    service.complete_trial_day("NCT04935801", 1)

    # Day 2 should fail because no data has been submitted for Day 2 yet
    with pytest.raises(ValueError) as excinfo2:
        service.complete_trial_day("NCT04935801", 2)
    assert "Cannot complete Day 2" in str(excinfo2.value)

def test_batch_save_and_complete_day(service):
    # Reset state for test
    service.reset_trial_data("NCT04935801")
    # Batch save Day 1 data
    service.batch_save_day_data("NCT04935801", 1)
    state = service.get_trial_state("NCT04935801")
    assert state["can_complete_current_day"] is True
    
    # Complete Day 1
    new_state = service.complete_trial_day("NCT04935801", 1)
    assert 1 in new_state["completed_days"]
    assert new_state["current_day"] == 2
    assert new_state["progress_pct"] == 14  # 1/7 = 14%
    assert 2 in new_state["unlocked_days"]

def test_withdrawn_patient_excluded(service):
    # Withdraw DEN005
    service.withdraw_patient("NCT04935801", "DEN005", "Subject withdrew consent")
    table = service.get_day_patient_table("NCT04935801", 1)
    assert table["total_enrolled"] == 10
    assert table["active_patients"] == 9
    assert table["withdrawn_patients"] == 1
    den5_row = next(r for r in table["patients"] if r["patient_id"] == "DEN005")
    assert den5_row["data_status"] == "Withdrawn"

def test_responder_evaluation(service):
    # Add Day 1 and Day 7 records for a responder patient
    service.add_followup_record({
        "patient_id": "DEN001",
        "trial_id": "NCT04935801",
        "trial_day": 1,
        "visit_name": "Day 1 (Baseline)",
        "platelets": 45000,
        "temperature": 39.2
    })
    service.add_followup_record({
        "patient_id": "DEN001",
        "trial_id": "NCT04935801",
        "trial_day": 7,
        "visit_name": "Day 7 (Final Assessment)",
        "platelets": 142000,
        "temperature": 36.8
    })
    timeline = service.get_patient_timeline("DEN001", "NCT04935801")
    response = timeline["response_evaluation"]
    assert response["status"] == "RESPONDER"
    assert response["achieved"] is True
    assert "ACHIEVED" in response["label"]
