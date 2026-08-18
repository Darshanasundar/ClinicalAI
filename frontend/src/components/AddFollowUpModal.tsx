import { useState } from 'react'

interface Props {
  patientId: string
  trialId: string
  visitName: string
  visitNumber?: number
  isDengue?: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function AddFollowUpModal({
  patientId,
  trialId,
  visitName,
  visitNumber = 1,
  isDengue = false,
  onClose,
  onSuccess
}: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    visit_date: new Date().toISOString().split('T')[0],
    hba1c: '',
    fasting_glucose: '',
    weight: '',
    blood_pressure: '120/80',
    platelets: '',
    temperature: '',
    hematocrit: '',
    treatment_status: 'ACTIVE',
    adherence: 'Adherent (>=80%)',
    dose: isDengue ? 'DENV-01 600mg BID' : 'Oral Semaglutide 50mg Once Daily',
    adverse_event: '',
    adverse_event_severity: 'Mild',
    adverse_event_description: '',
    action_taken: 'Treatment continued without interruption',
    symptoms: 'No major clinical complaints reported',
    clinical_notes: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const payload = {
        patient_id: patientId,
        trial_id: trialId,
        visit_name: visitName,
        visit_number: visitNumber,
        visit_date: formData.visit_date,
        hba1c: formData.hba1c ? parseFloat(formData.hba1c) : null,
        fasting_glucose: formData.fasting_glucose ? parseFloat(formData.fasting_glucose) : null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        blood_pressure: formData.blood_pressure || null,
        platelets: formData.platelets ? parseInt(formData.platelets) : null,
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
        hematocrit: formData.hematocrit ? parseFloat(formData.hematocrit) : null,
        treatment_status: formData.treatment_status,
        adherence: formData.adherence,
        dose: formData.dose,
        adverse_event: formData.adverse_event || null,
        adverse_event_severity: formData.adverse_event ? formData.adverse_event_severity : null,
        adverse_event_description: formData.adverse_event_description || null,
        action_taken: formData.action_taken || null,
        symptoms: formData.symptoms || null,
        clinical_notes: formData.clinical_notes || null
      }

      const res = await fetch('/api/followup/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!res.ok) {
        throw new Error(`Failed to submit follow-up data: ${res.status}`)
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Error saving follow-up data')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '720px' }}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Record Clinical Follow-Up Data</h2>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Subject: <strong>{patientId}</strong> | Trial: <strong>{trialId}</strong> | Scheduled Milestone: <strong>{visitName}</strong>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {error && (
          <div className="card" style={{ background: 'var(--red-bg)', borderColor: 'var(--red-border)', color: 'var(--red-text)', padding: '0.75rem', marginBottom: '1rem' }}>
            ⚠ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Visit & Date Section */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
              1. Visit Administration
            </h4>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Visit / Week Milestone</label>
                <input type="text" className="form-input" value={visitName} disabled />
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
            </div>
          </div>

          {/* Clinical Measurements Section */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
              2. Clinical Measurements (Leave blank if not recorded/unavailable)
            </h4>
            {!isDengue ? (
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">HbA1c (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 7.4"
                    value={formData.hba1c}
                    onChange={e => setFormData({ ...formData, hba1c: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fasting Plasma Glucose (mg/dL)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="e.g. 140"
                    value={formData.fasting_glucose}
                    onChange={e => setFormData({ ...formData, fasting_glucose: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Body Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 76.5"
                    value={formData.weight}
                    onChange={e => setFormData({ ...formData, weight: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Pressure (mmHg)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 125/80"
                    value={formData.blood_pressure}
                    onChange={e => setFormData({ ...formData, blood_pressure: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Platelet Count (/uL)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="e.g. 95000"
                    value={formData.platelets}
                    onChange={e => setFormData({ ...formData, platelets: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Body Temperature (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 37.2"
                    value={formData.temperature}
                    onChange={e => setFormData({ ...formData, temperature: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hematocrit (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 41.5"
                    value={formData.hematocrit}
                    onChange={e => setFormData({ ...formData, hematocrit: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Pressure (mmHg)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 118/75"
                    value={formData.blood_pressure}
                    onChange={e => setFormData({ ...formData, blood_pressure: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Treatment & Adherence */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
              3. Treatment Information & Medication Adherence
            </h4>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Study Treatment Status</label>
                <select
                  className="form-select"
                  value={formData.treatment_status}
                  onChange={e => setFormData({ ...formData, treatment_status: e.target.value })}
                >
                  <option value="ACTIVE">Active on Treatment</option>
                  <option value="DOSE_MODIFIED">Dose Adjusted / Modified</option>
                  <option value="TEMPORARILY_HELD">Temporarily Held</option>
                  <option value="DISCONTINUED">Treatment Discontinued</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Medication Adherence</label>
                <select
                  className="form-select"
                  value={formData.adherence}
                  onChange={e => setFormData({ ...formData, adherence: e.target.value })}
                >
                  <option value="Adherent (>=80%)">High Adherence (&gt;= 80%)</option>
                  <option value="Moderate (50-79%)">Moderate Adherence (50-79%)</option>
                  <option value="Poor (<50%)">Poor Adherence (&lt; 50%)</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label className="form-label">Administered Dose Information</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.dose}
                  onChange={e => setFormData({ ...formData, dose: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Safety & Adverse Events */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
              4. Safety Evaluation & Adverse Events
            </h4>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Reported Adverse Event (Leave empty if none)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Mild transient nausea, Headache"
                  value={formData.adverse_event}
                  onChange={e => setFormData({ ...formData, adverse_event: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Severity Grading</label>
                <select
                  className="form-select"
                  value={formData.adverse_event_severity}
                  onChange={e => setFormData({ ...formData, adverse_event_severity: e.target.value })}
                  disabled={!formData.adverse_event}
                >
                  <option value="Mild">Mild (Tolerable, no intervention)</option>
                  <option value="Moderate">Moderate (Interferes with activity)</option>
                  <option value="Severe">Severe (Incapacitating / SAE flag)</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label className="form-label">Description & Action Taken</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Patient experienced mild nausea following morning dosing; resolved spontaneously"
                  value={formData.adverse_event_description}
                  onChange={e => setFormData({ ...formData, adverse_event_description: e.target.value })}
                  disabled={!formData.adverse_event}
                />
              </div>
            </div>
          </div>

          {/* Clinical Notes */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-navy)', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.35rem', marginBottom: '0.75rem' }}>
              5. Investigator Clinical Notes
            </h4>
            <textarea
              className="form-input"
              rows={2}
              placeholder="Enter investigator observations, concomitant treatments, or study notes..."
              value={formData.clinical_notes}
              onChange={e => setFormData({ ...formData, clinical_notes: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting Follow-up...' : '✓ Submit Follow-up Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
