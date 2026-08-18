import { useState, useEffect } from 'react'

interface TrialOutcome {
  trial_id: string
  status: 'SUCCESS' | 'PARTIALLY_SUCCESSFUL' | 'INCONCLUSIVE' | 'FAILED'
  headline: string
  primary_endpoint_achieved: boolean
  primary_achievement_rate_pct: number
  secondary_achievement_ratio: number
  evidence_summary: string[]
  limitations: string[]
  evaluable_participants: number
}

interface Props {
  trialId: string
  onProceedToReports: () => void
}

export default function TrialOutcomeView({ trialId, onProceedToReports }: Props) {
  const [outcome, setOutcome] = useState<TrialOutcome | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch('/api/analysis/cohort-endpoints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trial_id: trialId })
    })
      .then(res => res.json())
      .then(data => {
        setOutcome(data.trial_outcome)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching outcome:', err)
        setLoading(false)
      })
  }, [trialId])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <div className="spinner" />
        <div style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>Adjudicating evidence-grounded trial outcome...</div>
      </div>
    )
  }

  if (!outcome) {
    return (
      <div className="card">
        <p>No outcome data available for {trialId}.</p>
      </div>
    )
  }

  const isSuccess = outcome.status === 'SUCCESS'
  const isPartial = outcome.status === 'PARTIALLY_SUCCESSFUL'
  const statusColor = isSuccess ? 'var(--green)' : isPartial ? 'var(--amber)' : 'var(--red)'
  const statusBg = isSuccess ? 'var(--green-bg)' : isPartial ? 'var(--amber-bg)' : 'var(--red-bg)'
  const statusBorder = isSuccess ? 'var(--green-border)' : isPartial ? 'var(--amber-border)' : 'var(--red-border)'

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Clinical Trial Outcome Adjudication</h1>
          <p className="view-subtitle">
            Evidence-grounded efficacy and safety determination backed by protocol endpoints ({trialId}).
          </p>
        </div>
        <div>
          <button className="btn btn-primary" onClick={onProceedToReports}>
            Generate Clinical Reports →
          </button>
        </div>
      </div>

      {/* Outcome Verdict Card */}
      <div className="card" style={{ background: statusBg, borderColor: statusBorder }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="badge" style={{
              background: 'white',
              color: statusColor,
              border: `1px solid ${statusBorder}`,
              fontSize: '0.85rem',
              fontWeight: 800
            }}>
              OVERALL TRIAL OUTCOME: {outcome.status}
            </span>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary-navy)', marginTop: '0.6rem' }}>
              {outcome.headline}
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              Protocol adjudication based on {outcome.evaluable_participants} evaluable trial participants with completed follow-up assessments.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="stat-card" style={{ textAlign: 'center', minWidth: '130px', margin: 0 }}>
              <span className="stat-card-title">Primary Rate</span>
              <span className="stat-card-value" style={{ color: statusColor, fontSize: '1.5rem' }}>
                {outcome.primary_achievement_rate_pct}%
              </span>
            </div>
            <div className="stat-card" style={{ textAlign: 'center', minWidth: '130px', margin: 0 }}>
              <span className="stat-card-title">Secondary Ratio</span>
              <span className="stat-card-value" style={{ color: 'var(--accent-blue)', fontSize: '1.5rem' }}>
                {Math.round(outcome.secondary_achievement_ratio * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Evidence Summary Bullets */}
      <div className="card">
        <div className="card-title">
          <span>Clinical Trial Evidence & Endpoint Findings</span>
        </div>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {outcome.evidence_summary.map((bullet, i) => (
            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', fontSize: '0.9rem' }}>
              <span style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>•</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Study Limitations */}
      <div className="card" style={{ background: 'var(--bg-subtle)' }}>
        <div className="card-title">
          <span>Study Limitations & Methodological Notes</span>
        </div>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {outcome.limitations.map((lim, i) => (
            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <span style={{ color: 'var(--amber)' }}>⚠</span>
              <span>{lim}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
