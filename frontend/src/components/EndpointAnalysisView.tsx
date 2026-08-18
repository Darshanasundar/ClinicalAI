import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface EndpointMetric {
  name: string
  type: string
  unit: string
  mean_baseline: number
  mean_followup: number
  mean_change: number
  evaluable_participants: number
  achieved_count: number
  achievement_rate_pct: number
  target_met: boolean
}

interface CohortAnalysis {
  trial_id: string
  evaluable_count: number
  primary: EndpointMetric
  secondary: EndpointMetric[]
}

interface Props {
  trialId: string
  onProceedToOutcome: () => void
}

export default function EndpointAnalysisView({ trialId, onProceedToOutcome }: Props) {
  const [analysis, setAnalysis] = useState<CohortAnalysis | null>(null)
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
        setAnalysis(data.cohort_endpoints)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching cohort endpoints:', err)
        setLoading(false)
      })
  }, [trialId])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <div className="spinner" />
        <div style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>Calculating statistical endpoint metrics...</div>
      </div>
    )
  }

  if (!analysis || !analysis.primary) {
    return (
      <div className="card">
        <p>No endpoint data available. Ensure trial simulation or follow-up data is recorded.</p>
      </div>
    )
  }

  const chartData = [
    {
      name: 'Primary Endpoint',
      AchievementRate: analysis.primary.achievement_rate_pct,
      TargetThreshold: 60
    },
    ...analysis.secondary.map(s => ({
      name: s.name.length > 25 ? s.name.substring(0, 25) + '...' : s.name,
      AchievementRate: s.achievement_rate_pct,
      TargetThreshold: 50
    }))
  ]

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Endpoint Efficacy Analysis</h1>
          <p className="view-subtitle">
            Statistical evaluation of primary and secondary clinical trial endpoints across the active participant cohort ({trialId}).
          </p>
        </div>
        <div>
          <button className="btn btn-primary" onClick={onProceedToOutcome}>
            Adjudicate Trial Outcome →
          </button>
        </div>
      </div>

      {/* Primary Endpoint Hero Card */}
      <div className="card" style={{
        borderLeft: '5px solid var(--accent-blue)',
        background: analysis.primary.target_met ? 'white' : '#FFFDF5'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="badge badge-purple" style={{ marginBottom: '0.5rem' }}>
              PRIMARY CLINICAL ENDPOINT
            </span>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-navy)' }}>
              {analysis.primary.name}
            </h2>
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem', fontSize: '0.85rem' }}>
              <div>Baseline Mean: <strong>{analysis.primary.mean_baseline} {analysis.primary.unit}</strong></div>
              <div>Follow-up Mean: <strong>{analysis.primary.mean_followup} {analysis.primary.unit}</strong></div>
              <div>Mean Change: <strong style={{ color: 'var(--green)' }}>{analysis.primary.mean_change} {analysis.primary.unit}</strong></div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 800, color: analysis.primary.target_met ? 'var(--green)' : 'var(--amber)' }}>
              {analysis.primary.achievement_rate_pct}%
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {analysis.primary.achieved_count} of {analysis.primary.evaluable_participants} participants achieved
            </div>
            <div style={{ marginTop: '0.35rem' }}>
              <span className={`badge ${analysis.primary.target_met ? 'badge-green' : 'badge-amber'}`}>
                {analysis.primary.target_met ? '✓ Predefined Target Met' : 'Partial Response'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Endpoints Table */}
      <div className="card">
        <div className="card-title">
          <span>Secondary Clinical Endpoints</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Total Endpoints Evaluated: {analysis.secondary.length}
          </span>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Endpoint Description</th>
                <th>Baseline Mean</th>
                <th>Follow-up Mean</th>
                <th>Mean Change</th>
                <th>Achievement Rate</th>
                <th>Evaluable Subjects</th>
                <th>Target Status</th>
              </tr>
            </thead>
            <tbody>
              {analysis.secondary.map((sec, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 600, fontSize: '0.85rem' }}>{sec.name}</td>
                  <td>{sec.mean_baseline} {sec.unit}</td>
                  <td>{sec.mean_followup} {sec.unit}</td>
                  <td style={{ fontWeight: 700, color: 'var(--green)' }}>
                    {sec.mean_change} {sec.unit}
                  </td>
                  <td>
                    <span style={{ fontWeight: 800, color: 'var(--accent-blue)', fontSize: '0.95rem' }}>
                      {sec.achievement_rate_pct}%
                    </span>
                  </td>
                  <td>{sec.achieved_count} / {sec.evaluable_participants}</td>
                  <td>
                    <span className={`badge ${sec.target_met ? 'badge-green' : 'badge-amber'}`}>
                      {sec.target_met ? '✓ Achieved' : 'Not Met'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Endpoint Comparison Chart */}
      <div className="card">
        <div className="card-title">
          <span>Endpoint Achievement Rates (%)</span>
        </div>
        <div style={{ height: '280px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
              <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={11} interval={0} />
              <YAxis stroke="var(--text-secondary)" domain={[0, 100]} />
              <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-light)' }} />
              <Legend />
              <Bar dataKey="AchievementRate" fill="#2563EB" name="Observed Achievement Rate (%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="TargetThreshold" fill="#94A3B8" name="Protocol Target Threshold (%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
