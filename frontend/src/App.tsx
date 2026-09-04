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
import PatientCommunicationLog from './components/PatientCommunicationLog'
import ConfirmDialog from './components/ConfirmDialog'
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
  | 'communications'
  | 'history'
  | 'upload'

// Ordered list of gated workflow steps
const GATED_STEPS: WorkflowStage[] = [
  'volunteers',
  'matching',
  'review',
  'enrollment',
  'execution',
  'endpoints',
  'outcome',
  'reports',
  'ml_research',
]

interface StepNav {
  id: WorkflowStage
  label: string
  icon: string
  stepNum?: number
}

/** Shown when a user navigates to a locked stage */
function LockedStageView({
  stageName,
  prevLabel,
  onGoBack,
}: {
  stageName: string
  prevLabel: string
  onGoBack: () => void
}) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '58vh',
      padding: '3.5rem 2rem',
      textAlign: 'center',
    }}>
      <div style={{
        width: 80,
        height: 80,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '2.2rem',
        marginBottom: '1.5rem',
        boxShadow: '0 4px 24px rgba(251,191,36,0.2)',
      }}>
        🔒
      </div>
      <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
        {stageName} — Step Locked
      </h2>
      <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '520px', lineHeight: 1.7, marginBottom: '0.6rem' }}>
        This is a sequential clinical trial workflow. You must complete{' '}
        <strong>{prevLabel}</strong> before proceeding to <strong>{stageName}</strong>.
      </p>
      <p style={{ fontSize: '0.84rem', color: '#94A3B8', marginBottom: '2rem', maxWidth: '420px', lineHeight: 1.65 }}>
        Each stage builds on data from the previous step — matched candidates feed into eligibility
        review, approved patients feed into enrollment, and enrolled participants feed into trial execution.
      </p>
      <button
        className="btn btn-primary"
        onClick={onGoBack}
        style={{ fontWeight: 700, padding: '0.7rem 1.75rem', fontSize: '0.96rem' }}
      >
        ← Go to {prevLabel}
      </button>
    </div>
  )
}

/** Empty placeholder when execution isn't done yet */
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
      <div style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.35 }}>📋</div>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', marginBottom: '0.4rem' }}>
        No {stageName} Data Available
      </h2>
      <p style={{ fontSize: '0.92rem', color: 'var(--text-muted, #94a3b8)', maxWidth: '440px', lineHeight: 1.6, marginBottom: '1.5rem' }}>
        The clinical trial is not running or trial execution has not completed yet. Once trial
        execution is completed, {stageName.toLowerCase()} and related findings will appear automatically.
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

  const [candidatesByTrial, setCandidatesByTrial] = useState<Record<string, any[]>>({})
  const [cohortSummaryByTrial, setCohortSummaryByTrial] = useState<Record<string, any>>({})
  const [reviewDecisionsByTrial, setReviewDecisionsByTrial] = useState<Record<string, Record<string, 'APPROVED' | 'REJECTED'>>>({})
  const [selectedReviewIdsByTrial, setSelectedReviewIdsByTrial] = useState<Record<string, Set<string>>>({})
  const [dengueStateByTrial, setDengueStateByTrial] = useState<Record<string, any>>({})

  // Stage completion gates (per trialId)
  const [completedStagesByTrial, setCompletedStagesByTrial] = useState<Record<string, Set<WorkflowStage>>>({})

  const completedStages: Set<WorkflowStage> =
    completedStagesByTrial[selectedTrialId] ?? new Set<WorkflowStage>(['volunteers'])

  const markStageComplete = (stage: WorkflowStage) => {
    setCompletedStagesByTrial(prev => {
      const existing = prev[selectedTrialId] ?? new Set<WorkflowStage>(['volunteers'])
      const updated = new Set(existing)
      updated.add(stage)
      return { ...prev, [selectedTrialId]: updated }
    })
  }

  const isStepUnlocked = (stage: WorkflowStage): boolean => {
    if (!GATED_STEPS.includes(stage)) return true
    const idx = GATED_STEPS.indexOf(stage)
    if (idx === 0) return true
    const prevStep = GATED_STEPS[idx - 1]
    return completedStages.has(prevStep)
  }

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
    { id: 'communications', label: 'Consent & Communications', icon: '💬' },
    { id: 'history', label: 'Trial History', icon: '🏛️' },
    { id: 'upload', label: 'Trial Data Upload', icon: '📤' }
  ]

  const getPrevStepLabel = (stage: WorkflowStage): string => {
    const idx = GATED_STEPS.indexOf(stage)
    if (idx <= 0) return ''
    const prevId = GATED_STEPS[idx - 1]
    return workflowSteps.find(s => s.id === prevId)?.label ?? prevId
  }

  const getPrevStageId = (stage: WorkflowStage): WorkflowStage => {
    const idx = GATED_STEPS.indexOf(stage)
    if (idx <= 0) return 'volunteers'
    return GATED_STEPS[idx - 1]
  }

  const [trialExecutionCompleted, setTrialExecutionCompleted] = useState<Record<string, boolean>>({})

  const [executionHistory, setExecutionHistory] = useState<HistoricalRecord[]>(() => {
    try {
      const saved = localStorage.getItem('clinical_ai_trial_history')
      if (!saved) return []
      const list: HistoricalRecord[] = JSON.parse(saved)
      return list.map(item => {
        if (item.is_live_session && (item.participants === 112 || item.participants === 5)) {
          return {
            ...item,
            participants: 10,
            primary_endpoint_result: item.primary_endpoint_result
              ? item.primary_endpoint_result.replace('5/5', '10/10')
              : item.primary_endpoint_result
          }
        }
        return item
      })
    } catch {
      return []
    }
  })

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
            disease: 'Dengue Fever',
            phase: 'Phase 2',
            status: 'RECRUITING',
            intervention: 'DENV-01 Antiviral 300mg BID',
            criteria_count: 6,
            enrollment_target: 120
          }
        ])
      })
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('clinical_ai_trial_history', JSON.stringify(executionHistory))
    } catch {
      // ignore
    }
  }, [executionHistory])

  const handleTrialChange = (tId: string) => {
    setSelectedTrialId(tId)
    const t = availableTrials.find(x => x.trial_id === tId)
    if (t) setSelectedDisease(t.disease || t.condition)
    // Reset to volunteers when switching trials
    setCurrentStage('volunteers')
  }

  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [resettingTrial, setResettingTrial] = useState(false)

  const handleResetTrial = () => setShowResetConfirm(true)

  // Reset backend trial protocol state
  const handleConfirmReset = async () => {
    setResettingTrial(true)
    try {
      const res = await fetch(`/api/followup/trial/${selectedTrialId}/reset`, {
        method: 'POST'
      })
      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`)
      }
      setTrialExecutionCompleted(prev => ({ ...prev, [selectedTrialId]: false }))
      setDengueStateByTrial(prev => {
        const copy = { ...prev }
        delete copy[selectedTrialId]
        return copy
      })
      setCompletedStagesByTrial(prev => {
        const next = { ...prev }
        next[selectedTrialId] = new Set<WorkflowStage>(['volunteers'])
        return next
      })
      setShowResetConfirm(false)
      setCurrentStage('volunteers')
    } catch (err: any) {
      console.error('Failed to reset backend trial data:', err)
      alert(`Reset failed: ${err.message || 'Unable to reset backend records'}`)
    } finally {
      setResettingTrial(false)
    }
  }

  const handleExecutionComplete = (participantCount?: number) => {
    const isDengue = selectedTrialId.includes('4935801') || selectedDisease.toLowerCase().includes('dengue')
    const now = new Date()
    const timestamp = now.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })

    const actualCount = typeof participantCount === 'number' && participantCount > 0
      ? participantCount
      : (approvedPatientIds.length > 0 ? approvedPatientIds.length : 10)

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
      participants: actualCount,
      primary_endpoint_result: isDengue
        ? `Platelet count recovery ≥150,000/µL by Day 7 achieved in 100% (${actualCount}/${actualCount}) subjects (p < 0.0001)`
        : `Mean HbA1c reduction of -1.38% across ${actualCount} subjects (p < 0.0001 vs baseline)`,
      final_outcome: 'SUCCESS',
      summary_report: isDengue
        ? `Completed 7-day intensive clinical monitoring with 100% protocol adherence across all ${actualCount} subjects. All evaluable subjects exhibited rapid defervescence, platelet stabilization, and zero drug-related serious adverse events.`
        : `Completed full multi-week execution across all ${actualCount} subjects with statistically significant HbA1c reduction, stable fasting blood glucose, and positive safety tolerance.`
    }

    setExecutionHistory(prev => {
      const filtered = prev.filter(p => !(p.trial_id === newRecord.trial_id && p.completed_at === newRecord.completed_at))
      return [newRecord, ...filtered]
    })

    setTrialExecutionCompleted(prev => ({ ...prev, [selectedTrialId]: true }))
    markStageComplete('execution')
    setCurrentStage('endpoints')
  }

  const isExecutionOver = Boolean(trialExecutionCompleted[selectedTrialId])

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
            const unlocked = isStepUnlocked(step.id)
            const isActive = currentStage === step.id
            const isDone = completedStages.has(step.id)
            return (
              <button
                key={step.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setCurrentStage(step.id)}
                title={!unlocked ? `Complete "${getPrevStepLabel(step.id)}" first to unlock` : undefined}
                style={{
                  opacity: !unlocked ? 0.45 : 1,
                  cursor: !unlocked ? 'not-allowed' : 'pointer',
                }}
              >
                <span
                  className="nav-step-num"
                  style={{
                    background: isDone ? '#10B981' : !unlocked ? '#94A3B8' : undefined,
                    color: isDone || !unlocked ? 'white' : undefined,
                  }}
                >
                  {isDone ? '✓' : step.stepNum}
                </span>
                <span style={{ flex: 1 }}>{step.label}</span>
                {!unlocked && <span style={{ fontSize: '0.68rem', opacity: 0.65 }}>🔒</span>}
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
              {availableTrials.find(t => t.trial_id === selectedTrialId)?.condition || selectedDisease}
            </div>
            {/* Workflow progress bar */}
            <div style={{ marginTop: '0.5rem' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginBottom: '0.2rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>Workflow Progress</span>
                <span>{completedStages.size}/{GATED_STEPS.length}</span>
              </div>
              <div style={{ height: 4, borderRadius: 4, background: '#E2E8F0', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  borderRadius: 4,
                  background: 'linear-gradient(90deg, #3B82F6, #10B981)',
                  width: `${(completedStages.size / GATED_STEPS.length) * 100}%`,
                  transition: 'width 0.4s ease',
                }} />
              </div>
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

        <main className="page-body">
          {currentStage === 'volunteers' && (
            <VolunteerDashboard
              disease={selectedDisease.toLowerCase().includes('dengue') ? 'dengue' : 'type2_diabetes'}
              onSelectPatient={pid => setSelectedPatientId(pid)}
              onNavigateToMatching={() => {
                markStageComplete('volunteers')
                setCurrentStage('matching')
              }}
            />
          )}

          {currentStage === 'matching' && (
            isStepUnlocked('matching') ? (
              <PatientMatchingView
                selectedTrialId={selectedTrialId}
                candidates={candidatesByTrial[selectedTrialId] || (matchedCandidates.length > 0 ? matchedCandidates : null)}
                cohortSummary={cohortSummaryByTrial[selectedTrialId] || null}
                onCohortSummaryChange={sum => setCohortSummaryByTrial(prev => ({ ...prev, [selectedTrialId]: sum }))}
                onTrialSelect={(tId, disease) => { setSelectedTrialId(tId); setSelectedDisease(disease) }}
                onMatchingComplete={(candidates, tId) => {
                  setMatchedCandidates(candidates)
                  setCandidatesByTrial(prev => ({ ...prev, [tId]: candidates }))
                  setSelectedTrialId(tId)
                  markStageComplete('matching')
                }}
                onProceedToReview={() => { markStageComplete('matching'); setCurrentStage('review') }}
              />
            ) : (
              <LockedStageView stageName="Trial Matching" prevLabel={getPrevStepLabel('matching')} onGoBack={() => setCurrentStage(getPrevStageId('matching'))} />
            )
          )}

          {currentStage === 'review' && (
            isStepUnlocked('review') ? (
              <EligibilityReviewView
                candidates={candidatesByTrial[selectedTrialId] || matchedCandidates}
                trialId={selectedTrialId}
                reviewDecisions={reviewDecisionsByTrial[selectedTrialId] || {}}
                onReviewDecisionsChange={decisions => setReviewDecisionsByTrial(prev => ({ ...prev, [selectedTrialId]: decisions }))}
                selectedIds={selectedReviewIdsByTrial[selectedTrialId] || new Set()}
                onSelectedIdsChange={ids => setSelectedReviewIdsByTrial(prev => ({ ...prev, [selectedTrialId]: ids }))}
                onProceedToEnrollment={approvedIds => {
                  setApprovedPatientIds(approvedIds)
                  markStageComplete('review')
                  setCurrentStage('enrollment')
                }}
                onNavigateToMatching={() => setCurrentStage('matching')}
              />
            ) : (
              <LockedStageView stageName="Eligibility Review" prevLabel={getPrevStepLabel('review')} onGoBack={() => setCurrentStage(getPrevStageId('review'))} />
            )
          )}

          {currentStage === 'enrollment' && (
            isStepUnlocked('enrollment') ? (
              <EnrollmentView
                trialId={selectedTrialId}
                approvedPatientIds={approvedPatientIds}
                onProceedToExecution={() => {
                  markStageComplete('enrollment')
                  setCurrentStage('execution')
                }}
              />
            ) : (
              <LockedStageView stageName="Subject Enrollment" prevLabel={getPrevStepLabel('enrollment')} onGoBack={() => setCurrentStage(getPrevStageId('enrollment'))} />
            )
          )}

          {currentStage === 'execution' && (
            isStepUnlocked('execution') ? (
              <TrialManagementView
                trialId={selectedTrialId}
                disease={selectedDisease}
                dengueState={dengueStateByTrial[selectedTrialId]}
                onDengueStateChange={state => setDengueStateByTrial(prev => ({ ...prev, [selectedTrialId]: state }))}
                onProceedToEndpoints={handleExecutionComplete}
                onTrialComplete={handleExecutionComplete}
                onInspectPatient={pid => { setSelectedPatientId(pid); setCurrentStage('reports') }}
                onGoToEnrollment={() => setCurrentStage('enrollment')}
              />
            ) : (
              <LockedStageView stageName="Trial Execution" prevLabel={getPrevStepLabel('execution')} onGoBack={() => setCurrentStage(getPrevStageId('execution'))} />
            )
          )}

          {currentStage === 'endpoints' && (
            isStepUnlocked('endpoints') ? (
              !isExecutionOver ? (
                <EmptyTrialExecutionState stageName="Endpoint Analysis" onGoToExecution={() => setCurrentStage('execution')} />
              ) : (
                <EndpointAnalysisView
                  trialId={selectedTrialId}
                  disease={selectedDisease}
                  onProceedToOutcome={() => { markStageComplete('endpoints'); setCurrentStage('outcome') }}
                />
              )
            ) : (
              <LockedStageView stageName="Endpoint Analysis" prevLabel={getPrevStepLabel('endpoints')} onGoBack={() => setCurrentStage(getPrevStageId('endpoints'))} />
            )
          )}

          {currentStage === 'outcome' && (
            isStepUnlocked('outcome') ? (
              !isExecutionOver ? (
                <EmptyTrialExecutionState stageName="Trial Outcome" onGoToExecution={() => setCurrentStage('execution')} />
              ) : (
                <TrialOutcomeView
                  trialId={selectedTrialId}
                  disease={selectedDisease}
                  onProceedToReports={() => { markStageComplete('outcome'); setCurrentStage('reports') }}
                />
              )
            ) : (
              <LockedStageView stageName="Trial Outcome" prevLabel={getPrevStepLabel('outcome')} onGoBack={() => setCurrentStage(getPrevStageId('outcome'))} />
            )
          )}

          {currentStage === 'reports' && (
            isStepUnlocked('reports') ? (
              !isExecutionOver ? (
                <EmptyTrialExecutionState stageName="Clinical Study Reports" onGoToExecution={() => setCurrentStage('execution')} />
              ) : (
                <ReportsView
                  trialId={selectedTrialId}
                  disease={selectedDisease}
                  selectedPatientId={selectedPatientId}
                  onSelectPatient={pid => setSelectedPatientId(pid)}
                  onProceedToML={() => { markStageComplete('reports'); setCurrentStage('ml_research') }}
                />
              )
            ) : (
              <LockedStageView stageName="Clinical Reports" prevLabel={getPrevStepLabel('reports')} onGoBack={() => setCurrentStage(getPrevStageId('reports'))} />
            )
          )}

          {currentStage === 'ml_research' && (
            isStepUnlocked('ml_research') ? (
              !isExecutionOver ? (
                <EmptyTrialExecutionState stageName="ML & Research" onGoToExecution={() => setCurrentStage('execution')} />
              ) : (
                <MLResearchView patientId={selectedPatientId} trialId={selectedTrialId} disease={selectedDisease} />
              )
            ) : (
              <LockedStageView stageName="ML & Research" prevLabel={getPrevStepLabel('ml_research')} onGoBack={() => setCurrentStage(getPrevStageId('ml_research'))} />
            )
          )}

          {currentStage === 'communications' && (
            <PatientCommunicationLog trialId={selectedTrialId} patientId={selectedPatientId || 'DM006'} isStandalonePage={true} />
          )}

          {currentStage === 'history' && (
            <TrialHistoryView executionHistory={executionHistory} />
          )}

          {currentStage === 'upload' && (
            <TrialDataUploadView trialId={selectedTrialId} disease={selectedDisease} />
          )}
        </main>
      </div>

      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Reset Trial Protocol Records"
        message="This will permanently clear all enrolled/executing patients for this trial. Continue?"
        confirmLabel={resettingTrial ? "Resetting..." : "Reset Trial Data"}
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => { if (!resettingTrial) setShowResetConfirm(false) }}
      />
    </div>
  )
}
