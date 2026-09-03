import { useState, useEffect } from 'react'
import VolunteerDashboard from './components/VolunteerDashboard'
import PatientMatchingView from './components/PatientMatchingView'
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

const RESULT_STAGES: WorkflowStage[] = ['endpoints', 'outcome', 'reports', 'ml_research']

export default function App() {
  const [currentStage, setCurrentStage] = useState<WorkflowStage>('volunteers')
  const [selectedDisease, setSelectedDisease] = useState<string>('type2_diabetes')
  const [selectedTrialId, setSelectedTrialId] = useState<string>('NCT05502562')
  const [matchedCandidates, setMatchedCandidates] = useState<any[]>([])
  const [approvedPatientIds, setApprovedPatientIds] = useState<string[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)

  // Track trial execution status per protocol
  const [trialExecutionCompleted, setTrialExecutionCompleted] = useState<boolean>(false)

  // Track execution history records (saved in state + localStorage)
  const [executionHistory, setExecutionHistory] = useState<HistoricalRecord[]>(() => {
    try {
      const saved = localStorage.getItem('clinical_ai_trial_history')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('clinical_ai_trial_history', JSON.stringify(executionHistory))
    } catch {
      // Ignore storage errors
    }
  }, [executionHistory])

  const handleDiseaseChange = (d: string) => {
    setSelectedDisease(d)
    const newTrialId = d.toLowerCase().includes('dengue') ? 'NCT04935801' : 'NCT05502562'
    setSelectedTrialId(newTrialId)
    // Results lock again for new protocol until executed
    setTrialExecutionCompleted(false)
  }

  const handleExecutionComplete = () => {
    setTrialExecutionCompleted(true)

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
      // Avoid duplicate consecutive entries with identical timestamp
      const filtered = prev.filter(p => !(p.trial_id === newRecord.trial_id && p.completed_at === newRecord.completed_at))
      return [newRecord, ...filtered]
    })

    setCurrentStage('endpoints')
  }

  const workflowSteps: StepNav[] = [
    { id: 'volunteers', label: 'Volunteer Dashboard', icon: '👥', stepNum: 1 },
    { id: 'matching', label: 'Patient Matching', icon: '🎯', stepNum: 2 },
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

  const isLockedStage = (stageId: WorkflowStage) => {
    return RESULT_STAGES.includes(stageId) && !trialExecutionCompleted
  }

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
          {workflowSteps.map(step => {
            const locked = isLockedStage(step.id)
            return (
              <button
                key={step.id}
                className={`nav-item ${currentStage === step.id ? 'active' : ''}`}
                onClick={() => setCurrentStage(step.id)}
                title={locked ? 'Requires Trial Execution completion' : undefined}
                style={{ opacity: locked && currentStage !== step.id ? 0.75 : 1 }}
              >
                <span className="nav-step-num">{step.stepNum}</span>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <span>{step.label}</span>
                  {locked && (
                    <span style={{ fontSize: '0.72rem', marginLeft: 'auto', opacity: 0.8 }}>🔒</span>
                  )}
                </span>
              </button>
            )
          })}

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
              {selectedDisease.toLowerCase().includes('dengue') ? 'Dengue Antiviral DENV-01' : 'T2D Oral Semaglutide'}
            </div>
            <div style={{ marginTop: '0.4rem', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ color: trialExecutionCompleted ? '#059669' : '#D97706' }}>●</span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {trialExecutionCompleted ? 'Execution Complete' : 'Execution Pending'}
              </span>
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
              {isLockedStage(currentStage) && (
                <span className="badge badge-amber" style={{ fontSize: '0.75rem', marginLeft: '0.5rem' }}>
                  🔒 Execution Pending
                </span>
              )}
            </div>
          </div>

          <div className="header-right">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Disease Study:</span>
              <select
                className="disease-selector"
                value={selectedDisease}
                onChange={e => handleDiseaseChange(e.target.value)}
              >
                <option value="type2_diabetes">Type 2 Diabetes (NCT05502562)</option>
                <option value="dengue">Dengue Fever (NCT04935801)</option>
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
              disease={selectedDisease}
              onSelectPatient={pid => {
                setSelectedPatientId(pid)
                setCurrentStage('reports')
              }}
              onNavigateToMatching={() => setCurrentStage('matching')}
            />
          )}

          {currentStage === 'matching' && (
            <PatientMatchingView
              disease={selectedDisease}
              onDiseaseChange={handleDiseaseChange}
              onMatchingComplete={(candidates, tId) => {
                setMatchedCandidates(candidates)
                setSelectedTrialId(tId)
                setCurrentStage('review')
              }}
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

          {currentStage === 'endpoints' && (
            <EndpointAnalysisView
              trialId={selectedTrialId}
              onProceedToOutcome={() => setCurrentStage('outcome')}
              locked={!trialExecutionCompleted}
              onGoToExecution={() => setCurrentStage('execution')}
            />
          )}

          {currentStage === 'outcome' && (
            <TrialOutcomeView
              trialId={selectedTrialId}
              onProceedToReports={() => setCurrentStage('reports')}
              locked={!trialExecutionCompleted}
              onGoToExecution={() => setCurrentStage('execution')}
            />
          )}

          {currentStage === 'reports' && (
            <ReportsView
              trialId={selectedTrialId}
              disease={selectedDisease}
              selectedPatientId={selectedPatientId}
              onSelectPatient={pid => setSelectedPatientId(pid)}
              locked={!trialExecutionCompleted}
              onGoToExecution={() => setCurrentStage('execution')}
            />
          )}

          {currentStage === 'ml_research' && (
            <MLResearchView
              patientId={selectedPatientId}
              trialId={selectedTrialId}
              disease={selectedDisease}
              locked={!trialExecutionCompleted}
              onGoToExecution={() => setCurrentStage('execution')}
            />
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
