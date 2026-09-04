from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from pathlib import Path
import pandas as pd

router = APIRouter()

PROJECT_ROOT = Path(__file__).resolve().parents[3]

DIABETES_CSV = PROJECT_ROOT / "synthetic_type2_diabetes_trial_volunteers_400.csv"
if not DIABETES_CSV.exists():
    DIABETES_CSV = PROJECT_ROOT / "synthetic_type2_diabetes_trial_volunteers_200.csv"

DENGUE_CSV = PROJECT_ROOT / "synthetic_dengue_trial_volunteers_200.csv"

# In-memory storage for newly added volunteers during session
_ADDED_VOLUNTEERS: List[Dict[str, Any]] = []


# ============================================================
# PYDANTIC SCHEMA FOR NEW VOLUNTEER
# ============================================================

class NewVolunteerSchema(BaseModel):
    patient_id: Optional[str] = None
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    email: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    blood_group: Optional[str] = "O+"
    disease: str = "Type 2 Diabetes" # or "Dengue"
    age: int
    gender: str
    location: str
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    blood_pressure: Optional[str] = "120/80"
    consent_for_trial: str = "Yes"
    
    # Diabetes specific
    hba1c_percent: Optional[float] = None
    fasting_glucose_mg_dL: Optional[float] = None
    egfr_mL_min: Optional[float] = None
    current_medication: Optional[str] = "Metformin"
    other_conditions: Optional[str] = "None reported"
    
    # Dengue specific
    days_since_fever: Optional[int] = None
    temperature_c: Optional[float] = None
    platelets_per_uL: Optional[int] = None
    ns1_antigen: Optional[str] = "Positive"
    warning_signs: Optional[str] = "None"


# ============================================================
# LOAD PATIENT DATASET
# ============================================================

def load_patients(disease: str = "type2_diabetes") -> pd.DataFrame:
    """
    Load patients dataframe based on disease selection.
    disease can be 'type2_diabetes', 'diabetes', 'dengue', or 'all'.
    """
    normalized_disease = disease.lower().replace(" ", "").replace("_", "").replace("-", "")
    
    dfs = []
    if "dengue" in normalized_disease or normalized_disease == "all":
        if DENGUE_CSV.exists():
            df_d = pd.read_csv(DENGUE_CSV)
            df_d.columns = df_d.columns.astype(str).str.strip()
            df_d["_disease"] = "Dengue"
            dfs.append(df_d)
            
    if "diab" in normalized_disease or normalized_disease == "all" or not dfs:
        if DIABETES_CSV.exists():
            df_diab = pd.read_csv(DIABETES_CSV)
            df_diab.columns = df_diab.columns.astype(str).str.strip()
            df_diab["_disease"] = "Type 2 Diabetes"
            dfs.append(df_diab)

    if not dfs:
        raise HTTPException(
            status_code=404,
            detail="No patient datasets available"
        )
        
    combined = pd.concat(dfs, ignore_index=True)
    if "Patient_ID" in combined.columns:
        combined["Patient_ID"] = combined["Patient_ID"].astype(str).str.strip()
        
    # Append any runtime added volunteers matching the disease
    if _ADDED_VOLUNTEERS:
        added_df = pd.DataFrame(_ADDED_VOLUNTEERS)
        if not added_df.empty:
            if "all" in normalized_disease:
                combined = pd.concat([combined, added_df], ignore_index=True)
            elif "dengue" in normalized_disease:
                dengue_added = added_df[added_df.get("_disease", "").str.lower().str.contains("dengue")]
                if not dengue_added.empty:
                    combined = pd.concat([combined, dengue_added], ignore_index=True)
            elif "diab" in normalized_disease:
                diab_added = added_df[added_df.get("_disease", "").str.lower().str.contains("diab")]
                if not diab_added.empty:
                    combined = pd.concat([combined, diab_added], ignore_index=True)

    # Ensure Phone Number and Email are populated
    if "Phone_Number" not in combined.columns:
        combined["Phone_Number"] = combined["Patient_ID"].apply(lambda pid: f"+91 9820{abs(hash(str(pid))) % 89999 + 10000}")
    else:
        combined["Phone_Number"] = combined["Phone_Number"].fillna(combined["Patient_ID"].apply(lambda pid: f"+91 9820{abs(hash(str(pid))) % 89999 + 10000}"))

    if "Email" not in combined.columns:
        combined["Email"] = combined["Patient_ID"].apply(lambda pid: f"{str(pid).lower()}@clinicaltrial.org")
    else:
        combined["Email"] = combined["Email"].fillna(combined["Patient_ID"].apply(lambda pid: f"{str(pid).lower()}@clinicaltrial.org"))

    return combined


# ============================================================
# NORMALIZE PATIENT ID
# ============================================================

def normalize_id(value: Any) -> str:
    return (
        str(value)
        .strip()
        .lower()
        .replace("-", "")
        .replace("_", "")
        .replace(" ", "")
    )


# ============================================================
# LOAD SINGLE PATIENT
# ============================================================

def _load_patient(patient_id: str) -> Dict[str, Any]:
    # Check all datasets
    df = load_patients(disease="all")
    requested_id = normalize_id(patient_id)
    normalized_ids = df["Patient_ID"].apply(normalize_id)
    rows = df[normalized_ids == requested_id]

    if rows.empty:
        raise HTTPException(
            status_code=404,
            detail=f"Patient '{patient_id}' not found"
        )

    patient_data = rows.iloc[0].to_dict()
    return {
        key: (None if pd.isna(value) else value)
        for key, value in patient_data.items()
    }


# ============================================================
# GET ALL PATIENTS
# ============================================================

@router.get("/")
def get_all_patients(
    disease: str = Query("type2_diabetes", description="type2_diabetes | dengue | all"),
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(50, ge=1, le=200, description="Records per page"),
    gender: str | None = Query(None, description="Filter by gender (Male/Female/Other)"),
    min_age: float | None = Query(None, ge=0),
    max_age: float | None = Query(None, le=130),
    sort_by: str = Query("Patient_ID", description="Column to sort by"),
):
    """Return paginated, filtered list of patients."""
    df = load_patients(disease=disease)

    # Filtering
    if gender:
        df = df[df.get("Gender", pd.Series(dtype=str)).str.lower() == gender.lower()]
    if min_age is not None and "Age" in df.columns:
        df = df[df["Age"] >= min_age]
    if max_age is not None and "Age" in df.columns:
        df = df[df["Age"] <= max_age]

    total = len(df)

    # Sorting
    if sort_by in df.columns:
        df = df.sort_values(sort_by)

    # Pagination
    start = (page - 1) * page_size
    end = start + page_size
    page_df = df.iloc[start:end].fillna("Unknown")

    return {
        "items": page_df.to_dict(orient="records"),
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }



# ============================================================
# GET SUMMARY STATS
# ============================================================

@router.get("/summary/stats")
def get_volunteer_stats(disease: str = Query("type2_diabetes")):
    df = load_patients(disease=disease)
    total = len(df)
    
    # Calculate eligibility counts
    eligible = 0
    needs_review = 0
    ineligible = 0
    
    for _, row in df.iterrows():
        elig = str(row.get("Potential_Eligibility", "")).lower()
        if "potentially eligible" in elig or elig == "eligible":
            eligible += 1
        elif "needs review" in elig:
            needs_review += 1
        else:
            ineligible += 1
            
    return {
        "total_volunteers": total,
        "eligible": eligible,
        "needs_review": needs_review,
        "ineligible": ineligible,
        "enrolled": int(total * 0.45), # representative active enrolled count
        "completed_trials": int(total * 0.28),
        "disease": disease
    }


# ============================================================
# ADD NEW VOLUNTEER
# ============================================================

@router.post("/", response_model=Dict[str, Any])
def add_new_volunteer(v: NewVolunteerSchema):
    disease_str = v.disease
    is_dengue = "dengue" in disease_str.lower()
    
    # Generate Patient ID if not provided
    if not v.patient_id:
        prefix = "DEN" if is_dengue else "DM"
        existing_df = load_patients(disease="dengue" if is_dengue else "type2_diabetes")
        new_num = len(existing_df) + 1 + len(_ADDED_VOLUNTEERS)
        patient_id = f"{prefix}{new_num:03d}"
    else:
        patient_id = v.patient_id.strip()

    # Calculate BMI if height and weight available
    bmi = None
    if v.height_cm and v.weight_kg and v.height_cm > 0:
        bmi = round(v.weight_kg / ((v.height_cm / 100) ** 2), 1)

    record: Dict[str, Any] = {
        "Patient_ID": patient_id,
        "Full_Name": v.full_name or f"Volunteer {patient_id}",
        "Phone_Number": v.phone_number or "+91 98200 12345",
        "Email": v.email or f"{patient_id.lower()}@clinicaltrial.org",
        "Emergency_Contact_Name": v.emergency_contact_name or "Family Contact",
        "Emergency_Contact_Phone": v.emergency_contact_phone or "+91 98200 99999",
        "Blood_Group": v.blood_group or "O+",
        "Age": v.age,
        "Gender": v.gender,
        "Location": v.location,
        "Height_cm": v.height_cm,
        "Weight_kg": v.weight_kg,
        "BMI": bmi,
        "Blood_Pressure_mmHg": v.blood_pressure,
        "Consent_for_Trial": v.consent_for_trial,
        "_disease": "Dengue" if is_dengue else "Type 2 Diabetes"
    }

    if is_dengue:
        record.update({
            "Condition": "Dengue Fever",
            "Days_Since_Fever_Onset": v.days_since_fever or 2,
            "Temperature_C": v.temperature_c or 38.5,
            "Platelets_per_uL": v.platelets_per_uL or 65000,
            "NS1_Antigen": v.ns1_antigen or "Positive",
            "Warning_Signs": v.warning_signs or "None",
            "Trial_ID": "NCT04935801",
            "Potential_Eligibility": "Potentially Eligible" if (v.consent_for_trial == "Yes" and (v.platelets_per_uL or 65000) < 100000) else "Needs Review",
            "Overall_Match_Score_percent": 92.5 if v.consent_for_trial == "Yes" else 50.0
        })
    else:
        record.update({
            "Diabetes_Type": "Type 2 Diabetes",
            "HbA1c_percent": v.hba1c_percent or 8.2,
            "Fasting_Glucose_mg_dL": v.fasting_glucose_mg_dL or 155,
            "eGFR_mL_min_1_73m2": v.egfr_mL_min or 85,
            "Current_Medication": v.current_medication or "Metformin",
            "Other_Medical_Conditions": v.other_conditions or "None reported",
            "Trial_ID": "NCT05502562",
            "Potential_Eligibility": "Potentially Eligible" if (v.consent_for_trial == "Yes" and 7.0 <= (v.hba1c_percent or 8.2) <= 10.5) else "Needs Review",
            "Overall_Match_Score_percent": 95.0 if v.consent_for_trial == "Yes" else 55.0
        })

    _ADDED_VOLUNTEERS.append(record)
    return {
        "message": f"Volunteer {patient_id} created successfully",
        "patient": record
    }


# ============================================================
# GET PATIENT BY ID
# ============================================================

@router.get("/{patient_id}", response_model=Dict[str, Any])
def get_patient_by_id(patient_id: str):
    return _load_patient(patient_id)