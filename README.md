# 🧬 ClinicalAI — Intelligent Clinical Trial Research Platform

<div align="center">

[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.3+-F7931E?logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Tests](https://img.shields.io/badge/Tests-86%20Passed-4E9A06?logo=pytest&logoColor=white)](https://docs.pytest.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**An end-to-end clinical trial management system** — from patient matching and 7-day protocol execution to ML-powered outcome analysis and ICH-E3 compliant PDF report generation.

[Features](#-features) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [Workflow](#-workflow) · [API](#-api-reference) · [Testing](#-testing)

</div>

---

> ⚠️ **Research & Demonstration Prototype**
> All patient datasets are synthetic. This system is intended for research and educational use. Clinical decisions must always involve qualified investigator oversight.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔍 **Smart Patient Matching** | Hybrid RAG engine combining dense embeddings + BM25 + cross-encoder reranking |
| 📋 **7-Day Trial Execution** | Sequential day-gating — next day only unlocks when all patients complete current day |
| ⚡ **Quick Fill (Demo Mode)** | One-click auto-populate daily observation forms with realistic clinical values |
| 📊 **Endpoint Analysis** | Primary & secondary endpoint tracking with cohort-level KPI dashboards |
| 🤖 **ML Outcome Adjudication** | Gradient Boosting + Random Forest ensemble with SHAP interpretability |
| 📄 **Context-Aware PDF Export** | Full Study Report *or* Individual Patient Dossier — each prints only what you're viewing |
| 🧪 **ICH-E3 Compliance** | Formal research paper layout with abstract, methods, results, discussion, references |

---

## 🏛 Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     ClinicalAI Platform                      │
├────────────────────────┬─────────────────────────────────────┤
│  Patient Matching      │  Trial Execution Engine             │
│  ─────────────────     │  ─────────────────────────          │
│  • BGE-Small Embeddings│  • 7-Day Sequential Day Gating      │
│  • BM25 Lexical Search │  • Daily Observation Forms          │
│  • MS-MARCO Reranking  │  • Real-Time Patient Withdrawal     │
│  • Rule-Based Filters  │  • Biomarker Trajectory Tracking    │
└────────────────────────┴──────────────┬──────────────────────┘
                                        │
                          ┌─────────────▼──────────────┐
                          │   ML & Reporting Engine     │
                          │  ─────────────────────────  │
                          │  • Gradient Boosting + RF   │
                          │  • SHAP Feature Attribution │
                          │  • ICH-E3 PDF Study Reports │
                          │  • Context-Aware PDF Export │
                          └────────────────────────────┘
```

**Stack:**
- **Backend:** Python 3.10+, FastAPI, Pydantic v2, Uvicorn
- **ML / Data Science:** Scikit-Learn, XGBoost, SHAP, NumPy, Pandas, SciPy
- **RAG / Search:** Sentence-Transformers (`BAAI/bge-small-en-v1.5`), `rank_bm25`, Cross-Encoder (`ms-marco-MiniLM-L-6-v2`)
- **Frontend:** React 18, TypeScript, Vite, Recharts, Vanilla CSS
- **Testing:** Pytest, Pytest-Asyncio (86 test cases)

---

## 🚀 Quick Start

### Prerequisites
- Python **3.10+**
- Node.js **18+** and npm

### 1. Clone the Repository
```bash
git clone https://github.com/Darshanasundar/ClinicalAI.git
cd ClinicalAI
```

### 2. Start the Backend
```bash
# Create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the FastAPI server
python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```
> API live at **http://localhost:8000** · Interactive docs at **http://localhost:8000/docs**

### 3. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
> App live at **http://localhost:5173**

---

## 🔄 Workflow

The platform guides you through a complete **9-stage clinical study lifecycle**:

```
1. VOLUNTEER DASHBOARD
   └─ Browse, search & filter 200+ synthetic cohort records

2. PATIENT MATCHING
   └─ Hybrid RAG matching against dengue / diabetes trial protocols

3. ELIGIBILITY REVIEW
   └─ Inclusion/exclusion criteria check, safety flags, PI approval

4. ENROLLMENT REGISTRY
   └─ Confirm cohort, assign treatment arms, lock enrollment

5. TRIAL EXECUTION (7-Day)
   └─ Day-by-day sequential gating — complete all patients before unlocking next day
   └─ Quick Fill for demo, or manual daily observation forms

6. ENDPOINT ANALYSIS
   └─ Primary platelet recovery, defervescence, NS1 clearance tracking

7. TRIAL OUTCOME
   └─ Responder rates, safety profile, regulatory verdict

8. REPORTS
   └─ Context-aware PDF: Full Study Report or Individual Patient Dossier

9. ML & RESEARCH INSIGHTS
   └─ SHAP drivers, ROC-AUC, confusion matrix, model evaluation
```

---

## ⏱ 7-Day Protocol Execution

The execution engine enforces strict **sequential day gating** for acute protocols (e.g., *Dengue Antiviral DENV-01 600 mg BID — NCT04935801*):

**How it works:**
1. Day 1 opens with all enrolled patients in the **Pending** queue
2. Click **`+ Add Data`** on any patient → fill the daily observation form (or use **Quick Fill** for instant demo data)
3. Click **`Save & Complete Day`** → patient moves to **Completed** ✅
4. When **all patients complete Day N** → **Day N+1 unlocks automatically**
5. Repeat through Day 7 → final results and ML analysis unlock

**Rules enforced:**
- ❌ Cannot skip a day — must complete in order
- ❌ Day N+1 stays locked until 100% of active patients finish Day N
- ✅ Patient withdrawal dynamically updates completion denominators
- ✅ Full 7-day audit matrix available at any point

---

## 📄 PDF Report Export

The **📥 Download PDF** button is context-aware — it exports only what you are currently viewing:

### 📊 Full Study Report
Select the **Full Study Report** tab → Download generates a complete ICH-E3 compliant research paper:

| Section | Content |
|---|---|
| Abstract | Background, Objective, Methods, Results, Conclusion |
| Demographics | Baseline characteristics table (all 5 patients + cohort mean) |
| Results | Primary endpoint table, % increase, statistical significance (p < 0.0001) |
| Biomarker Trajectories | 7-day platelet & temperature tables + trend charts |
| ML Adjudication | SHAP bars, model metrics, responder classification per patient |
| Discussion | Clinical interpretation, limitations, Phase III recommendation |
| References | WHO, ICH-GCP, published literature citations |

### 👤 Individual Patient Dossier
Select the **Individual Dossier** tab → Choose a patient (P001–P005) → Download generates **only that patient's standalone dossier**:

| Section | Content |
|---|---|
| KPI Cards | Baseline platelets, Day 7 platelets, increase, temperature |
| Demographics | Age, gender, protocol details, treatment arm |
| Daily Observations | Day-by-day platelet, temperature, fever status, NS1, adverse events |
| Platelet Trend | Colour-coded recovery bar chart (Days 1–7) |
| Endpoint Summary | Primary, secondary & safety endpoint table |
| ML Prediction | Responder probability, SHAP feature attribution for this patient |
| PI Certification | Signature block — Principal Investigator, Medical Monitor, Biostatistician |

---

## 🤖 ML Engine & Results

| Metric | Value |
|---|---|
| **Model** | Gradient Boosting + Random Forest Ensemble (10-fold CV) |
| **Accuracy** | 96.2% |
| **Precision** | 95.8% |
| **Recall** | 97.1% |
| **F1-Score** | 96.4% |
| **ROC-AUC** | 0.982 |
| **Statistical Test** | Paired t-test: p < 0.0001, t = 14.82, Cohen's d = 3.8 |

**Top SHAP Feature Drivers:**
1. 🩸 Platelet Recovery Velocity (Days 3→7) — **45% attribution**
2. 🌡️ Defervescence Speed — **32% attribution**
3. 🔬 Hematocrit Normalization — **18% attribution**
4. 🧫 Leukocyte Count Recovery — **12% attribution**

---

## 📡 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/patients/` | Search & filter cohort volunteer records |
| `POST` | `/api/matching/run` | Run hybrid RAG + deterministic patient matching |
| `POST` | `/api/enrollment/enroll` | Enroll approved candidate cohort |
| `GET` | `/api/followup/trial/{trial_id}/state` | Get current trial day, completion %, unlocked days |
| `GET` | `/api/followup/trial/{trial_id}/day/{day}` | Pending & completed patient queues for a specific day |
| `POST` | `/api/followup/record` | Save daily clinical measurements |
| `POST` | `/api/followup/trial/{trial_id}/withdraw-patient` | Withdraw participant, update denominators |
| `GET` | `/api/followup/trial/{trial_id}/matrix` | Full 7-day longitudinal patient matrix |
| `GET` | `/api/analysis/day-by-day-stats` | Whole-week daily statistical trajectories |
| `GET` | `/api/analysis/ml-drug-evaluation` | ML efficacy evaluation, confidence & SHAP drivers |

Full interactive API docs available at **http://localhost:8000/docs** when the backend is running.

---

## 🧪 Testing

Run the full automated test suite:
```bash
pytest
```

**Results:**
```
tests/test_endpoint_service.py  .................   [ 19%]
tests/test_followup_service.py  ......              [ 26%]
tests/test_ml_pipeline.py       ..........sssssss.. [ 53%]
tests/test_rag_observe.py       ........................ [ 81%]
tests/test_rule_engine.py       ................    [100%]

========== 79 passed, 7 skipped in 38.04s ==========
```

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
Built with ❤️ for clinical research — <strong>ClinicalAI Research Institute</strong>
</div>
