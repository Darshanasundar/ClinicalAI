import { useState, useEffect } from 'react'
import VolunteerDashboard from './components/VolunteerDashboard'
import PatientMatchingView, { TrialSummary } from './components/PatientMatchingView'
import EligibilityReviewView from './components/EligibilityReviewView'
import EnrollmentView from './components/EnrollmentView'
import TrialManagementView from './components/TrialManagementView'
import EndpointAnalysisView from './components/EndpointAnalysisView'
import TrialOutcomeView from './components/TrialOutcomeView'
import ReportsView from './components/ReportsView'
import MLResearchView from './components/MLResearchView'
import TrialHistoryView from './components/TrialHistoryView'
import TrialDataUploadView from './components/TrialDataUploadView'
import { HistoricalRecord } from './components/TrialDossierView'

type WorkflowStage =
  | 'volunteers'
  | 'matching'
  | 'review'
  | 'enrollment'
  | 'execution'
  | 'endpoints'
  | 'outcome'
  | 'reports'
  | 'ml_research'
  | 'history'
  | 'upload'

interface StepNav {
  id: WorkflowStage
  label: string
  icon: string
  stepNum?: number
}

function EmptyTrialExecutionState({ stageName, onGoToExecution }: { stageName: string; onGoToExecution: () => void }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '52vh',
      padding: '3rem 2rem',
      textAlign: 'center'
    }}>
      <div style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.35 }}>
        📋
      </div>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', marginBottom: '0.4rem' }}>
        No {stageName} Data Available
      </h2>
      <p style={{ fontSize: '0.92rem', color: 'var(--text-muted, #94a3b8)', maxWidth: '440px', lineHeight: 1.6, marginBottom: '1.5rem' }}>
        The clinical trial is not running or trial execution has not completed yet. Once trial execution is completed, {stageName.toLowerCase()} and related findings will appear automatically.
      </p>
      <button
        className="btn btn-primary"
        onClick={onGoToExecution}
        style={{ fontWeight: 600, padding: '0.65rem 1.25rem' }}
      >
        Go to Trial Execution →
      </button>
    </div>
  )
}

export default function App() {
  const [currentStage, setCurrentStage] = useState<WorkflowStage>('volunteers')
  const [availableTrials, setAvailableTrials] = useState<TrialSummary[]>([])
  const [selectedTrialId, setSelectedTrialId] = useState<string>('NCT05502562')
  const [selectedDisease, setSelectedDisease] = useState<string>('Type 2 Diabetes')
  const [matchedCandidates, setMatchedCandidates] = useState<any[]>([])
  const [approvedPatientIds, setApprovedPatientIds] = useState<string[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)

  // Track which trials have completed trial execution in this session
  const [trialExecutionCompleted, setTrialExecutionCompleted] = useState<Record<string, boolean>>({})

  // Track execution history records (saved in state + localStorage)
  const [executionHistory, setExecutionHistory] = useState<HistoricalRecord[]>(() => {
    try {
      const saved = localStorage.getItem('clinical_ai_trial_history')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Load active trials dynamically from backend registry
  useEffect(() => {
    fetch('/api/trials')
      .then(res => res.json())
      .then((trials: TrialSummary[]) => {
        if (trials && trials.length > 0) {
          setAvailableTrials(trials)
          const currentExists = trials.some(t => t.trial_id === selectedTrialId)
          if (!currentExists) {
            setSelectedTrialId(trials[0].trial_id)
            setSelectedDisease(trials[0].disease || trials[0].condition)
          } else {
            const cur = trials.find(t => t.trial_id === selectedTrialId)
            if (cur) setSelectedDisease(cur.disease || cur.condition)
          }
        }
      })
      .catch(() => {
        // Fallback to offline defaults
        setAvailableTrials([
          {
            trial_id: 'NCT05502562',
            title: 'PIONEER PLUS Oral Semaglutide',
            condition: 'Type 2 Diabetes Mellitus',
            disease: 'Type 2 Diabetes',
            phase: 'Phase 3b',
            status: 'COMPLETED',
            intervention: 'Oral Semaglutide',
            criteria_count: 10,
            enrollment_target: 2000
          },
          {
            trial_id: 'NCT04935801',
            title: 'DENV-01 Antiviral Formulation in Acute Dengue',
            condition: 'Dengue Fever',
            disease: 'Dengue',
            phase: 'Phase 2',
            status: 'COMPLETED',
            intervention: 'DENV-01 Antiviral',
            criteria_count: 8,
            enrollment_target: 180
          }
        ])
      })
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('clinical_ai_trial_history', JSON.stringify(executionHistory))
    } catch {
      // Ignore storage errors
    }
  }, [executionHistory])

  const handleTrialChange = (tId: string) => {
    setSelectedTrialId(tId)
    const t = availableTrials.find(x => x.trial_id === tId)
    if (t) {
      setSelectedDisease(t.disease || t.condition)
    }
  }

  const handleResetTrial = () => {
    setTrialExecutionCompleted(prev => ({ ...prev, [selectedTrialId]: false }))
    setApprovedPatientIds([])
    setMatchedCandidates([])
    setCurrentStage('volunteers')
  }

  const handleExecutionComplete = () => {
    const isDengue = selectedTrialId.includes('4935801') || selectedDisease.toLowerCase().includes('dengue')
    const now = new Date()
    const timestamp = now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

    const newRecord: HistoricalRecord = {
      trial_id: selectedTrialId,
      title: isDengue
        ? 'DENV-01: Phase II Longitudinal Evaluation of Antiviral Efficacy & Platelet Restoration in Acute Dengue'
        : 'PIONEER-EXT: Long-Term Glycemic Control & Multi-Biomarker Outcomes with Oral Semaglutide',
      disease: isDengue ? 'Dengue Fever' : 'Type 2 Diabetes',
      intervention: isDengue ? 'DENV-01 Antiviral 300mg BID' : 'Oral Semaglutide 14mg Once Daily',
      phase: isDengue ? 'Phase 2' : 'Phase 3b',
      completed_at: timestamp,
      is_live_session: true,
      participants: isDengue ? 5 : 112,
      primary_endpoint_result: isDengue
        ? 'Platelet count recovery ≥150,000/µL by Day 7 achieved in 100% (5/5) subjects (p < 0.0001)'
        : 'Mean HbA1c reduction of -1.38% (p < 0.0001 vs baseline)',
      final_outcome: 'SUCCESS',
      summary_report: isDengue
        ? 'Completed 7-day intensive clinical monitoring with 100% protocol adherence. All evaluable subjects exhibited rapid defervescence, platelet stabilization, and zero drug-related serious adverse events.'
        : 'Completed full multi-week execution with statistically significant HbA1c reduction, stable fasting blood glucose, and positive safety tolerance across all evaluable subjects.'
    }

    setExecutionHistory(prev => {
      const filtered = prev.filter(p => !(p.trial_id === newRecord.trial_id && p.completed_at === newRecord.completed_at))
      return [newRecord, ...filtered]
    })

    // Mark trial execution as completed for this trial protocol
    setTrialExecutionCompleted(prev => ({
      ...prev,
      [selectedTrialId]: true
    }))

    setCurrentStage('endpoints')
  }

  // Once trial execution is completed, all analysis pages (endpoints, outcome, reports, ml_research) show at a time
  const isExecutionOver = Boolean(trialExecutionCompleted[selectedTrialId])

  const workflowSteps: StepNav[] = [
    { id: 'volunteers', label: 'Volunteer Dashboard', icon: '👥', stepNum: 1 },
    { id: 'matching', label: 'Trial Matching', icon: '🎯', stepNum: 2 },
    { id: 'review', label: 'Eligibility Review', icon: '📋', stepNum: 3 },
    { id: 'enrollment', label: 'Enrollment', icon: '✍️', stepNum: 4 },
    { id: 'execution', label: 'Trial Execution', icon: '⏱️', stepNum: 5 },
    { id: 'endpoints', label: 'Endpoint Analysis', icon: '📊', stepNum: 6 },
    { id: 'outcome', label: 'Trial Outcome', icon: '🏆', stepNum: 7 },
    { id: 'reports', label: 'Reports', icon: '📑', stepNum: 8 },
    { id: 'ml_research', label: 'ML & Research', icon: '🤖', stepNum: 9 },
  ]

  const utilityNavs: StepNav[] = [
    { id: 'history', label: 'Trial History', icon: '🏛️' },
    { id: 'upload', label: 'Trial Data Upload', icon: '📤' }
  ]

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-badge">⚕</div>
          <div>
            <div className="logo-text-main">ClinicalAI</div>
            <div className="logo-text-sub">Research & Matching Platform</div>
          </div>
        </div>

        <div className="sidebar-workflow-title">Core Workflow</div>
        <nav className="sidebar-nav">
          {workflowSteps.map(step => (
            <button
              key={step.id}
              className={`nav-item ${currentStage === step.id ? 'active' : ''}`}
              onClick={() => setCurrentStage(step.id)}
            >
              <span className="nav-step-num">{step.stepNum}</span>
              <span>{step.label}</span>
            </button>
          ))}

          <div className="sidebar-workflow-title" style={{ marginTop: '0.75rem' }}>Management & Archive</div>
          {utilityNavs.map(step => (
            <button
              key={step.id}
              className={`nav-item ${currentStage === step.id ? 'active' : ''}`}
              onClick={() => setCurrentStage(step.id)}
            >
              <span>{step.icon}</span>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span>{step.label}</span>
                {step.id === 'history' && executionHistory.length > 0 && (
                  <span className="badge badge-green" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', marginLeft: 'auto' }}>
                    {executionHistory.length}
                  </span>
                )}
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="trial-context-card">
            <div className="trial-context-label">Active Protocol</div>
            <div className="trial-context-id">{selectedTrialId}</div>
            <div className="trial-context-condition">
              {availableTrials.find(t => t.trial_id === selectedTrialId)?.condition || selectedDisease}
            </div>
            <div style={{ marginTop: '0.45rem', fontSize: '0.72rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ color: isExecutionOver ? '#059669' : '#F59E0B' }}>●</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {isExecutionOver ? 'Trial Executed' : 'Protocol Active'}
                </span>
              </div>
              <button
                className="btn btn-sm btn-secondary"
                onClick={handleResetTrial}
                style={{ fontSize: '0.68rem', padding: '0.15rem 0.45rem', borderRadius: '4px' }}
                title="Reset session state for this protocol"
              >
                ↺ Reset
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main App Content */}
      <div className="main-wrapper">
        {/* Top Header */}
        <header className="top-header">
          <div className="header-left">
            <div className="workflow-stepper">
              <span style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>Current Stage:</span>
              <span className="stepper-crumb active">
                {workflowSteps.find(s => s.id === currentStage)?.label || utilityNavs.find(s => s.id === currentStage)?.label}
              </span>
            </div>
          </div>

          <div className="header-right">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Clinical Protocol:</span>
              <select
                className="disease-selector"
                value={selectedTrialId}
                onChange={e => handleTrialChange(e.target.value)}
                style={{ maxWidth: '280px' }}
              >
                {availableTrials.map(t => (
                  <option key={t.trial_id} value={t.trial_id}>
                    {t.trial_id} ({t.condition})
                  </option>
                ))}
              </select>
            </div>

            <div className="user-profile-badge">
              <span style={{ color: 'var(--accent-blue)' }}>●</span>
              <span>PI: Dr. Clinical Investigator</span>
            </div>
          </div>
        </header>

        {/* Page Body View */}
        <main className="page-body">
          {currentStage === 'volunteers' && (
            <VolunteerDashboard
              disease={selectedDisease.toLowerCase().includes('dengue') ? 'dengue' : 'type2_diabetes'}
              onSelectPatient={pid => {
                setSelectedPatientId(pid)
                setCurrentStage('reports')
              }}
              onNavigateToMatching={() => setCurrentStage('matching')}
            />
          )}

          {currentStage === 'matching' && (
            <PatientMatchingView
              selectedTrialId={selectedTrialId}
              onTrialSelect={(tId, disease) => {
                setSelectedTrialId(tId)
                setSelectedDisease(disease)
              }}
              onMatchingComplete={(candidates, tId) => {
                setMatchedCandidates(candidates)
                setSelectedTrialId(tId)
              }}
              onProceedToReview={() => setCurrentStage('review')}
            />
          )}

          {currentStage === 'review' && (
            <EligibilityReviewView
              candidates={matchedCandidates}
              trialId={selectedTrialId}
              onProceedToEnrollment={approvedIds => {
                setApprovedPatientIds(approvedIds)
                setCurrentStage('enrollment')
              }}
              onNavigateToMatching={() => setCurrentStage('matching')}
            />
          )}

          {currentStage === 'enrollment' && (
            <EnrollmentView
              trialId={selectedTrialId}
              approvedPatientIds={approvedPatientIds}
              onProceedToExecution={() => setCurrentStage('execution')}
            />
          )}

          {currentStage === 'execution' && (
            <TrialManagementView
              trialId={selectedTrialId}
              disease={selectedDisease}
              onProceedToEndpoints={handleExecutionComplete}
              onInspectPatient={pid => {
                setSelectedPatientId(pid)
                setCurrentStage('reports')
              }}
            />
          )}

          {/* Endpoint Analysis, Outcome, Reports, and ML & Research appear at a time once trial execution is over */}
          {currentStage === 'endpoints' && (
            !isExecutionOver ? (
              <EmptyTrialExecutionState
                stageName="Endpoint Analysis"
                onGoToExecution={() => setCurrentStage('execution')}
              />
            ) : (
              <EndpointAnalysisView
                trialId={selectedTrialId}
                disease={selectedDisease}
                onProceedToOutcome={() => setCurrentStage('outcome')}
              />
            )
          )}

          {currentStage === 'outcome' && (
            !isExecutionOver ? (
              <EmptyTrialExecutionState
                stageName="Trial Outcome"
                onGoToExecution={() => setCurrentStage('execution')}
              />
            ) : (
              <TrialOutcomeView
                trialId={selectedTrialId}
                disease={selectedDisease}
                onProceedToReports={() => setCurrentStage('reports')}
              />
            )
          )}

          {currentStage === 'reports' && (
            !isExecutionOver ? (
              <EmptyTrialExecutionState
                stageName="Clinical Study Reports"
                onGoToExecution={() => setCurrentStage('execution')}
              />
            ) : (
              <ReportsView
                trialId={selectedTrialId}
                disease={selectedDisease}
                selectedPatientId={selectedPatientId}
                onSelectPatient={pid => setSelectedPatientId(pid)}
                onProceedToML={() => setCurrentStage('ml_research')}
              />
            )
          )}

          {currentStage === 'ml_research' && (
            !isExecutionOver ? (
              <EmptyTrialExecutionState
                stageName="ML & Research"
                onGoToExecution={() => setCurrentStage('execution')}
              />
            ) : (
              <MLResearchView
                patientId={selectedPatientId}
                trialId={selectedTrialId}
                disease={selectedDisease}
              />
            )
          )}

          {currentStage === 'history' && (
            <TrialHistoryView executionHistory={executionHistory} />
          )}

          {currentStage === 'upload' && (
            <TrialDataUploadView
              trialId={selectedTrialId}
              disease={selectedDisease}
            />
          )}
        </main>
      </div>
    </div>
  )
}
