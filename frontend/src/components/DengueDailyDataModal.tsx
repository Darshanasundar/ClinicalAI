import { useState, useEffect } from 'react'

interface Props {
  patientId: string
  patientName?: string
  trialId: string
  trialDay: number
  initialRecord?: any
  onClose: () => void
  onSuccess: (dayCompleted?: boolean) => void
}

export default function DengueDailyDataModal({
  patientId,
  patientName,
  trialId,
  trialDay,
  initialRecord,
  onClose,
  onSuccess
}: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmStep, setConfirmStep] = useState(false)

  const [formData, setFormData] = useState({
    patient_name: patientName || `Participant ${patientId}`,
    visit_date: initialRecord?.visit_date || new Date().toISOString().split('T')[0],
    temperature: initialRecord?.temperature != null ? String(initialRecord.temperature) : '',
    platelets: initialRecord?.platelets != null ? String(initialRecord.platelets) : '',
    wbc: initialRecord?.wbc != null ? String(initialRecord.wbc) : '',
    hematocrit: initialRecord?.hematocrit != null ? String(initialRecord.hematocrit) : '',
    blood_pressure: initialRecord?.blood_pressure || '118/76',
    heart_rate: initialRecord?.heart_rate != null ? String(initialRecord.heart_rate) : '82',
    oxygen_saturation: initialRecord?.oxygen_saturation != null ? String(initialRecord.oxygen_saturation) : '98',
    
    // Symptoms
    has_fever: initialRecord?.has_fever || false,
    has_headache: initialRecord?.has_headache || false,
    has_body_pain: initialRecord?.has_body_pain || false,
    has_nausea: initialRecord?.has_nausea || false,
    has_bleeding_signs: initialRecord?.has_bleeding_signs || false,
    symptoms_notes: initialRecord?.symptoms || '',
    
    // Treatment & Adherence
    treatment: initialRecord?.treatment || (trialDay === 1 ? 'Pre-Drug Baseline Assessment' : 'DENV-01 Antiviral 600mg BID'),
    dose: initialRecord?.dose || (trialDay === 1 ? 'Pre-Dose Evaluation' : '600mg Twice Daily (Oral)'),
    adherence: initialRecord?.adherence || 'Adherent (>=80%)',
    treatment_status: initialRecord?.treatment_status || 'ACTIVE',
    
    // Safety
    adverse_event: initialRecord?.adverse_event || '',
    adverse_event_severity: initialRecord?.adverse_event_severity || 'Mild',
    adverse_event_description: initialRecord?.adverse_event_description || '',
    action_taken: initialRecord?.action_taken || 'Treatment continued without dose adjustment',
    
    // Clinical Notes
    clinical_notes: initialRecord?.clinical_notes || ''
  })

  // Auto-fetch recommended defaults if form is empty
  useEffect(() => {
    if (!initialRecord || !initialRecord.temperature) {
      fetch(`/api/followup/trial/${trialId}/patient-defaults?patient_id=${patientId}&day_number=${trialDay}`)
        .then(res => res.json())
        .then(data => {
          if (data) {
            setFormData(prev => ({
              ...prev,
              patient_name: data.patient_name || prev.patient_name,
              temperature: data.temperature != null ? String(data.temperature) : prev.temperature,
              platelets: data.platelets != null ? String(data.platelets) : prev.platelets,
              wbc: data.wbc != null ? String(data.wbc) : prev.wbc,
              hematocrit: data.hematocrit != null ? String(data.hematocrit) : prev.hematocrit,
              blood_pressure: data.blood_pressure || prev.blood_pressure,
              heart_rate: data.heart_rate != null ? String(data.heart_rate) : prev.heart_rate,
              oxygen_saturation: data.oxygen_saturation != null ? String(data.oxygen_saturation) : prev.oxygen_saturation,
              has_fever: data.has_fever ?? prev.has_fever,
              has_headache: data.has_headache ?? prev.has_headache,
              has_body_pain: data.has_body_pain ?? prev.has_body_pain,
              has_nausea: data.has_nausea ?? prev.has_nausea,
              symptoms_notes: data.symptoms || prev.symptoms_notes,
              treatment: data.treatment || prev.treatment,
              dose: data.dose || prev.dose,
              clinical_notes: data.clinical_notes || prev.clinical_notes
            }))
          }
        })
        .catch(err => console.error('Error fetching patient defaults:', err))
    }
  }, [patientId, trialDay, trialId])

  const handleValidateAndPromptConfirm = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.temperature || !formData.platelets || !formData.wbc || !formData.hematocrit) {
      setError('Please fill in all core clinical parameters (Temperature, Platelets, WBC, Hematocrit).')
      return
    }
    setError(null)
    setConfirmStep(true)
  }

  const handleFinalSubmit = async () => {
    setSubmitting(true)
    setError(null)

    try {
      const activeSymptoms = []
      if (formData.has_fever) activeSymptoms.push('Fever')
      if (formData.has_headache) activeSymptoms.push('Headache')
      if (formData.has_body_pain) activeSymptoms.push('Body Pain')
      if (formData.has_nausea) activeSymptoms.push('Nausea/Vomiting')
      if (formData.has_bleeding_signs) activeSymptoms.push('Bleeding Signs')
      if (formData.symptoms_notes && activeSymptoms.length === 0) activeSymptoms.push(formData.symptoms_notes)

      const payload = {
        patient_id: patientId,
        trial_id: trialId,
        trial_day: trialDay,
        visit_name: trialDay === 1 ? 'Day 1 (Baseline)' : (trialDay === 7 ? 'Day 7 (Final Assessment)' : `Day ${trialDay} Follow-Up`),
        visit_date: formData.visit_date,
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
        platelets: formData.platelets ? parseInt(formData.platelets) : null,
        wbc: formData.wbc ? parseFloat(formData.wbc) : null,
        hematocrit: formData.hematocrit ? parseFloat(formData.hematocrit) : null,
        blood_pressure: formData.blood_pressure || null,
        heart_rate: formData.heart_rate ? parseInt(formData.heart_rate) : null,
        oxygen_saturation: formData.oxygen_saturation ? parseInt(formData.oxygen_saturation) : null,
        symptoms: activeSymptoms.join(', ') || 'None',
        has_fever: formData.has_fever,
        has_headache: formData.has_headache,
        has_body_pain: formData.has_body_pain,
        has_nausea: formData.has_nausea,
        has_bleeding_signs: formData.has_bleeding_signs,
        treatment: formData.treatment,
        dose: formData.dose,
        adherence: formData.adherence,
        treatment_status: formData.treatment_status,
        adverse_event: formData.adverse_event || null,
        adverse_event_severity: formData.adverse_event ? formData.adverse_event_severity : null,
        adverse_event_description: formData.adverse_event_description || null,
        action_taken: formData.action_taken || null,
        clinical_notes: formData.clinical_notes || null
      }

      const res = await fetch('/api/followup/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!res.ok) {
        throw new Error(`Failed to save daily data: ${res.status}`)
      }

      const json = await res.json()
      onSuccess(json.day_completed)
      onClose()
    } catch (err: any) {
      setError(err.message || 'Error recording daily data')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '780px' }}>
        <div className="modal-header">
          <div>
            <span className="badge badge-purple" style={{ marginBottom: '0.25rem' }}>
              DAILY CLINICAL ASSESSMENT FORM
            </span>
            <h2 className="modal-title">Patient {patientId} — Day {trialDay} Assessment</h2>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Subject: <strong>{formData.patient_name}</strong> | Protocol: <strong>{trialId}</strong> | Day: <strong style={{ color: 'var(--accent-blue)' }}>Day {trialDay} of 7</strong>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {error && (
          <div className="card" style={{ background: 'var(--red-bg)', borderColor: 'var(--red-border)', color: 'var(--red-text)', padding: '0.75rem', marginBottom: '1rem' }}>
            ⚠ {error}
          </div>
        )}

        {/* Confirmation Screen */}
        {confirmStep ? (
          <div style={{ padding: '1rem 0' }}>
            <div className="card" style={{ background: '#F0FDF4', borderColor: '#BBF7D0', padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h4 style={{ color: '#166534', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>✓ Confirm Day {trialDay} Clinical Submission</span>
              </h4>
              <p style={{ fontSize: '0.85rem', color: '#15803D', margin: 0 }}>
                Please confirm saving Day {trialDay} observations for <strong>{patientId} ({formData.patient_name})</strong>.
                Upon saving, this patient will be marked as completed for Day {trialDay} and removed from the pending queue.
              </p>
            </div>

            <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', fontSize: '0.85rem' }}>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Body Temperature</div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: parseFloat(formData.temperature) >= 38.0 ? 'var(--red)' : 'var(--green)' }}>
                    {formData.temperature}°C
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Platelet Count</div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--accent-blue)' }}>
                    {parseInt(formData.platelets || '0').toLocaleString()} /uL
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>WBC Count</div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                    {formData.wbc} k/uL
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Hematocrit</div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                    {formData.hematocrit}%
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmStep(false)} disabled={submitting}>
                ← Back to Edit
              </button>
              <button type="button" className="btn btn-success" onClick={handleFinalSubmit} disabled={submitting}>
                {submitting ? 'Saving Record...' : `✓ Confirm & Save Day ${trialDay}`}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleValidateAndPromptConfirm}>
            {/* Section 1: Administration & Demographics */}
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                1. Assessment Administration & Patient Info
              </h4>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Patient ID & Name</label>
                  <input type="text" className="form-input" value={`${patientId} - ${formData.patient_name}`} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label">Trial Day</label>
                  <input type="text" className="form-input" value={`Day ${trialDay} of 7 (${trialDay === 1 ? 'Pre-Drug Baseline' : (trialDay === 7 ? 'Final Assessment' : 'Active Protocol')})`} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label">Assessment Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.visit_date}
                    onChange={e => setFormData({ ...formData, visit_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Pressure (mmHg)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 118/76"
                    value={formData.blood_pressure}
                    onChange={e => setFormData({ ...formData, blood_pressure: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Laboratory & Vital Signs */}
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                2. Vitals & Laboratory Biomarkers
              </h4>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Body Temperature (°C) *</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 38.6"
                    value={formData.temperature}
                    onChange={e => setFormData({ ...formData, temperature: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Platelet Count (/uL) *</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="e.g. 68000"
                    value={formData.platelets}
                    onChange={e => setFormData({ ...formData, platelets: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">WBC Count (k/uL) *</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 3.4"
                    value={formData.wbc}
                    onChange={e => setFormData({ ...formData, wbc: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hematocrit (%) *</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 44.5"
                    value={formData.hematocrit}
                    onChange={e => setFormData({ ...formData, hematocrit: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Heart Rate (bpm)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.heart_rate}
                    onChange={e => setFormData({ ...formData, heart_rate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Oxygen Saturation SpO2 (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.oxygen_saturation}
                    onChange={e => setFormData({ ...formData, oxygen_saturation: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Symptoms */}
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                3. Clinical Symptoms Present
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.has_fever}
                    onChange={e => setFormData({ ...formData, has_fever: e.target.checked })}
                  />
                  <span>Fever / Chills</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.has_headache}
                    onChange={e => setFormData({ ...formData, has_headache: e.target.checked })}
                  />
                  <span>Headache / Retro-orbital</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.has_body_pain}
                    onChange={e => setFormData({ ...formData, has_body_pain: e.target.checked })}
                  />
                  <span>Myalgia / Arthralgia</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.has_nausea}
                    onChange={e => setFormData({ ...formData, has_nausea: e.target.checked })}
                  />
                  <span>Nausea / Persistent Vomiting</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.has_bleeding_signs}
                    onChange={e => setFormData({ ...formData, has_bleeding_signs: e.target.checked })}
                  />
                  <span style={{ color: formData.has_bleeding_signs ? 'var(--red)' : 'inherit', fontWeight: formData.has_bleeding_signs ? 700 : 400 }}>
                    Mucosal Bleeding / Warning Signs
                  </span>
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Clinical Observations & Symptom Details</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Mild fatigue, appetite improving, no petechiae"
                  value={formData.symptoms_notes}
                  onChange={e => setFormData({ ...formData, symptoms_notes: e.target.value })}
                />
              </div>
            </div>

            {/* Section 4: Treatment & Adherence */}
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
                4. Medication, Dosage & Adherence
              </h4>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Investigational Product</label>
                  <input type="text" className="form-input" value={formData.treatment} onChange={e => setFormData({ ...formData, treatment: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Dosage Administered</label>
                  <input type="text" className="form-input" value={formData.dose} onChange={e => setFormData({ ...formData, dose: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Treatment Adherence</label>
                  <select className="form-select" value={formData.adherence} onChange={e => setFormData({ ...formData, adherence: e.target.value })}>
                    <option value="Adherent (>=80%)">Adherent (&gt;=80%)</option>
                    <option value="Partially Adherent (50-79%)">Partially Adherent (50-79%)</option>
                    <option value="Non-Adherent (<50%)">Non-Adherent (&lt;50%)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Adverse Event (if any)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="None, or specify event..."
                    value={formData.adverse_event}
                    onChange={e => setFormData({ ...formData, adverse_event: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ fontWeight: 700, padding: '0.6rem 1.4rem' }}>
                Save & Complete Day →
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
