import { useState, useEffect } from 'react'

interface EnrolledParticipant {
  enrollment_id: string
  patient_id: string
  trial_id: string
  enrollment_date: string
  status: 'ENROLLED' | 'WITHDRAWN' | 'COMPLETED' | 'SCREEN_FAILED'
  assigned_arm: string
  current_timepoint: string
  compliance_rate?: number
}

interface Props {
  trialId: string
  approvedPatientIds: string[]
  onProceedToExecution: () => void
  onEnrollmentConfirmed?: () => void
}

export default function EnrollmentView({ trialId, approvedPatientIds, onProceedToExecution, onEnrollmentConfirmed }: Props) {
  const [enrolledList, setEnrolledList] = useState<EnrolledParticipant[]>([])
  const [loading, setLoading] = useState(true)
  const [assignedArm, setAssignedArm] = useState('Standard Investigational Arm')
  const [enrolling, setEnrolling] = useState(false)

  const fetchEnrolled = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/enrollment/${trialId}`)
      if (res.ok) {
        const data = await res.json()
        setEnrolledList(data)
      }
    } catch (err) {
      console.error('Failed to fetch enrollment registry:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEnrolled()
  }, [trialId])

  const handleEnrollApproved = async () => {
    if (approvedPatientIds.length === 0) return
    setEnrolling(true)
    try {
      const res = await fetch('/api/enrollment/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trial_id: trialId,
          patient_ids: approvedPatientIds,
          assigned_arm: assignedArm
        })
      })
      if (res.ok) {
        fetchEnrolled()
        onEnrollmentConfirmed?.()
      }
    } catch (err) {
      console.error('Enrollment error:', err)
    } finally {
      setEnrolling(false)
    }
  }

  const handleStatusChange = async (patientId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/enrollment/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trial_id: trialId,
          patient_id: patientId,
          status: newStatus
        })
      })
      if (res.ok) {
        fetchEnrolled()
      }
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  const activeCount = enrolledList.filter(e => e.status === 'ENROLLED').length
  const completedCount = enrolledList.filter(e => e.status === 'COMPLETED').length
  const withdrawnCount = enrolledList.filter(e => e.status === 'WITHDRAWN').length

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Subject Enrollment Registry</h1>
          <p className="view-subtitle">
            Formal participant registration linking Patient IDs to Study Protocol {trialId}. Manages subject lifecycle and study treatment arm assignments.
          </p>
        </div>
        <div>
          <button
            className="btn btn-primary"
            disabled={enrolledList.length === 0}
            onClick={onProceedToExecution}
          >
            Launch Trial Execution & Follow-Up →
          </button>
        </div>
      </div>

      {/* Enrollment Action Box if approved candidates waiting */}
      {approvedPatientIds.length > 0 && (
        <div className="card" style={{ background: 'var(--green-bg)', borderColor: 'var(--green-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ color: 'var(--green-text)', fontWeight: 700 }}>
                {approvedPatientIds.length} Candidate(s) Approved in Eligibility Review
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                IDs: {approvedPatientIds.slice(0, 10).join(', ')}{approvedPatientIds.length > 10 ? '...' : ''}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <select
                className="form-select"
                value={assignedArm}
                onChange={e => setAssignedArm(e.target.value)}
              >
                <option value="Investigational Oral Semaglutide 50mg">Oral Semaglutide 50 mg Daily</option>
                <option value="Investigational Oral Semaglutide 25mg">Oral Semaglutide 25 mg Daily</option>
                <option value="DENV-01 Antiviral Formulation 600mg">DENV-01 Antiviral 600 mg BID</option>
                <option value="Placebo Control Arm">Placebo Control Arm</option>
              </select>
              <button
                className="btn btn-success"
                onClick={handleEnrollApproved}
                disabled={enrolling}
              >
                {enrolling ? 'Registering...' : `Confirm Enrollment (${approvedPatientIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enrollment Stats Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card-title">Total Registered</span>
          <span className="stat-card-value">{enrolledList.length}</span>
          <span className="stat-card-sub">In {trialId}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Active Enrolled</span>
          <span className="stat-card-value" style={{ color: 'var(--accent-blue)' }}>{activeCount}</span>
          <span className="stat-card-sub">Under active treatment</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Completed Follow-up</span>
          <span className="stat-card-value" style={{ color: 'var(--green)' }}>{completedCount}</span>
          <span className="stat-card-sub">Ready for endpoints</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Withdrawn / Failed</span>
          <span className="stat-card-value" style={{ color: 'var(--amber)' }}>{withdrawnCount}</span>
          <span className="stat-card-sub">Discontinued treatment</span>
        </div>
      </div>

      {/* Enrolled Subjects Table */}
      <div className="card">
        <div className="card-title">
          <span>Active Trial Participants ({enrolledList.length})</span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <div className="spinner" />
          </div>
        ) : enrolledList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No participants currently registered in this trial. Approve candidates in Eligibility Review to enroll them.
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Enrollment ID</th>
                  <th>Patient ID</th>
                  <th>Trial Protocol</th>
                  <th>Enrollment Date</th>
                  <th>Assigned Treatment Arm</th>
                  <th>Current Timepoint</th>
                  <th>Status</th>
                  <th>Compliance</th>
                  <th>Lifecycle Action</th>
                </tr>
              </thead>
              <tbody>
                {enrolledList.map(item => {
                  const isEnrolled = item.status === 'ENROLLED'
                  const isCompleted = item.status === 'COMPLETED'
                  const badgeClass = isEnrolled ? 'badge-blue' : isCompleted ? 'badge-green' : 'badge-amber'

                  return (
                    <tr key={item.enrollment_id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{item.enrollment_id}</td>
                      <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{item.patient_id}</td>
                      <td>{item.trial_id}</td>
                      <td>{item.enrollment_date}</td>
                      <td style={{ fontSize: '0.8rem', fontWeight: 600 }}>{item.assigned_arm}</td>
                      <td>
                        <span className="badge badge-purple">{item.current_timepoint || 'Baseline'}</span>
                      </td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{item.status}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--green)' }}>
                        {item.compliance_rate || 98}%
                      </td>
                      <td>
                        <select
                          className="form-select"
                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                          value={item.status}
                          onChange={e => handleStatusChange(item.patient_id, e.target.value)}
                        >
                          <option value="ENROLLED">Enrolled (Active)</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="WITHDRAWN">Withdrawn</option>
                          <option value="SCREEN_FAILED">Screen Failed</option>
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
