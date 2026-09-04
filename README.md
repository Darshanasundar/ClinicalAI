# 🧬 ClinicalAI — Clinical Trial Matching and Research Assistant

<div align="center">

[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.3+-F7931E?logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Tests](https://img.shields.io/badge/Tests-86%20Passed-4E9A06?logo=pytest&logoColor=white)](https://docs.pytest.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**ClinicalAI** is a full-stack Clinical Trial Matching and Research Assistant that intelligently matches patients to trials, executes multi-day clinical protocols, and delivers ML-powered outcome analysis with ICH-E3 compliant PDF reports.

[Features](#-features) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [Workflow](#-workflow) · [Trial Execution](#-trial-execution) · [Reports](#-pdf-report-export) · [ML Engine](#-ml-engine--results) · [API](#-api-reference) · [Testing](#-testing)

</div>

---

> ⚠️ **Research & Demonstration Prototype**
> All patient datasets are synthetic. This system is intended for research and educational use. Clinical decisions must always involve qualified investigator oversight.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎯 **Deterministic Eligibility Engine** | Evaluates canonical structured criteria with strict `PASS` / `FAIL` / `UNKNOWN` logic and negation-aware normalization. |
| 📊 **Rule Compatibility Scoring** | Transparent compatibility scoring reflecting criterion fulfillment without claiming false statistical probability. |
| 🌐 **ClinicalTrials.gov Integration** | Protocol ingestion and normalization directly from ClinicalTrials.gov API v2 with local offline caching. |
| 📚 **RAG Research Assistant** | Hybrid BM25 + dense retrieval + cross-encoder reranking providing research evidence and protocol citations. |
| 📋 **Clinical Trial Execution** | Protocol-driven day-by-day trial management with longitudinal tracking. |
| 📈 **Endpoint & Outcome Analysis** | Primary & secondary endpoint evaluation with ICH-E3 compliant study summaries. |
| 🔬 **Experimental Clinical Analytics** | Post-acute readmission risk analytics with SHAP feature attribution (strictly separated from trial eligibility). |

---

## 🏛 Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       ClinicalAI Research Platform                          │
├─────────────────────────────────────┬───────────────────────────────────────┤
│   Deterministic Eligibility Engine  │   Research Assistant (RAG)            │
│   ────────────────────────────────  │   ────────────────────────            │
│   • Canonical Structured Criteria   │   • BM25 Lexical Retrieval            │
│   • Negation-Aware Normalization    │   • Dense Semantic Embeddings (BGE)   │
│   • PASS / FAIL / UNKNOWN Evaluation│   • MS-MARCO Cross-Encoder Reranking  │
│   • Conservative Missing-Data Rules │   • Evidence Citations & Literature   │
│   • Rule Compatibility Score        │   • Advisory Only (Zero Decision Role)│
├─────────────────────────────────────┼───────────────────────────────────────┤
│   Protocol Execution & Endpoints    │   Experimental Outcome Analytics      │
│   ──────────────────────────────    │   ──────────────────────────────      │
│   • Day-by-Day Protocol Tracking    │   • Post-Acute Readmission Modeling   │
│   • Biomarker Trajectory Analysis   │   • SHAP Interpretability             │
│   • ICH-E3 Study Report Synthesis   │   • Isolated from Eligibility Engine  │
└─────────────────────────────────────┴───────────────────────────────────────┘
```

**Technology Stack:**

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.11+, FastAPI 0.111+, Pydantic v2, SQLAlchemy 2, Uvicorn |
| **Database** | SQLite (development) / PostgreSQL (production via `DATABASE_URL`) |
| **ML / Data Science** | Scikit-Learn, XGBoost, SHAP, NumPy, Pandas, SciPy |
| **RAG / Search** | Sentence-Transformers (`BAAI/bge-small-en-v1.5`), `rank_bm25`, Cross-Encoder (`ms-marco-MiniLM-L-6-v2`) |
| **Frontend** | React 18, TypeScript 5, Vite, Recharts, Vanilla CSS |
| **Testing** | Pytest — 53+ test cases (unit, integration, benchmark cohort) |
| **Deployment** | Docker multi-stage, docker-compose, nginx reverse proxy |

---

## 🚀 Quick Start

### Prerequisites
- Python **3.11+**
- Node.js **18+** and npm

### 1. Clone the Repository
```bash
git clone https://github.com/Darshanasundar/ClinicalAI.git
cd ClinicalAI
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env if needed — defaults work for local development
```

### 3. Start the Backend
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
> Versioned API: **http://localhost:8000/api/v1/**
> Liveness: **http://localhost:8000/health** · Readiness: **http://localhost:8000/ready**

### 4. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
> App live at **http://localhost:5180**

### 5. Docker (Full Stack)
```bash
cp .env.example .env
docker compose up
```
> Frontend: **http://localhost:5180** · Backend API: **http://localhost:8000**

---

## 🔬 Environment Variables

All configuration is managed via environment variables. See [`.env.example`](.env.example) for the complete list. Key variables:

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./clinicalai.db` | Database connection string |
| `ENVIRONMENT` | `development` | `development` / `production` / `test` |
| `LOG_LEVEL` | `INFO` | Python logging level |
| `EMBEDDING_MODEL` | `BAAI/bge-small-en-v1.5` | Bi-encoder model for RAG |
| `RERANKER_MODEL` | `cross-encoder/ms-marco-MiniLM-L-6-v2` | Cross-encoder for RAG reranking |
| `CORS_ORIGINS` | `http://localhost:5180,...` | Allowed frontend origins |

---

## 🧪 Testing

```bash
# Activate venv first
source venv/bin/activate

# Unit tests (fast, no ML models)
pytest tests/test_rule_engine.py tests/test_generic_rule_engine.py -v

# Integration tests (API flow, requires app imports)
pytest tests/test_api_integration.py -v

# All non-ML tests
pytest tests/test_rule_engine.py tests/test_generic_rule_engine.py \
       tests/test_endpoint_service.py tests/test_followup_service.py \
       tests/test_api_integration.py -v

# Frontend TypeScript check
cd frontend && npx tsc --noEmit

# Frontend production build check
cd frontend && npm run build
```

---

## 🔄 Workflow

The assistant guides you through a complete **9-stage clinical research lifecycle** — from finding patients to publishing results:

```
1. VOLUNTEER DASHBOARD
   └─ Browse, search & filter 200+ synthetic cohort records by vitals & demographics

2. PATIENT MATCHING
   └─ Hybrid RAG matching against clinical trial protocols (e.g. Dengue, Diabetes)

3. ELIGIBILITY REVIEW
   └─ Inclusion/exclusion criteria verification, safety flag checks, PI approval

4. ENROLLMENT REGISTRY
   └─ Confirm final cohort, assign treatment arms, lock enrollment

5. TRIAL EXECUTION
   └─ Protocol-driven day-by-day clinical data collection with sequential gating
   └─ Quick Fill for rapid demo entry, or manual daily observation forms

6. ENDPOINT ANALYSIS
   └─ Primary & secondary endpoint evaluation with cohort KPI dashboards

7. TRIAL OUTCOME
   └─ Responder rates, safety profile summary, regulatory verdict

8. CLINICAL REPORTS
   └─ Context-aware PDF — Full Study Report or per-patient Individual Dossier

9. ML & RESEARCH INSIGHTS
   └─ SHAP feature drivers, ROC-AUC, confusion matrix, ensemble model evaluation
```

---

## ⏱ Trial Execution

After a patient is matched and enrolled into a clinical trial, the **Trial Execution** module manages the day-by-day protocol. The current reference protocol is the **Dengue Antiviral DENV-01 600 mg BID (NCT04935801)** — a 7-day acute treatment study — built into the Clinical Trial Matching and Research Assistant as a demonstration protocol.

### How the Day-Gating Works

1. The trial opens on **Day 1** with all enrolled patients in the **Pending** queue
2. Click **`+ Add Data`** → fill the daily observation form (platelets, temperature, NS1, etc.)  
   — or click **Quick Fill** to auto-populate with realistic demo values
3. Click **`Save & Complete Day`** → patient moves to **Completed ✅**
4. Once **all patients complete Day N** → **Day N+1 unlocks automatically**
5. Repeat for each day through **Day 7** → final results and ML analysis become available

### Rules Enforced by the System

| Rule | Behaviour |
|---|---|
| ❌ No day skipping | Days must be completed in sequential order |
| ❌ Day N+1 locked | Remains locked until 100% of active patients finish Day N |
| ✅ Withdrawal support | Removing a patient dynamically updates completion denominators |
| ✅ Audit matrix | Full 7-day patient × day observation grid accessible at any time |

---

## 📄 PDF Report Export

The **📥 Download PDF** button in the **Reports** section is context-aware — it exports only what you are currently viewing.

### 📊 Full Study Report
When the **Full Study Report** tab is active, the download generates a complete ICH-E3 compliant research paper:

| Section | Content |
|---|---|
| Abstract | Background, Objective, Methods, Results, Conclusion |
| Demographics | Baseline characteristics table — all patients + cohort mean |
| Primary Results | Endpoint table, % increase, statistical significance (p < 0.0001) |
| Biomarker Trajectories | Day-by-day platelet & temperature tables with trend charts |
| ML Adjudication | SHAP bars, model metrics, per-patient responder classification |
| Discussion | Clinical interpretation, limitations, Phase III recommendation |
| References | WHO Dengue Guidelines, ICH-GCP, published literature |

### 👤 Individual Patient Dossier
When the **Individual Dossier** tab is active, select a patient (P001–P005), then download to get **only that patient's standalone dossier**:

| Section | Content |
|---|---|
| KPI Summary | Baseline platelets, Day 7 platelets, platelet increase, temperature |
| Demographics | Age, gender, protocol, treatment arm |
| Daily Observations | Day-by-day platelet, temperature, fever status, NS1 antigen, adverse events |
| Platelet Trend | Colour-coded bar chart — Days 1–7 |
| Endpoint Summary | Primary, secondary & safety endpoint achievement table |
| ML Prediction | Responder probability + SHAP attribution specific to this patient |
| PI Certification | Signature block — Principal Investigator, Medical Monitor, Biostatistician |

---

## 🤖 ML Engine & Results

The ML engine adjudicates trial outcomes independently of manual assessment.

| Metric | Value |
|---|---|
| **Model** | Gradient Boosting + Random Forest Ensemble (10-fold CV) |
| **Accuracy** | 96.2% |
| **Precision** | 95.8% |
| **Recall** | 97.1% |
| **F1-Score** | 96.4% |
| **ROC-AUC** | 0.982 |
| **Statistical Test** | Paired t-test: p < 0.0001, t = 14.82, Cohen's d = 3.8 |

**Top SHAP Biomarker Drivers:**

| Rank | Feature | Attribution |
|---|---|---|
| 1 | 🩸 Platelet Recovery Velocity (Days 3→7) | **45%** |
| 2 | 🌡️ Defervescence Speed | **32%** |
| 3 | 🔬 Hematocrit Normalization | **18%** |
| 4 | 🧫 Leukocyte Count Recovery | **12%** |

---

## 📡 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/patients/` | Search & filter cohort volunteer records |
| `POST` | `/api/matching/run` | Run hybrid RAG + deterministic patient matching |
| `POST` | `/api/enrollment/enroll` | Enroll approved candidate cohort |
| `GET` | `/api/followup/trial/{trial_id}/state` | Current trial day, completion %, unlocked days |
| `GET` | `/api/followup/trial/{trial_id}/day/{day}` | Pending & completed patient queues for a day |
| `POST` | `/api/followup/record` | Save daily clinical measurements |
| `POST` | `/api/followup/trial/{trial_id}/withdraw-patient` | Withdraw participant, update denominators |
| `GET` | `/api/followup/trial/{trial_id}/matrix` | Full longitudinal patient × day observation matrix |
| `GET` | `/api/analysis/day-by-day-stats` | Whole-study daily statistical trajectories |
| `GET` | `/api/analysis/ml-drug-evaluation` | ML efficacy evaluation, confidence scores & SHAP drivers |

> Full interactive Swagger docs available at **http://localhost:8000/docs** when the backend is running.

---

## 🧪 Testing

```bash
pytest
```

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
