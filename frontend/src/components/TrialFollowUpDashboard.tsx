import { useState, useEffect } from 'react'
import AddFollowUpModal from './AddFollowUpModal'

interface PatientRow {
  patient_id: string
  current_visit: string
  last_followup: string
  next_followup: string
  treatment_status: string
  endpoint_status: string
  endpoint_status_raw: string
  safety_status: string
  overall_trial_status: string
  completed_count: number
  has_missed: boolean
  adverse_events_count: number
}

interface DashboardData {
  trial_id: string
  total_enrolled: number
  active: number
  completed: number
  withdrawn: number
  missed_visits: number
  completion_rate_pct: number
  patients: PatientRow[]
}

interface Props {
  trialId: string
  disease: string
  onSelectPatient: (patientId: string) => void
  onProceedToEndpoints: () => void
}

export default function TrialFollowUpDashboard({ trialId, disease, onSelectPatient, onProceedToEndpoints }: Props) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('ALL')
  const [search, setSearch] = useState('')
  const [activeModalPatient, setActiveModalPatient] = useState<string | null>(null)
  const [activeModalVisit, setActiveModalVisit] = useState<string>('Baseline')

  const isDengue = trialId.includes('4935801') || disease.toLowerCase().includes('dengue')

  const fetchDashboard = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/followup/trial/${trialId}`)
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } catch (err) {
      console.error('Error fetching follow-up dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [trialId])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <div className="spinner" />
        <div style={{ marginTop: '0.5rem' }}>Loading trial follow-up cohort registry...</div>
      </div>
    )
  }

  const patients = data?.patients || []

  const filteredPatients = patients.filter(p => {
    const matchesSearch = p.patient_id.toLowerCase().includes(search.toLowerCase())
    if (!matchesSearch) return false

    if (filter === 'ALL') return true
    if (filter === 'COMPLETED') return p.treatment_status === 'Completed' || p.completed_count >= 4
    if (filter === 'ACTIVE') return p.treatment_status === 'Active'
    if (filter === 'MISSED') return p.has_missed
    if (filter === 'ACHIEVED') return p.endpoint_status_raw === 'RESPONDER'
    if (filter === 'NOT_ACHIEVED') return p.endpoint_status_raw === 'NON_RESPONDER'
    if (filter === 'SAFETY') return p.safety_status.includes('Review')
    return true
  })

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Trial Execution & Clinical Follow-Up Dashboard</h1>
          <p className="view-subtitle">
            Longitudinal patient cohort monitoring, regular follow-up data entry, visit scheduling, and primary endpoint progress ({trialId}).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchDashboard}>
            🔄 Refresh Registry
          </button>
          <button className="btn btn-primary" onClick={onProceedToEndpoints}>
            Proceed to Endpoint Analysis →
          </button>
        </div>
      </div>

      {/* Trial Level Metric Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card-title">Enrolled Cohort</span>
          <span className="stat-card-value">{data?.total_enrolled || 0}</span>
          <span className="stat-card-sub">In {trialId}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Active in Follow-up</span>
          <span className="stat-card-value" style={{ color: 'var(--accent-blue)' }}>
            {data?.active || 0}
          </span>
          <span className="stat-card-sub">Under active treatment</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Completed Follow-ups</span>
          <span className="stat-card-value" style={{ color: 'var(--green)' }}>
            {data?.completed || 0}
          </span>
          <span className="stat-card-sub">Ready for endpoints</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Missed Visits</span>
          <span className="stat-card-value" style={{ color: 'var(--amber)' }}>
            {data?.missed_visits || 0}
          </span>
          <span className="stat-card-sub">Documented uncompleted</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Completion Rate</span>
          <span className="stat-card-value" style={{ color: 'var(--purple)' }}>
            {data?.completion_rate_pct || 0}%
          </span>
          <span className="stat-card-sub">
            {data?.completed || 0} of {data?.total_enrolled || 0} subjects
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button className={`btn btn-sm ${filter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('ALL')}>
              All ({patients.length})
            </button>
            <button className={`btn btn-sm ${filter === 'ACTIVE' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('ACTIVE')}>
              Active ({patients.filter(p => p.treatment_status === 'Active').length})
            </button>
            <button className={`btn btn-sm ${filter === 'COMPLETED' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('COMPLETED')}>
              Completed ({patients.filter(p => p.treatment_status === 'Completed' || p.completed_count >= 4).length})
            </button>
            <button className={`btn btn-sm ${filter === 'MISSED' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('MISSED')}>
              Missed Visits ({patients.filter(p => p.has_missed).length})
            </button>
            <button className={`btn btn-sm ${filter === 'ACHIEVED' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('ACHIEVED')}>
              Endpoint Achieved ({patients.filter(p => p.endpoint_status_raw === 'RESPONDER').length})
            </button>
            <button className={`btn btn-sm ${filter === 'NOT_ACHIEVED' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('NOT_ACHIEVED')}>
              Non-Responders ({patients.filter(p => p.endpoint_status_raw === 'NON_RESPONDER').length})
            </button>
            <button className={`btn btn-sm ${filter === 'SAFETY' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('SAFETY')}>
              Safety Review ({patients.filter(p => p.safety_status.includes('Review')).length})
            </button>
          </div>

          <div style={{ width: '220px' }}>
            <input
              type="text"
              className="form-input"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
              placeholder="Search Patient ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Cohort Follow-up Table */}
      <div className="card">
        <div className="card-title">
          <span>Enrolled Participant Registry ({filteredPatients.length})</span>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Current Milestone</th>
                <th>Last Follow-Up</th>
                <th>Next Follow-Up</th>
                <th>Treatment Status</th>
                <th>Primary Endpoint Status</th>
                <th>Safety Status</th>
                <th>Overall Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map(p => {
                const isResponder = p.endpoint_status_raw === 'RESPONDER'
                const isNonResponder = p.endpoint_status_raw === 'NON_RESPONDER'
                const endpointBadge = isResponder ? 'badge-green' : isNonResponder ? 'badge-red' : 'badge-amber'

                return (
                  <tr key={p.patient_id}>
                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      <a
                        href="#"
                        onClick={e => {
                          e.preventDefault()
                          onSelectPatient(p.patient_id)
                        }}
                        style={{ color: 'var(--accent-blue)', textDecoration: 'none' }}
                      >
                        {p.patient_id}
                      </a>
                    </td>
                    <td>
                      <span className="badge badge-purple">{p.current_visit}</span>
                    </td>
                    <td>{p.last_followup}</td>
                    <td style={{ color: p.next_followup === 'None' ? 'var(--text-muted)' : 'var(--accent-blue)', fontWeight: 600 }}>
                      {p.next_followup}
                    </td>
                    <td>
                      <span className={`badge ${p.treatment_status === 'Active' ? 'badge-blue' : 'badge-green'}`}>
                        {p.treatment_status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${endpointBadge}`}>
                        {p.endpoint_status}
                      </span>
                    </td>
                    <td>
                      {p.adverse_events_count > 0 ? (
                        <span className="badge badge-amber">⚠ Review ({p.adverse_events_count} AEs)</span>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Normal / Stable</span>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-blue">{p.overall_trial_status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectPatient(p.patient_id)}
                        >
                          View Timeline
                        </button>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setActiveModalPatient(p.patient_id)
                            setActiveModalVisit(p.current_visit)
                          }}
                        >
                          + Data
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Add Modal */}
      {activeModalPatient && (
        <AddFollowUpModal
          patientId={activeModalPatient}
          trialId={trialId}
          visitName={activeModalVisit}
          isDengue={isDengue}
          onClose={() => setActiveModalPatient(null)}
          onSuccess={fetchDashboard}
        />
      )}
    </div>
  )
}
