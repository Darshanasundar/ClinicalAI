import { useState } from 'react'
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

export default function App() {
  const [currentStage, setCurrentStage] = useState<WorkflowStage>('volunteers')
  const [selectedDisease, setSelectedDisease] = useState<string>('type2_diabetes')
  const [selectedTrialId, setSelectedTrialId] = useState<string>('NCT05502562')
  const [matchedCandidates, setMatchedCandidates] = useState<any[]>([])
  const [approvedPatientIds, setApprovedPatientIds] = useState<string[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)

  const handleDiseaseChange = (d: string) => {
    setSelectedDisease(d)
    const newTrialId = d.toLowerCase().includes('dengue') ? 'NCT04935801' : 'NCT05502562'
    setSelectedTrialId(newTrialId)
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
              <span>{step.label}</span>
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
              onProceedToEndpoints={() => setCurrentStage('endpoints')}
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
            />
          )}

          {currentStage === 'outcome' && (
            <TrialOutcomeView
              trialId={selectedTrialId}
              onProceedToReports={() => setCurrentStage('reports')}
            />
          )}

          {currentStage === 'reports' && (
            <ReportsView
              trialId={selectedTrialId}
              disease={selectedDisease}
              selectedPatientId={selectedPatientId}
              onSelectPatient={pid => setSelectedPatientId(pid)}
            />
          )}

          {currentStage === 'ml_research' && (
            <MLResearchView
              patientId={selectedPatientId}
              trialId={selectedTrialId}
              disease={selectedDisease}
            />
          )}

          {currentStage === 'history' && <TrialHistoryView />}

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
