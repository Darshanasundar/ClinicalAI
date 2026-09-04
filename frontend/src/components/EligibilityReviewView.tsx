import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import PatientCommunicationLog from './PatientCommunicationLog'
import type { MatchCandidate } from '../types/matching'

interface Props {
  candidates: MatchCandidate[]
  trialId: string
  reviewDecisions?: Record<string, 'APPROVED' | 'REJECTED'>
  onReviewDecisionsChange?: (decisions: Record<string, 'APPROVED' | 'REJECTED'>) => void
  selectedIds?: Set<string>
  onSelectedIdsChange?: (ids: Set<string>) => void
  onProceedToEnrollment: (approvedPatientIds: string[]) => void
  onNavigateToMatching?: () => void
}

export default function EligibilityReviewView({
  candidates,
  trialId,
  reviewDecisions: propsDecisions,
  onReviewDecisionsChange,
  selectedIds: propsSelectedIds,
  onSelectedIdsChange,
  onProceedToEnrollment,
  onNavigateToMatching
}: Props) {
  const [localSelectedIds, setLocalSelectedIds] = useState<Set<string>>(new Set())
  const [localReviewDecisions, setLocalReviewDecisions] = useState<Record<string, 'APPROVED' | 'REJECTED'>>({})
  const [selectedForDetail, setSelectedForDetail] = useState<MatchCandidate | null>(null)
  const [auditTab, setAuditTab] = useState<'criteria' | 'communications'>('criteria')
  const [showEnrollConfirm, setShowEnrollConfirm] = useState(false)

  const selectedIds = propsSelectedIds ?? localSelectedIds
  const setSelectedIds = (next: Set<string>) => {
    if (onSelectedIdsChange) onSelectedIdsChange(next)
    else setLocalSelectedIds(next)
  }

  const reviewDecisions = propsDecisions ?? localReviewDecisions
  const setReviewDecisions = (next: Record<string, 'APPROVED' | 'REJECTED'>) => {
    if (onReviewDecisionsChange) onReviewDecisionsChange(next)
    else setLocalReviewDecisions(next)
  }

  const isDengue = trialId.includes('4935801')

  const toggleSelect = (pid: string) => {
    const next = new Set(selectedIds)
    if (next.has(pid)) next.delete(pid)
    else next.add(pid)
    setSelectedIds(next)
  }

  const selectTop = (n: number) => {
    const top = candidates.slice(0, n).map(c => c.patient_id)
    setSelectedIds(new Set(top))
  }

  const selectAllEligible = () => {
    const eligible = candidates
      .filter(c => c.eligibility_status === 'POTENTIALLY_ELIGIBLE')
      .map(c => c.patient_id)
    setSelectedIds(new Set(eligible))
  }

  const clearSelection = () => {
    setSelectedIds(new Set())
  }

  const handleBulkApprove = () => {
    const next = { ...reviewDecisions }
    selectedIds.forEach(id => {
      next[id] = 'APPROVED'
    })
    setReviewDecisions(next)
  }

  const handleBulkReject = () => {
    const next = { ...reviewDecisions }
    selectedIds.forEach(id => {
      next[id] = 'REJECTED'
    })
    setReviewDecisions(next)
  }

  const approvedList = Object.entries(reviewDecisions)
    .filter(([_, status]) => status === 'APPROVED')
    .map(([id]) => id)

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Eligibility Review & Adjudication Gate</h1>
          <p className="view-subtitle">
            Review matched candidate criteria audits, resolve clinical exceptions, and approve subjects for Trial Enrollment ({trialId}).
          </p>
        </div>
        <div>
          <button
            className="btn btn-primary"
            disabled={approvedList.length === 0}
            onClick={() => setShowEnrollConfirm(true)}
            aria-label={`Enroll ${approvedList.length} approved candidates`}
          >
            Enroll Approved Candidates ({approvedList.length}) →
          </button>
        </div>
      </div>

      {/* Batch Selection & Action Controls Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Quick Select:</span>
            <button className="btn btn-secondary btn-sm" onClick={() => selectTop(10)}>Top 10</button>
            <button className="btn btn-secondary btn-sm" onClick={() => selectTop(25)}>Top 25</button>
            <button className="btn btn-secondary btn-sm" onClick={() => selectTop(50)}>Top 50</button>
            <button className="btn btn-secondary btn-sm" onClick={() => selectTop(100)}>Top 100</button>
            <button className="btn btn-secondary btn-sm" onClick={selectAllEligible}>All Eligible ({candidates.filter(c => c.eligibility_status === 'POTENTIALLY_ELIGIBLE').length})</button>
            <button className="btn btn-secondary btn-sm" onClick={clearSelection}>Clear</button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Selected: <strong>{selectedIds.size}</strong> of {candidates.length}
            </span>
            <button
              className="btn btn-success btn-sm"
              disabled={selectedIds.size === 0}
              onClick={handleBulkApprove}
            >
              ✓ Approve Selected
            </button>
            <button
              className="btn btn-danger btn-sm"
              disabled={selectedIds.size === 0}
              onClick={handleBulkReject}
            >
              ✗ Reject Selected
            </button>
          </div>
        </div>
      </div>

      {/* Candidate Review Table */}
      <div className="card">
        <div className="card-title">
          <span>Matched Cohort Candidates ({candidates.length})</span>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--green-text)' }}>
            Approved for Enrollment: {approvedList.length}
          </span>
        </div>

        {candidates.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 2rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🎯</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.5rem' }}>
              No Matched Candidates Loaded
            </div>
            <p style={{ maxWidth: '480px', margin: '0 auto 1.5rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Run the deterministic patient-trial matching engine in Stage 2 to populate candidate compatibility scores and audit criteria.
            </p>
            {onNavigateToMatching && (
              <button className="btn btn-primary" onClick={onNavigateToMatching}>
                Go to Trial Matching (Stage 2) →
              </button>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.size > 0 && selectedIds.size === candidates.length}
                      onChange={e => e.target.checked ? selectTop(candidates.length) : clearSelection()}
                    />
                  </th>
                  <th>Patient ID</th>
                  <th>Match Score</th>
                  <th>Eligibility Status</th>
                  <th>Criteria (Pass / Fail / Unknown)</th>
                  <th>Clinical Values</th>
                  <th>Reason / Flags</th>
                  <th>Review Decision</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map(c => {
                  const isChecked = selectedIds.has(c.patient_id)
                  const decision = reviewDecisions[c.patient_id]
                  const elig = c.eligibility_status
                  const isElig = elig === 'POTENTIALLY_ELIGIBLE'
                  const isReview = elig === 'NEEDS_REVIEW'
                  const badgeClass = isElig ? 'badge-green' : isReview ? 'badge-amber' : 'badge-red'

                  return (
                    <tr key={c.patient_id} style={{ background: isChecked ? 'var(--accent-blue-subtle)' : undefined }}>
                      <td>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(c.patient_id)}
                        />
                      </td>
                      <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{c.patient_id}</td>
                      <td>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--accent-blue)' }}>
                          {c.match_score.toFixed(1)}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>/100</span>
                      </td>
                      <td>
                        <span className={`badge ${badgeClass}`}>
                          {isElig ? 'Potentially Eligible' : isReview ? 'Needs Review' : 'Ineligible'}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: 'var(--green)', fontWeight: 700 }}>✓ {c.passed}</span> /
                        <span style={{ color: 'var(--red)', fontWeight: 700 }}> ✗ {c.failed}</span> /
                        <span style={{ color: 'var(--text-muted)' }}> ? {c.unknown}</span>
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>
                        {isDengue ? (
                          <div>
                            <div>Plt: <strong>{Number(c.clinical_metrics.platelets || 0).toLocaleString()}</strong> /uL</div>
                            <div>Temp: {String(c.clinical_metrics.temperature ?? 'N/A')}°C</div>
                          </div>
                        ) : (
                          <div>
                            <div>HbA1c: <strong>{String(c.clinical_metrics.hba1c ?? 'N/A')}%</strong></div>
                            <div>FPG: {String(c.clinical_metrics.fasting_glucose ?? 'N/A')} mg/dL</div>
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '0.75rem', maxWidth: '200px' }}>
                        {c.reasons && c.reasons.length > 0 ? (
                          <span style={{ color: 'var(--red)' }}>{c.reasons.join(', ')}</span>
                        ) : (
                          <span style={{ color: 'var(--green)' }}>All core criteria satisfied</span>
                        )}
                      </td>
                      <td>
                        {decision ? (
                          <span className={`badge ${decision === 'APPROVED' ? 'badge-green' : 'badge-red'}`}>
                            {decision}
                          </span>
                        ) : (
                          <span className="badge badge-amber">PENDING</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedForDetail(c)}
                        >
                          Audit Criteria
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Criteria Audit Modal */}
      {selectedForDetail && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Eligibility Criteria Audit: {selectedForDetail.patient_id}</h2>
              <button className="modal-close" onClick={() => setSelectedForDetail(null)}>×</button>
            </div>
            {/* Modal Navigation Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>
              <button
                type="button"
                className={`btn btn-sm ${auditTab === 'criteria' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAuditTab('criteria')}
              >
                📋 Criteria Audit Checklist
              </button>
              <button
                type="button"
                className={`btn btn-sm ${auditTab === 'communications' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAuditTab('communications')}
              >
                💬 Consent & Communications
              </button>
            </div>

            {auditTab === 'criteria' ? (
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                  <span className="badge badge-blue">Compatibility Score: {selectedForDetail.match_score.toFixed(1)} / 100</span>
                  <span className={`badge ${selectedForDetail.eligibility_status === 'POTENTIALLY_ELIGIBLE' ? 'badge-green' : selectedForDetail.eligibility_status === 'NEEDS_REVIEW' ? 'badge-amber' : 'badge-red'}`}>
                    {selectedForDetail.eligibility_status === 'POTENTIALLY_ELIGIBLE' ? 'Potentially Eligible' : selectedForDetail.eligibility_status === 'NEEDS_REVIEW' ? 'Needs Review' : 'Ineligible'}
                  </span>
                  <span>Demographics: {selectedForDetail.demographics.age} yrs, {selectedForDetail.demographics.gender} ({selectedForDetail.demographics.location})</span>
                </div>

                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--primary-navy)' }}>
                  Detailed Criteria Checklist:
                </h4>
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Criterion Description</th>
                        <th>Type</th>
                        <th>Observed Patient Value</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedForDetail.criteria_detail.map((crit: any, idx) => (
                        <tr key={idx}>
                          <td style={{ fontSize: '0.8rem' }}>{crit.description || crit.criterion || crit.source_text}</td>
                          <td style={{ textTransform: 'capitalize', fontSize: '0.78rem' }}>{crit.type}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                            {typeof crit.patient_value === 'object' ? JSON.stringify(crit.patient_value) : String(crit.patient_value ?? 'N/A')}
                          </td>
                          <td>
                            <span className={`badge ${crit.status === 'PASS' ? 'badge-green' : crit.status === 'FAIL' ? 'badge-red' : 'badge-amber'}`}>
                              {crit.status === 'PASS' ? '✓ PASS' : crit.status === 'FAIL' ? '✗ FAIL' : '? UNKNOWN'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div style={{ marginBottom: '1.25rem' }}>
                <PatientCommunicationLog
                  patientId={selectedForDetail.patient_id}
                  trialId={trialId}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                className="btn btn-danger"
                onClick={() => {
                  setReviewDecisions({ ...reviewDecisions, [selectedForDetail.patient_id]: 'REJECTED' })
                  setSelectedForDetail(null)
                }}
              >
                Reject Candidate
              </button>
              <button
                className="btn btn-success"
                onClick={() => {
                  setReviewDecisions({ ...reviewDecisions, [selectedForDetail.patient_id]: 'APPROVED' })
                  setSelectedForDetail(null)
                }}
              >
                Approve for Enrollment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enrollment confirmation dialog */}
      <ConfirmDialog
        isOpen={showEnrollConfirm}
        title="Confirm Patient Enrollment"
        message={`You are about to enroll ${approvedList.length} approved candidate(s) into trial ${trialId}. This action requires investigator confirmation. Continue?`}
        confirmLabel="Confirm Enrollment"
        cancelLabel="Cancel"
        variant="warning"
        onConfirm={() => {
          setShowEnrollConfirm(false)
          onProceedToEnrollment(approvedList)
        }}
        onCancel={() => setShowEnrollConfirm(false)}
      />
    </div>
  )
}
