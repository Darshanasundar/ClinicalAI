import { useState, useEffect, useRef } from 'react'

export interface TrialSummary {
  trial_id: string
  title: string
  condition: string
  disease: string
  phase: string
  status: string
  intervention: string
  criteria_count: number
  enrollment_target: number
}

export interface CriterionDetail {
  criterion_id: string
  type: 'inclusion' | 'exclusion'
  field: string
  status: 'PASS' | 'FAIL' | 'UNKNOWN'
  source_text: string
  description: string
  patient_value: any
  expected_value: any
  operator: string
  evidence: string
  required: boolean
}

export interface MatchCandidate {
  patient_id: string
  trial_id: string
  eligibility_status: 'POTENTIALLY_ELIGIBLE' | 'NEEDS_REVIEW' | 'INELIGIBLE'
  compatibility_score: number
  match_score: number
  score_label: string
  passed: number
  failed: number
  unknown: number
  manual_review: number
  reasons: string[]
  criteria_detail: CriterionDetail[]
  criteria_summary: { total: number; passed: number; failed: number; unknown: number }
  demographics: { age: number; gender: string; location: string }
  clinical_metrics: Record<string, any>
}

interface Props {
  disease?: string
  selectedTrialId?: string
  candidates?: MatchCandidate[] | null
  cohortSummary?: any | null
  onCohortSummaryChange?: (summary: any | null) => void
  onTrialSelect?: (trialId: string, disease: string) => void
  onMatchingComplete: (results: MatchCandidate[], trialId: string) => void
  onProceedToReview?: () => void
}

export default function PatientMatchingView({
  selectedTrialId = 'NCT05502562',
  candidates: propsCandidates,
  cohortSummary: propsCohortSummary,
  onCohortSummaryChange,
  onTrialSelect,
  onMatchingComplete,
  onProceedToReview,
}: Props) {
  const [trialsList, setTrialsList] = useState<TrialSummary[]>([])
  const [currentTrialId, setCurrentTrialId] = useState<string>(selectedTrialId)
  const [trialDetails, setTrialDetails] = useState<any>(null)
  const [loadingTrials, setLoadingTrials] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [matching, setMatching] = useState(false)
  const [matchingStage, setMatchingStage] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [localCandidates, setLocalCandidates] = useState<MatchCandidate[] | null>(null)
  const [localCohortSummary, setLocalCohortSummary] = useState<any>(null)
  const [inspectingCandidate, setInspectingCandidate] = useState<MatchCandidate | null>(null)

  const candidates = propsCandidates !== undefined ? propsCandidates : localCandidates
  const setCandidates = (next: MatchCandidate[] | null) => {
    setLocalCandidates(next)
    if (next) onMatchingComplete(next, currentTrialId)
  }

  const cohortSummary = propsCohortSummary !== undefined ? propsCohortSummary : localCohortSummary
  const setCohortSummary = (next: any | null) => {
    setLocalCohortSummary(next)
    if (onCohortSummaryChange) onCohortSummaryChange(next)
  }

  const prevTrialRef = useRef(currentTrialId)

  // 1. Fetch available trials dynamically from backend registry
  useEffect(() => {
    setLoadingTrials(true)
    fetch('/api/trials')
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load trials (HTTP ${res.status})`)
        return res.json()
      })
      .then(data => {
        setTrialsList(data)
        setLoadingTrials(false)
        if (data.length > 0 && !data.some((t: TrialSummary) => t.trial_id === currentTrialId)) {
          setCurrentTrialId(data[0].trial_id)
        }
      })
      .catch(err => {
        setError(err.message)
        setLoadingTrials(false)
      })
  }, [])

  // 2. Fetch selected trial details & canonical structured criteria
  useEffect(() => {
    if (!currentTrialId) return
    const trialChanged = prevTrialRef.current !== currentTrialId
    prevTrialRef.current = currentTrialId

    setLoadingDetails(true)
    setError(null)
    if (trialChanged) {
      setCandidates(null)
      setCohortSummary(null)
    }

    fetch(`/api/trials/${currentTrialId}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading trial ${currentTrialId}`)
        return res.json()
      })
      .then(data => {
        setTrialDetails(data)
        setLoadingDetails(false)
        if (onTrialSelect) {
          onTrialSelect(currentTrialId, data.disease || data.condition)
        }
      })
      .catch(err => {
        setError(err.message)
        setLoadingDetails(false)
      })
  }, [currentTrialId])

  // 3. Run deterministic matching engine
  const handleRunMatching = async () => {
    setMatching(true)
    setError(null)
    setCandidates(null)
    setCohortSummary(null)

    try {
      setMatchingStage('Loading candidate cohort from registry...')
      await new Promise(r => setTimeout(r, 250))

      setMatchingStage('Evaluating structured inclusion and exclusion criteria...')
      const res = await fetch('/api/matching/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trial_id: currentTrialId })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Matching failed with HTTP ${res.status}`)
      }

      setMatchingStage('Computing Rule Compatibility Scores and ranking...')
      const data = await res.json()

      setCandidates(data.candidates)
      setCohortSummary({
        total: data.total_patients_analyzed,
        eligible: data.potentially_eligible_count,
        review: data.needs_review_count,
        ineligible: data.ineligible_count,
        bestPatientId: data.best_patient_id,
        bestScore: data.compatibility_score,
      })

      onMatchingComplete(data.candidates, currentTrialId)
    } catch (err: any) {
      setError(err.message || 'Error executing matching engine')
    } finally {
      setMatching(false)
      setMatchingStage('')
    }
  }

  const formatStatus = (status: string) => {
    switch (status) {
      case 'POTENTIALLY_ELIGIBLE':
        return { label: 'Potentially Eligible', badgeClass: 'badge-green', icon: '✓' }
      case 'NEEDS_REVIEW':
        return { label: 'Needs Review', badgeClass: 'badge-amber', icon: '?' }
      case 'INELIGIBLE':
      case 'NOT_ELIGIBLE':
      default:
        return { label: 'Ineligible', badgeClass: 'badge-red', icon: '✗' }
    }
  }

  return (
    <div>
      {/* Header Row */}
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Deterministic Patient–Trial Matching</h1>
          <p className="view-subtitle">
            Evaluates candidate cohorts against canonical structured trial criteria using a deterministic rule engine. No LLM decision-making.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <span className="badge badge-purple" style={{ fontSize: '0.8rem' }}>
            Deterministic Rules Engine
          </span>
        </div>
      </div>

      {/* Honest Technical Banner */}
      <div style={{
        background: '#EFF6FF',
        border: '1px solid #BFDBFE',
        borderRadius: '12px',
        padding: '0.85rem 1.25rem',
        marginBottom: '1.25rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        fontSize: '0.85rem',
        color: '#1E40AF'
      }}>
        <span style={{ fontSize: '1.25rem' }}>ℹ️</span>
        <div>
          <strong>Deterministic Eligibility Evaluation:</strong> Candidates are evaluated using structured criteria with explicit <code>PASS</code> / <code>FAIL</code> / <code>UNKNOWN</code> logic. Match score reflects <em>Rule Compatibility</em> (criteria fulfillment), not clinical probability.
        </div>
      </div>

      {/* Trial Selection & Overview */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ flex: 1, minWidth: '320px' }}>
            <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.5rem', display: 'block' }}>
              Select Active Clinical Trial Protocol
            </label>
            {loadingTrials ? (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Loading registry from ClinicalTrials.gov...</div>
            ) : (
              <select
                className="form-select"
                value={currentTrialId}
                onChange={e => setCurrentTrialId(e.target.value)}
                style={{ fontSize: '0.95rem', fontWeight: 600, padding: '0.65rem 1rem', width: '100%', maxWidth: '540px' }}
              >
                {trialsList.map(t => (
                  <option key={t.trial_id} value={t.trial_id}>
                    [{t.trial_id}] {t.condition} — {t.title.length > 55 ? `${t.title.slice(0, 55)}...` : t.title}
                  </option>
                ))}
              </select>
            )}

            {trialDetails && !loadingDetails && (
              <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className="badge badge-blue">{trialDetails.condition}</span>
                <span className="badge badge-purple">{trialDetails.phase}</span>
                <span className="badge badge-green">
                  {trialDetails.structured_criteria?.length || 0} Structured Criteria
                </span>
                <span className="badge badge-blue">
                  Target: {trialDetails.study_design?.enrollment || 200} Subjects
                </span>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'right' }}>
            <button
              className="btn btn-primary"
              disabled={matching || loadingDetails}
              onClick={handleRunMatching}
              style={{ padding: '0.75rem 1.75rem', fontSize: '1rem', fontWeight: 700 }}
            >
              {matching ? '⟳ Evaluating Cohort...' : '▶ Run Deterministic Matching'}
            </button>
            {matchingStage && (
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-blue)', marginTop: '0.5rem', fontWeight: 600 }}>
                {matchingStage}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', color: '#B91C1C', fontSize: '0.85rem' }}>
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Cohort Summary Card */}
      {cohortSummary && (
        <div className="card" style={{
          background: 'linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 100%)',
          border: '1px solid var(--border-light)',
          padding: '1.25rem 1.5rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-navy)', marginBottom: '0.25rem' }}>
                Evaluation Complete — {cohortSummary.total} Volunteers Analyzed
              </h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Rule compatibility evaluation for protocol <strong>{currentTrialId}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '8px', padding: '0.5rem 1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#065F46', textTransform: 'uppercase', fontWeight: 700 }}>Potentially Eligible</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#059669' }}>{cohortSummary.eligible}</div>
              </div>

              <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '8px', padding: '0.5rem 1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#92400E', textTransform: 'uppercase', fontWeight: 700 }}>Needs Review</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#D97706' }}>{cohortSummary.review}</div>
              </div>

              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', padding: '0.5rem 1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#991B1B', textTransform: 'uppercase', fontWeight: 700 }}>Ineligible</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#DC2626' }}>{cohortSummary.ineligible}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Results Table */}
      {candidates && candidates.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span>Ranked Candidates ({candidates.length})</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 400 }}>
                Ranked by Compatibility Score
              </span>
              {onProceedToReview && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={onProceedToReview}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  Proceed to Review ({candidates.length}) →
                </button>
              )}
            </div>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Patient ID</th>
                  <th>Compatibility Score</th>
                  <th>Eligibility Status</th>
                  <th>Criteria Fulfillment</th>
                  <th>Clinical Flags</th>
                  <th>Reasoning</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c, idx) => {
                  const statusInfo = formatStatus(c.eligibility_status)
                  return (
                    <tr key={c.patient_id} style={{ background: idx === 0 ? '#F0FDF4' : undefined }}>
                      <td style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>#{idx + 1}</td>
                      <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{c.patient_id}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--accent-blue)' }}>
                            {c.compatibility_score}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>/ 100</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${statusInfo.badgeClass}`}>
                          {statusInfo.icon} {statusInfo.label}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: '#059669', fontWeight: 700 }}>✓ {c.passed}</span>
                        <span style={{ color: 'var(--text-muted)' }}> | </span>
                        <span style={{ color: '#DC2626', fontWeight: 700 }}>✗ {c.failed}</span>
                        <span style={{ color: 'var(--text-muted)' }}> | </span>
                        <span style={{ color: '#D97706', fontWeight: 700 }}>? {c.unknown}</span>
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>
                        <div>Age: <strong>{c.demographics.age ?? 'N/A'}</strong></div>
                        {c.clinical_metrics.hba1c != null && <div>HbA1c: <strong>{c.clinical_metrics.hba1c}%</strong></div>}
                        {c.clinical_metrics.platelets != null && <div>Plt: <strong>{Number(c.clinical_metrics.platelets).toLocaleString()}</strong> /uL</div>}
                      </td>
                      <td style={{ fontSize: '0.78rem', maxWidth: '240px' }}>
                        {c.reasons && c.reasons.length > 0 ? (
                          <span style={{ color: c.failed > 0 ? '#DC2626' : '#D97706' }}>
                            {c.reasons[0]}
                          </span>
                        ) : (
                          <span style={{ color: '#059669', fontWeight: 600 }}>
                            All protocol criteria satisfied
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setInspectingCandidate(c)}
                          style={{ whiteSpace: 'nowrap', fontWeight: 600 }}
                        >
                          Why this match? →
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* "Why This Match?" Criterion-Level Reasoning Modal */}
      {inspectingCandidate && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            maxWidth: '780px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.75rem',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bg-subtle)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                    {inspectingCandidate.patient_id}
                  </span>
                  <span className={`badge ${formatStatus(inspectingCandidate.eligibility_status).badgeClass}`}>
                    {formatStatus(inspectingCandidate.eligibility_status).label}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  Rule Compatibility Score: <strong>{inspectingCandidate.compatibility_score} / 100</strong> • Protocol: <strong>{inspectingCandidate.trial_id}</strong>
                </div>
              </div>

              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setInspectingCandidate(null)}
                style={{ fontSize: '1.1rem', padding: '0.2rem 0.6rem' }}
              >
                ✕
              </button>
            </div>

            {/* Criteria Breakdown List */}
            <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1 }}>
              {/* Summary message */}
              {inspectingCandidate.reasons && inspectingCandidate.reasons.length > 0 && (
                <div style={{
                  background: inspectingCandidate.failed > 0 ? '#FEF2F2' : '#FFFBEB',
                  border: `1px solid ${inspectingCandidate.failed > 0 ? '#FECACA' : '#FDE68A'}`,
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem'
                }}>
                  <strong>Primary Adjudication Flags:</strong>
                  <ul style={{ margin: '0.35rem 0 0 1.25rem', padding: 0 }}>
                    {inspectingCandidate.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.75rem' }}>
                Criterion-by-Criterion Evaluation Audit ({inspectingCandidate.criteria_detail?.length || 0})
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {inspectingCandidate.criteria_detail?.map(crit => {
                  const isPass = crit.status === 'PASS'
                  const isFail = crit.status === 'FAIL'
                  const statusBg = isPass ? '#ECFDF5' : isFail ? '#FEF2F2' : '#FFFBEB'
                  const statusColor = isPass ? '#059669' : isFail ? '#DC2626' : '#D97706'
                  const statusBorder = isPass ? '#A7F3D0' : isFail ? '#FECACA' : '#FDE68A'

                  return (
                    <div
                      key={crit.criterion_id}
                      style={{
                        background: statusBg,
                        border: `1px solid ${statusBorder}`,
                        borderRadius: '10px',
                        padding: '0.85rem 1rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.45rem',
                            borderRadius: '4px',
                            background: 'white',
                            color: 'var(--primary-navy)',
                            border: '1px solid var(--border-light)'
                          }}>
                            {crit.criterion_id}
                          </span>
                          <span style={{
                            fontSize: '0.72rem',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            color: crit.type === 'inclusion' ? '#2563EB' : '#7C3AED'
                          }}>
                            {crit.type}
                          </span>
                          <strong style={{ fontSize: '0.86rem', color: 'var(--primary-navy)' }}>
                            {crit.description}
                          </strong>
                        </div>

                        <span style={{
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          color: statusColor,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          {isPass ? '✓ PASS' : isFail ? '✗ FAIL' : '? UNKNOWN'}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', gap: '1.5rem', marginTop: '0.35rem' }}>
                        <div><strong>Patient Value:</strong> {String(crit.patient_value ?? 'Missing')}</div>
                        <div><strong>Required Rule:</strong> {crit.operator} {String(crit.expected_value || '')}</div>
                      </div>

                      {crit.evidence && (
                        <div style={{ fontSize: '0.78rem', color: statusColor, marginTop: '0.35rem', fontStyle: 'italic' }}>
                          Evidence: {crit.evidence}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '1rem 1.75rem',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              justifyContent: 'flex-end',
              background: 'var(--bg-subtle)'
            }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setInspectingCandidate(null)}
              >
                Close Audit Detail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
