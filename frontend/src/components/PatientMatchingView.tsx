import { useState, useEffect } from 'react'

interface TrialData {
  trial_id: string
  title: string
  condition: string
  phase: string
  intervention: { name: string; type: string }
  eligibility: { inclusion: string[]; exclusion: string[] }
}

interface MatchCandidate {
  patient_id: string
  disease: string
  eligibility_status: string
  match_score: number
  passed: number
  failed: number
  unknown: number
  reasons: string[]
  criteria_detail: Array<{ criterion: string; type: string; status: string; patient_value: any }>
  demographics: { age: number; gender: string; location: string }
  clinical_metrics: Record<string, any>
}

interface Props {
  disease: string
  onDiseaseChange: (d: string) => void
  onMatchingComplete: (results: MatchCandidate[], trialId: string) => void
}

export default function PatientMatchingView({ disease, onDiseaseChange, onMatchingComplete }: Props) {
  const [trial, setTrial] = useState<TrialData | null>(null)
  const [loadingTrial, setLoadingTrial] = useState(false)
  const [matching, setMatching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [matchResults, setMatchResults] = useState<MatchCandidate[] | null>(null)

  const trialId = disease.toLowerCase().includes('dengue') ? 'NCT04935801' : 'NCT05502562'

  useEffect(() => {
    setLoadingTrial(true)
    setError(null)
    setMatchResults(null)
    fetch(`/api/trials/${trialId}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP error ${res.status}`)
        return res.json()
      })
      .then(data => {
        setTrial(data)
        setLoadingTrial(false)
      })
      .catch(err => {
        setError(err.message)
        setLoadingTrial(false)
      })
  }, [disease, trialId])

  const runMatching = async () => {
    setMatching(true)
    setError(null)
    try {
      const res = await fetch('/api/matching/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trial_id: trialId,
          disease: disease
        })
      })
      if (!res.ok) throw new Error(`Matching failed: ${res.status}`)
      const data = await res.json()
      setMatchResults(data.candidates)
      onMatchingComplete(data.candidates, trialId)
    } catch (err: any) {
      setError(err.message || 'Error running matching engine')
    } finally {
      setMatching(false)
    }
  }

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Patient–Trial Matching Engine</h1>
          <p className="view-subtitle">
            Match volunteer cohorts against active clinical trial protocols with deterministic rule evaluation and priority hard-exclusion auditing.
          </p>
        </div>
      </div>

      {/* Disease & Trial Selector Bar */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label className="form-label">Step 1: Select Disease Condition</label>
            <select
              className="form-select"
              style={{ fontWeight: 600, minWidth: '220px' }}
              value={disease}
              onChange={e => onDiseaseChange(e.target.value)}
            >
              <option value="type2_diabetes">Type 2 Diabetes Mellitus</option>
              <option value="dengue">Dengue Fever</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label className="form-label">Step 2: Selected Clinical Trial Protocol</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '1rem', color: 'var(--primary-navy)' }}>
                {trialId}
              </span>
              <span className="badge badge-blue">
                {trial?.phase || 'Phase 3b'}
              </span>
            </div>
          </div>

          <div style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
            <button
              className="btn btn-primary"
              style={{ padding: '0.65rem 1.4rem' }}
              onClick={runMatching}
              disabled={matching || loadingTrial}
            >
              {matching ? (
                <>
                  <span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} />
                  Auditing Cohort Criteria...
                </>
              ) : (
                '⚡ Start Matching Engine'
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'var(--red-bg)', borderColor: 'var(--red-border)', color: 'var(--red-text)' }}>
          ⚠ {error}
        </div>
      )}

      {/* Trial Profile & Criteria Section */}
      {trial && (
        <div className="card">
          <div className="card-title">
            <span>Protocol: {trial.title}</span>
            <span className="badge badge-purple">{trial.intervention.name}</span>
          </div>

          {/* Separated Inclusion vs Exclusion Criteria */}
          <div className="criteria-split">
            <div className="criteria-box criteria-box-inc">
              <div className="criteria-title">
                <span>✓</span>
                <span>INCLUSION CRITERIA</span>
              </div>
              <ul className="criteria-list">
                {trial.eligibility.inclusion.map((inc, i) => (
                  <li key={i} className="criteria-item">
                    <span style={{ color: 'var(--green)', fontWeight: 700 }}>✓</span>
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="criteria-box criteria-box-exc">
              <div className="criteria-title">
                <span>✗</span>
                <span>EXCLUSION CRITERIA (Hard Priority)</span>
              </div>
              <ul className="criteria-list">
                {trial.eligibility.exclusion.map((exc, i) => (
                  <li key={i} className="criteria-item">
                    <span style={{ color: 'var(--red)', fontWeight: 700 }}>✗</span>
                    <span>{exc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Match Results Preview Banner */}
      {matchResults && (
        <div className="card" style={{ background: 'var(--accent-blue-subtle)', borderColor: 'var(--accent-blue-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ color: 'var(--primary-navy)', fontWeight: 700 }}>
                Matching Engine Complete: {matchResults.length} Volunteers Evaluated
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Potentially Eligible: <strong>{matchResults.filter(r => r.eligibility_status === 'POTENTIALLY_ELIGIBLE').length}</strong> | Needs Review: <strong>{matchResults.filter(r => r.eligibility_status === 'NEEDS_REVIEW').length}</strong> | Ineligible: <strong>{matchResults.filter(r => r.eligibility_status.includes('INELIGIBLE')).length}</strong>
              </p>
            </div>
            <span className="badge badge-green" style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}>
              Proceed to Stage 3: Eligibility Review ↓
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
