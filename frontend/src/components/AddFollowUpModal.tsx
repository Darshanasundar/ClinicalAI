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
  const [quickFillNotice, setQuickFillNotice] = useState<string | null>(null)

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

  // ⚡ Quick Fill Demo Data (Supports both Type 2 Diabetes and Dengue)
  const handleQuickFill = async () => {
    try {
      // 1. Try to fetch realistic patient defaults from backend
      const res = await fetch(`/api/followup/trial/${trialId}/patient-defaults?patient_id=${patientId}&day_number=${visitNumber}`)
      if (res.ok) {
        const defaults = await res.json()
        if (!isDengue) {
          // Type 2 Diabetes clinical trajectory
          let notes = defaults.clinical_notes || `Milestone ${visitName} glycemic monitoring completed.`
          let ae = ''
          let aeSev = 'Mild'
          let aeDesc = ''
          let action = 'Treatment continued without interruption'
          let symptoms = 'No major clinical complaints reported'
          let dose = defaults.dose || (visitNumber === 1 ? 'Oral Semaglutide 14mg Once Daily' : 'Oral Semaglutide 50mg Once Daily')

          const lowerName = visitName.toLowerCase()
          if (visitNumber === 1 || lowerName.includes('baseline')) {
            notes = 'Baseline metabolic evaluation completed. Patient instructed on early morning oral semaglutide administration with water.'
            dose = 'Oral Semaglutide 14mg Once Daily'
          } else if (visitNumber === 2 || lowerName.includes('week 12')) {
            ae = 'Mild transient nausea'
            aeSev = 'Mild'
            aeDesc = 'Transient mild post-dose nausea upon escalation to 50mg; resolved within 10 days.'
            symptoms = 'Occasional early satiety'
            notes = 'Dose escalated to 50mg. Significant early FPG reduction observed. Good adherence and glycemic tolerance.'
          } else if (visitNumber === 3 || lowerName.includes('week 24')) {
            notes = 'Mid-study evaluation. HbA1c demonstrating sustained decrease towards target <7.0%. Normal vitals.'
          } else if (visitNumber >= 4 || lowerName.includes('week 40') || lowerName.includes('final')) {
            notes = 'Primary endpoint audit. Clinically significant HbA1c reduction and weight reduction achieved. Full protocol compliance.'
          }

          setFormData(prev => ({
            ...prev,
            hba1c: defaults.hba1c !== undefined && defaults.hba1c !== null ? String(defaults.hba1c) : '7.2',
            fasting_glucose: defaults.fasting_glucose !== undefined && defaults.fasting_glucose !== null ? String(defaults.fasting_glucose) : '128',
            weight: defaults.weight !== undefined && defaults.weight !== null ? String(defaults.weight) : '82.5',
            blood_pressure: defaults.blood_pressure || '124/78',
            treatment_status: 'ACTIVE',
            adherence: defaults.adherence || 'Adherent (>=80%)',
            dose: dose,
            adverse_event: ae,
            adverse_event_severity: aeSev,
            adverse_event_description: aeDesc,
            action_taken: action,
            symptoms: symptoms,
            clinical_notes: notes
          }))
          setQuickFillNotice(`⚡ Demo clinical data populated for ${visitName}. Review values and submit.`)
          setTimeout(() => setQuickFillNotice(null), 5000)
          return
        } else {
          // Dengue clinical trajectory
          setFormData(prev => ({
            ...prev,
            platelets: defaults.platelets ? String(defaults.platelets) : '120000',
            temperature: defaults.temperature ? String(defaults.temperature) : '37.0',
            hematocrit: defaults.hematocrit ? String(defaults.hematocrit) : '40.5',
            blood_pressure: defaults.blood_pressure || '118/76',
            treatment_status: 'ACTIVE',
            adherence: defaults.adherence || 'Adherent (>=80%)',
            dose: defaults.dose || '600mg Twice Daily (Oral)',
            symptoms: defaults.symptoms || 'None — stable',
            clinical_notes: defaults.clinical_notes || `Day ${visitNumber} clinical observations recorded.`
          }))
          setQuickFillNotice(`⚡ Demo clinical data populated for ${visitName}. Review values and submit.`)
          setTimeout(() => setQuickFillNotice(null), 5000)
          return
        }
      }
    } catch {
      // Fall through to offline presets below
    }

    // Curated offline presets
    const fallbackHbA1c = visitNumber === 1 ? '8.8' : visitNumber === 2 ? '8.0' : visitNumber === 3 ? '7.3' : '6.8'
    const fallbackFPG = visitNumber === 1 ? '170' : visitNumber === 2 ? '146' : visitNumber === 3 ? '128' : '114'
    const fallbackWeight = visitNumber === 1 ? '86.5' : visitNumber === 2 ? '84.6' : visitNumber === 3 ? '83.0' : '81.2'

    setFormData(prev => ({
      ...prev,
      hba1c: fallbackHbA1c,
      fasting_glucose: fallbackFPG,
      weight: fallbackWeight,
      blood_pressure: '124/78',
      treatment_status: 'ACTIVE',
      adherence: 'Adherent (>=80%)',
      dose: visitNumber === 1 ? 'Oral Semaglutide 14mg Once Daily' : 'Oral Semaglutide 50mg Once Daily',
      adverse_event: visitNumber === 2 ? 'Mild transient nausea' : '',
      adverse_event_severity: 'Mild',
      adverse_event_description: visitNumber === 2 ? 'Transient post-dose nausea upon escalation; resolved spontaneously.' : '',
      action_taken: 'Treatment continued without interruption',
      symptoms: visitNumber === 2 ? 'Occasional nausea' : 'No major clinical complaints reported',
      clinical_notes: `Clinical observation recorded for ${visitName}. Steady glycemic improvement noted.`
    }))
    setQuickFillNotice(`⚡ Demo clinical data populated for ${visitName}. Review values and submit.`)
    setTimeout(() => setQuickFillNotice(null), 5000)
  }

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{
                background: '#EEF2FF',
                color: '#4F46E5',
                borderColor: '#C7D2FE',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
              onClick={handleQuickFill}
            >
              ⚡ Quick Fill Demo Data
            </button>
            <button className="modal-close" onClick={onClose}>×</button>
          </div>
        </div>

        {quickFillNotice && (
          <div className="card" style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#065F46', padding: '0.75rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>✓</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{quickFillNotice}</span>
          </div>
        )}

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
