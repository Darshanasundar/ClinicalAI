import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import AddFollowUpModal from './AddFollowUpModal'

interface Props {
  patientId: string
  trialId: string
  disease: string
  onBackToDashboard: () => void
}

export default function PatientFollowUpView({ patientId, trialId, disease, onBackToDashboard }: Props) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedVisitForEntry, setSelectedVisitForEntry] = useState<string>('Baseline')
  const [selectedVisitNumber, setSelectedVisitNumber] = useState<number>(1)
  const [missedModalOpen, setMissedModalOpen] = useState(false)
  const [missedReason, setMissedReason] = useState('Patient did not attend scheduled clinic appointment')
  const [quickFilling, setQuickFilling] = useState(false)
  const [quickFillNotice, setQuickFillNotice] = useState<string | null>(null)

  const isDengue = trialId.includes('4935801') || disease.toLowerCase().includes('dengue')

  const fetchTimeline = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/followup/patient/${patientId}?trial_id=${trialId}`)
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } catch (err) {
      console.error('Error loading patient follow-up:', err)
    } finally {
      setLoading(false)
    }
  }

  // ⚡ Quick Fill demo data for a specific visit
  const handleQuickFillVisit = async (vName: string, vNum: number) => {
    setQuickFilling(true)
    try {
      let defaults: any = null
      try {
        const res = await fetch(`/api/followup/trial/${trialId}/patient-defaults?patient_id=${patientId}&day_number=${vNum}`)
        if (res.ok) defaults = await res.json()
      } catch {}

      const payload = {
        patient_id: patientId,
        trial_id: trialId,
        visit_name: vName,
        visit_number: vNum,
        visit_date: new Date().toISOString().split('T')[0],
        hba1c: defaults?.hba1c ?? (vNum === 1 ? 8.8 : vNum === 2 ? 8.0 : vNum === 3 ? 7.3 : 6.8),
        fasting_glucose: defaults?.fasting_glucose ?? (vNum === 1 ? 170 : vNum === 2 ? 146 : vNum === 3 ? 128 : 114),
        weight: defaults?.weight ?? (vNum === 1 ? 86.5 : vNum === 2 ? 84.6 : vNum === 3 ? 83.0 : 81.2),
        blood_pressure: defaults?.blood_pressure || '124/78',
        treatment_status: 'ACTIVE',
        adherence: defaults?.adherence || 'Adherent (>=80%)',
        dose: defaults?.dose || (vNum === 1 ? 'Oral Semaglutide 14mg Once Daily' : 'Oral Semaglutide 50mg Once Daily'),
        adverse_event: vNum === 2 ? 'Mild transient nausea' : null,
        adverse_event_severity: vNum === 2 ? 'Mild' : null,
        adverse_event_description: vNum === 2 ? 'Transient post-dose nausea upon escalation; resolved spontaneously.' : null,
        action_taken: 'Treatment continued without interruption',
        symptoms: vNum === 2 ? 'Occasional nausea' : 'No major clinical complaints reported',
        clinical_notes: defaults?.clinical_notes || `Clinical observation recorded for ${vName}. Steady glycemic improvement noted.`
      }

      const res = await fetch('/api/followup/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error('Failed to record follow-up')

      setQuickFillNotice(`✓ Follow-up for ${vName} recorded successfully!`)
      setTimeout(() => setQuickFillNotice(null), 4000)
      await fetchTimeline()
    } catch (err: any) {
      console.error('Error quick-filling visit:', err)
      alert(`Quick Fill error: ${err.message}`)
    } finally {
      setQuickFilling(false)
    }
  }

  useEffect(() => {
    fetchTimeline()
  }, [patientId, trialId])

  const handleOpenAdd = (vName: string, vNum: number) => {
    setSelectedVisitForEntry(vName)
    setSelectedVisitNumber(vNum)
    setShowAddModal(true)
  }

  const handleMarkMissed = async () => {
    try {
      await fetch('/api/followup/missed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: patientId,
          trial_id: trialId,
          visit_name: selectedVisitForEntry,
          reason: missedReason
        })
      })
      setMissedModalOpen(false)
      fetchTimeline()
    } catch (err) {
      console.error('Failed to mark missed visit:', err)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <div className="spinner" />
        <div style={{ marginTop: '0.5rem' }}>Loading longitudinal patient records...</div>
      </div>
    )
  }

  if (!data) return null

  const profile = data.patient_profile || {}
  const timeline = data.timeline || []
  const records = data.completed_records || []
  const response = data.response_evaluation || {}
  const adverseEvents = data.adverse_events || []

  // Build chart dataset from completed records
  const chartData = records.map((r: any) => ({
    visit: r.visit_name,
    HbA1c: r.hba1c,
    Weight: r.weight,
    Glucose: r.fasting_glucose,
    Platelets: r.platelets,
    Temperature: r.temperature
  }))

  const nextDueVisit = timeline.find((s: any) => s.status === 'DUE') || timeline.find((s: any) => s.status === 'UPCOMING')

  return (
    <div>
      <div className="view-title-row">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={onBackToDashboard} style={{ marginBottom: '0.5rem' }}>
            ← Back to Follow-up Cohort Dashboard
          </button>
          <h1 className="view-title">Longitudinal Patient Follow-Up: {patientId}</h1>
          <p className="view-subtitle">
            Track scheduled visit milestones, enter laboratory measurements, evaluate primary endpoint achievement, and monitor adverse events.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          {nextDueVisit && (
            <>
              {!isDengue && (
                <button
                  className="btn btn-secondary"
                  style={{
                    background: '#EEF2FF',
                    color: '#4F46E5',
                    borderColor: '#C7D2FE',
                    fontWeight: 700
                  }}
                  onClick={() => handleQuickFillVisit(nextDueVisit.visit_name, nextDueVisit.visit_number)}
                  disabled={quickFilling}
                >
                  {quickFilling ? 'Filling...' : `⚡ Quick Fill (${nextDueVisit.short_name || nextDueVisit.visit_name})`}
                </button>
              )}
              <button
                className="btn btn-primary"
                onClick={() => handleOpenAdd(nextDueVisit.visit_name, nextDueVisit.visit_number)}
              >
                + Add Follow-up Data ({nextDueVisit.visit_name})
              </button>
            </>
          )}
        </div>
      </div>

      {quickFillNotice && (
        <div className="card" style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#065F46', padding: '0.75rem 1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>✓</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{quickFillNotice}</span>
        </div>
      )}

      {/* Patient Header Dossier Card */}
      <div className="card" style={{ background: 'white', borderLeft: '5px solid var(--accent-blue)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary-navy)' }}>
                PATIENT {patientId}
              </h2>
              <span className="badge badge-green">ACTIVE IN STUDY</span>
              <span className="badge badge-purple">{trialId}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', marginTop: '1rem', fontSize: '0.85rem' }}>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Condition / Disease</div>
                <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>{isDengue ? 'Dengue Fever' : 'Type 2 Diabetes'}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Assigned Intervention</div>
                <div style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>
                  {isDengue ? 'DENV-01 Antiviral 600mg BID' : 'Oral Semaglutide 50mg Once Daily'}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Age / Gender / Site</div>
                <div style={{ fontWeight: 600 }}>{profile.Age || 45} yrs • {profile.Gender || 'Female'} ({profile.Location || 'Site 01'})</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Visits Completed</div>
                <div style={{ fontWeight: 700, color: 'var(--green)' }}>{data.completed_visits_count} of {data.total_expected_visits} Milestones</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Visit Timeline */}
      <div className="card">
        <div className="card-title">
          <span>Scheduled Follow-Up Protocol Milestones</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Protocol Schedule: {trialId}
          </span>
        </div>

        <div className="protocol-timeline">
          {timeline.map((step: any) => {
            const isComp = step.status === 'COMPLETED'
            const isDue = step.status === 'DUE'
            const isMiss = step.status === 'MISSED'

            return (
              <div
                key={step.visit_name}
                className={`timeline-step ${isDue ? 'active' : isComp ? 'completed' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleOpenAdd(step.visit_name, step.visit_number)}
              >
                <div
                  className="timeline-dot"
                  style={{
                    borderColor: isMiss ? 'var(--amber)' : undefined,
                    background: isMiss ? 'var(--amber-bg)' : undefined,
                    color: isMiss ? 'var(--amber-text)' : undefined
                  }}
                >
                  {isComp ? '✓' : isMiss ? '⚠' : isDue ? '●' : '○'}
                </div>
                <div className="timeline-label" style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700 }}>{step.short_name || step.visit_name}</div>
                  <div style={{ fontSize: '0.7rem', color: isComp ? 'var(--green-text)' : isMiss ? 'var(--amber-text)' : isDue ? 'var(--accent-blue)' : 'var(--text-muted)' }}>
                    {step.status}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '0.5rem', fontSize: '0.8rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><span style={{ color: 'var(--green)' }}>✓</span> Completed</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><span style={{ color: 'var(--accent-blue)' }}>●</span> Due / Current</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><span style={{ color: 'var(--text-muted)' }}>○</span> Upcoming</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><span style={{ color: 'var(--amber)' }}>⚠</span> Missed</span>
        </div>
      </div>

      {/* Response Status Card & Latest Measurements */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Endpoint Response Card */}
        <div className="card" style={{ margin: 0 }}>
          <div className="card-title">
            <span>Primary Endpoint & Clinical Response</span>
          </div>

          <div style={{
            background: response.status === 'RESPONDER' ? 'var(--green-bg)' : response.status === 'NON_RESPONDER' ? 'var(--red-bg)' : 'var(--amber-bg)',
            borderColor: response.status === 'RESPONDER' ? 'var(--green-border)' : response.status === 'NON_RESPONDER' ? 'var(--red-border)' : 'var(--amber-border)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderRadius: '10px',
            padding: '1.25rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className={`badge ${response.badge_class}`}>
                  {response.label}
                </span>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '0.4rem', color: 'var(--primary-navy)' }}>
                  {response.status === 'RESPONDER' ? 'Confirmed Therapeutic Responder' : response.status === 'NON_RESPONDER' ? 'Observed Non-Responder' : 'Awaiting Milestone Data'}
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  {response.reason || response.target_criteria}
                </p>
              </div>
            </div>

            {response.baseline_value && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1rem', background: 'white', padding: '0.75rem', borderRadius: '8px' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Baseline Value</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{response.baseline_value}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Milestone Follow-up</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{response.final_value}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Total Delta</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: response.achieved ? 'var(--green)' : 'var(--red)' }}>
                    {response.change}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Follow-Up Actions */}
        <div className="card" style={{ margin: 0 }}>
          <div className="card-title">
            <span>Milestone Quick Actions</span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Select a scheduled visit milestone to record new laboratory observations or document an unattended missed appointment.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {timeline.map((st: any) => (
              <div key={st.visit_name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: 'var(--bg-subtle)', borderRadius: '6px' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{st.visit_name}</span>
                  <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>({st.status})</span>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleOpenAdd(st.visit_name, st.visit_number)}>
                    {st.status === 'COMPLETED' ? 'Edit' : 'Record'}
                  </button>
                  {st.status !== 'COMPLETED' && (
                    <button
                      className="btn btn-sm"
                      style={{ background: 'var(--amber-bg)', color: 'var(--amber-text)', border: '1px solid var(--amber-border)' }}
                      onClick={() => {
                        setSelectedVisitForEntry(st.visit_name)
                        setMissedModalOpen(true)
                      }}
                    >
                      Missed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Measurement History Chart & Table */}
      <div className="card">
        <div className="card-title">
          <span>Longitudinal Measurement Trajectory</span>
        </div>

        {chartData.length > 0 ? (
          <div style={{ height: '280px', width: '100%', marginBottom: '1.5rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                <XAxis dataKey="visit" stroke="var(--text-secondary)" fontSize={12} />
                <YAxis stroke="var(--text-secondary)" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-light)' }} />
                <Legend />
                {!isDengue ? (
                  <>
                    <Line type="monotone" dataKey="HbA1c" stroke="#2563EB" strokeWidth={3} dot={{ r: 5 }} />
                    <Line type="monotone" dataKey="Weight" stroke="#059669" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="Glucose" stroke="#D97706" strokeWidth={2} dot={{ r: 4 }} />
                  </>
                ) : (
                  <>
                    <Line type="monotone" dataKey="Platelets" stroke="#2563EB" strokeWidth={3} dot={{ r: 5 }} />
                    <Line type="monotone" dataKey="Temperature" stroke="#DC2626" strokeWidth={2} dot={{ r: 4 }} />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
            No completed follow-up records submitted yet. Click "+ Add Follow-up Data" above to enter measurements.
          </div>
        )}

        {/* Historical Records Table */}
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit Milestone</th>
                <th>Assessment Date</th>
                {!isDengue ? (
                  <>
                    <th>HbA1c (%)</th>
                    <th>FPG (mg/dL)</th>
                    <th>Weight (kg)</th>
                    <th>Blood Pressure</th>
                  </>
                ) : (
                  <>
                    <th>Platelet Count (/uL)</th>
                    <th>Temperature (°C)</th>
                    <th>Hematocrit (%)</th>
                    <th>Blood Pressure</th>
                  </>
                )}
                <th>Treatment Adherence</th>
                <th>Adverse Events</th>
                <th>Clinical Notes</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r: any) => (
                <tr key={r.follow_up_id || r.visit_name}>
                  <td style={{ fontWeight: 700 }}>{r.visit_name}</td>
                  <td>{r.visit_date}</td>
                  {!isDengue ? (
                    <>
                      <td style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>
                        {r.hba1c != null ? `${r.hba1c}%` : 'Not recorded'}
                      </td>
                      <td>{r.fasting_glucose != null ? `${r.fasting_glucose} mg/dL` : 'Not recorded'}</td>
                      <td>{r.weight != null ? `${r.weight} kg` : 'Not recorded'}</td>
                      <td>{r.blood_pressure || 'Not recorded'}</td>
                    </>
                  ) : (
                    <>
                      <td style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>
                        {r.platelets != null ? `${r.platelets.toLocaleString()} /uL` : 'Not recorded'}
                      </td>
                      <td>{r.temperature != null ? `${r.temperature}°C` : 'Not recorded'}</td>
                      <td>{r.hematocrit != null ? `${r.hematocrit}%` : 'Not recorded'}</td>
                      <td>{r.blood_pressure || 'Not recorded'}</td>
                    </>
                  )}
                  <td>
                    <span className="badge badge-green">{r.adherence || 'Adherent'}</span>
                  </td>
                  <td>
                    {r.adverse_event ? (
                      <span className="badge badge-amber">⚠ {r.adverse_event} ({r.adverse_event_severity})</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>None</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.78rem', maxWidth: '200px' }}>{r.clinical_notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Safety & Adverse Events Section */}
      {adverseEvents.length > 0 && (
        <div className="card" style={{ background: '#FFFDF5', borderColor: 'var(--amber-border)' }}>
          <div className="card-title">
            <span style={{ color: 'var(--amber-text)' }}>⚠ Adverse Events & Safety Log ({adverseEvents.length})</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Milestone Visit</th>
                  <th>Adverse Event</th>
                  <th>Severity</th>
                  <th>Description</th>
                  <th>Action Taken</th>
                </tr>
              </thead>
              <tbody>
                {adverseEvents.map((ae: any, idx: number) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{ae.visit}</td>
                    <td style={{ fontWeight: 700, color: 'var(--amber-text)' }}>{ae.event}</td>
                    <td><span className="badge badge-amber">{ae.severity}</span></td>
                    <td style={{ fontSize: '0.8rem' }}>{ae.description}</td>
                    <td style={{ fontSize: '0.8rem' }}>{ae.action_taken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Follow-Up Modal */}
      {showAddModal && (
        <AddFollowUpModal
          patientId={patientId}
          trialId={trialId}
          visitName={selectedVisitForEntry}
          visitNumber={selectedVisitNumber}
          isDengue={isDengue}
          onClose={() => setShowAddModal(false)}
          onSuccess={fetchTimeline}
        />
      )}

      {/* Mark Missed Visit Modal */}
      {missedModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Mark Visit as Missed</h3>
              <button className="modal-close" onClick={() => setMissedModalOpen(false)}>×</button>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                Document an uncompleted scheduled visit for <strong>{patientId}</strong> ({selectedVisitForEntry}). The patient will remain active in the clinical trial.
              </p>
              <label className="form-label">Reason for Missed Visit</label>
              <input
                type="text"
                className="form-input"
                value={missedReason}
                onChange={e => setMissedReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button className="btn btn-secondary" onClick={() => setMissedModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleMarkMissed}>
                Confirm Missed Visit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
