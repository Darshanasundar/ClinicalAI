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
  const [quickFillingPatient, setQuickFillingPatient] = useState<string | null>(null)
  const [quickFillingAll, setQuickFillingAll] = useState(false)
  const [quickFillNotice, setQuickFillNotice] = useState<string | null>(null)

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

  // ⚡ Quick Fill single patient milestone
  const handleQuickFillPatient = async (p: PatientRow) => {
    setQuickFillingPatient(p.patient_id)
    try {
      const dayNum = (p.completed_count || 0) + 1
      let defaults: any = null
      try {
        const res = await fetch(`/api/followup/trial/${trialId}/patient-defaults?patient_id=${p.patient_id}&day_number=${dayNum}`)
        if (res.ok) defaults = await res.json()
      } catch {}

      const visitName = p.current_visit || (dayNum === 1 ? 'Baseline' : `Week ${dayNum * 12}`)
      const payload = {
        patient_id: p.patient_id,
        trial_id: trialId,
        visit_name: visitName,
        visit_number: dayNum,
        visit_date: new Date().toISOString().split('T')[0],
        hba1c: defaults?.hba1c ?? (dayNum === 1 ? 8.8 : dayNum === 2 ? 8.0 : dayNum === 3 ? 7.3 : 6.8),
        fasting_glucose: defaults?.fasting_glucose ?? (dayNum === 1 ? 170 : dayNum === 2 ? 146 : dayNum === 3 ? 128 : 114),
        weight: defaults?.weight ?? (dayNum === 1 ? 86.5 : dayNum === 2 ? 84.6 : dayNum === 3 ? 83.0 : 81.2),
        blood_pressure: defaults?.blood_pressure || '124/78',
        treatment_status: 'ACTIVE',
        adherence: defaults?.adherence || 'Adherent (>=80%)',
        dose: defaults?.dose || (dayNum === 1 ? 'Oral Semaglutide 14mg Once Daily' : 'Oral Semaglutide 50mg Once Daily'),
        adverse_event: dayNum === 2 ? 'Mild transient nausea' : null,
        adverse_event_severity: dayNum === 2 ? 'Mild' : null,
        adverse_event_description: dayNum === 2 ? 'Transient post-dose nausea upon escalation; resolved spontaneously.' : null,
        action_taken: 'Treatment continued without interruption',
        symptoms: dayNum === 2 ? 'Occasional nausea' : 'No major clinical complaints reported',
        clinical_notes: defaults?.clinical_notes || `Clinical observation recorded for ${visitName}. Steady glycemic improvement noted.`
      }

      const res = await fetch('/api/followup/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error('Failed to record follow-up')

      setQuickFillNotice(`✓ Follow-up for ${p.patient_id} (${visitName}) recorded successfully!`)
      setTimeout(() => setQuickFillNotice(null), 4000)
      await fetchDashboard()
    } catch (err: any) {
      console.error('Error quick-filling patient:', err)
      alert(`Quick Fill failed: ${err.message || 'Unknown error'}`)
    } finally {
      setQuickFillingPatient(null)
    }
  }

  // ⚡ Quick Fill current milestone for all active patients
  const handleQuickFillCurrentMilestoneAll = async () => {
    const pending = (data?.patients || []).filter(p => p.treatment_status === 'Active' && p.completed_count < 5)
    if (pending.length === 0) return

    setQuickFillingAll(true)
    try {
      for (const p of pending) {
        const dayNum = (p.completed_count || 0) + 1
        const visitName = p.current_visit || (dayNum === 1 ? 'Baseline' : `Week ${dayNum * 12}`)
        let defaults: any = null
        try {
          const res = await fetch(`/api/followup/trial/${trialId}/patient-defaults?patient_id=${p.patient_id}&day_number=${dayNum}`)
          if (res.ok) defaults = await res.json()
        } catch {}

        const payload = {
          patient_id: p.patient_id,
          trial_id: trialId,
          visit_name: visitName,
          visit_number: dayNum,
          visit_date: new Date().toISOString().split('T')[0],
          hba1c: defaults?.hba1c ?? (dayNum === 1 ? 8.8 : dayNum === 2 ? 8.0 : dayNum === 3 ? 7.3 : 6.8),
          fasting_glucose: defaults?.fasting_glucose ?? (dayNum === 1 ? 170 : dayNum === 2 ? 146 : dayNum === 3 ? 128 : 114),
          weight: defaults?.weight ?? (dayNum === 1 ? 86.5 : dayNum === 2 ? 84.6 : dayNum === 3 ? 83.0 : 81.2),
          blood_pressure: defaults?.blood_pressure || '124/78',
          treatment_status: 'ACTIVE',
          adherence: defaults?.adherence || 'Adherent (>=80%)',
          dose: defaults?.dose || (dayNum === 1 ? 'Oral Semaglutide 14mg Once Daily' : 'Oral Semaglutide 50mg Once Daily'),
          adverse_event: dayNum === 2 ? 'Mild transient nausea' : null,
          adverse_event_severity: dayNum === 2 ? 'Mild' : null,
          adverse_event_description: dayNum === 2 ? 'Transient post-dose nausea upon escalation; resolved spontaneously.' : null,
          action_taken: 'Treatment continued without interruption',
          symptoms: dayNum === 2 ? 'Occasional nausea' : 'No major clinical complaints reported',
          clinical_notes: defaults?.clinical_notes || `Clinical observation recorded for ${visitName}. Steady glycemic improvement noted.`
        }

        await fetch('/api/followup/record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      }

      setQuickFillNotice(`✓ Auto-filled current milestone for all ${pending.length} active subjects!`)
      setTimeout(() => setQuickFillNotice(null), 5000)
      await fetchDashboard()
    } catch (err: any) {
      console.error('Error quick-filling all subjects:', err)
      alert(`Bulk Quick Fill error: ${err.message}`)
    } finally {
      setQuickFillingAll(false)
    }
  }

  // 🚀 Auto-complete entire follow-up protocol across all subjects
  const handleCompleteFullTrialAll = async () => {
    const pending = (data?.patients || []).filter(p => p.treatment_status === 'Active' && p.completed_count < 5)
    if (pending.length === 0) return

    setQuickFillingAll(true)
    try {
      for (const p of pending) {
        const startDay = (p.completed_count || 0) + 1
        for (let dayNum = startDay; dayNum <= 5; dayNum++) {
          const visitNames = ['Baseline', 'Week 12', 'Week 24', 'Week 40 (Primary Endpoint)', 'Final Assessment']
          const visitName = visitNames[dayNum - 1] || `Visit ${dayNum}`
          let defaults: any = null
          try {
            const res = await fetch(`/api/followup/trial/${trialId}/patient-defaults?patient_id=${p.patient_id}&day_number=${dayNum}`)
            if (res.ok) defaults = await res.json()
          } catch {}

          const payload = {
            patient_id: p.patient_id,
            trial_id: trialId,
            visit_name: visitName,
            visit_number: dayNum,
            visit_date: new Date().toISOString().split('T')[0],
            hba1c: defaults?.hba1c ?? (dayNum === 1 ? 8.8 : dayNum === 2 ? 8.0 : dayNum === 3 ? 7.3 : dayNum === 4 ? 6.8 : 6.7),
            fasting_glucose: defaults?.fasting_glucose ?? (dayNum === 1 ? 170 : dayNum === 2 ? 146 : dayNum === 3 ? 128 : 114),
            weight: defaults?.weight ?? (dayNum === 1 ? 86.5 : dayNum === 2 ? 84.6 : dayNum === 3 ? 83.0 : 81.2),
            blood_pressure: defaults?.blood_pressure || '124/78',
            treatment_status: 'ACTIVE',
            adherence: defaults?.adherence || 'Adherent (>=80%)',
            dose: defaults?.dose || (dayNum === 1 ? 'Oral Semaglutide 14mg Once Daily' : 'Oral Semaglutide 50mg Once Daily'),
            adverse_event: dayNum === 2 ? 'Mild transient nausea' : null,
            adverse_event_severity: dayNum === 2 ? 'Mild' : null,
            adverse_event_description: dayNum === 2 ? 'Transient post-dose nausea upon escalation; resolved spontaneously.' : null,
            action_taken: 'Treatment continued without interruption',
            symptoms: dayNum === 2 ? 'Occasional nausea' : 'No major clinical complaints reported',
            clinical_notes: defaults?.clinical_notes || `Clinical observation recorded for ${visitName}. Steady glycemic improvement noted.`
          }

          await fetch('/api/followup/record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
        }
      }

      setQuickFillNotice(`✓ Full trial protocol auto-completed for all ${pending.length} subjects! Ready for endpoint analysis.`)
      setTimeout(() => setQuickFillNotice(null), 6000)
      await fetchDashboard()
    } catch (err: any) {
      console.error('Error completing trial protocol:', err)
      alert(`Protocol completion error: ${err.message}`)
    } finally {
      setQuickFillingAll(false)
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

      {/* ⚡ Quick Fill Demo Data Banner */}
      {!isDengue && (data?.patients || []).some(p => p.treatment_status === 'Active' && p.completed_count < 5) && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
            border: '1px solid #C7D2FE',
            padding: '1rem 1.25rem',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            borderRadius: '10px'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, color: '#3730A3', fontSize: '1rem' }}>
              <span>⚡ Quick Fill Demo Data (Type 2 Diabetes)</span>
              <span className="badge badge-purple" style={{ fontSize: '0.72rem' }}>Oral Semaglutide Protocol</span>
            </div>
            <div style={{ fontSize: '0.83rem', color: '#4338CA', marginTop: '0.25rem' }}>
              Instantly record realistic longitudinal follow-up milestones (HbA1c, FPG, weight change) for enrolled diabetes participants.
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-sm"
              style={{ background: '#4F46E5', color: 'white', fontWeight: 700 }}
              onClick={handleQuickFillCurrentMilestoneAll}
              disabled={quickFillingAll}
            >
              {quickFillingAll ? 'Populating...' : '⚡ Quick Fill Current Milestone (All)'}
            </button>
            <button
              className="btn btn-sm"
              style={{ background: '#059669', color: 'white', fontWeight: 700 }}
              onClick={handleCompleteFullTrialAll}
              disabled={quickFillingAll}
            >
              {quickFillingAll ? 'Completing Protocol...' : '🚀 Complete Full Protocol (All Milestones)'}
            </button>
          </div>
        </div>
      )}

      {quickFillNotice && (
        <div className="card" style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#065F46', padding: '0.75rem 1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>✓</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{quickFillNotice}</span>
        </div>
      )}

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
                        {!isDengue && (
                          <button
                            className="btn btn-sm"
                            style={{
                              background: '#EEF2FF',
                              color: '#4F46E5',
                              borderColor: '#C7D2FE',
                              fontWeight: 600,
                              whiteSpace: 'nowrap'
                            }}
                            disabled={quickFillingPatient === p.patient_id || quickFillingAll || p.treatment_status === 'Completed' || p.completed_count >= 5}
                            onClick={() => handleQuickFillPatient(p)}
                            title={`Quick fill demo data for ${p.current_visit}`}
                          >
                            {quickFillingPatient === p.patient_id ? 'Filling...' : '⚡ Quick Fill'}
                          </button>
                        )}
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
