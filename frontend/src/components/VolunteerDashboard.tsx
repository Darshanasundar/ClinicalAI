import React, { useState, useEffect } from 'react'
import PatientCommunicationLog from './PatientCommunicationLog'

interface Volunteer {
  Patient_ID: string
  Full_Name?: string
  Phone_Number?: string
  Email?: string
  Emergency_Contact_Name?: string
  Emergency_Contact_Phone?: string
  Blood_Group?: string
  Age: number
  Gender: string
  Location: string
  Height_cm?: number
  Weight_kg?: number
  BMI?: number
  Blood_Pressure_mmHg?: string
  Current_Medication?: string
  _disease?: string
  Condition?: string
  Diabetes_Type?: string
  HbA1c_percent?: number
  Fasting_Glucose_mg_dL?: number
  Platelets_per_uL?: number
  Temperature_C?: number
  NS1_Antigen?: string
  Days_Since_Fever_Onset?: number
  Warning_Signs?: string
  eGFR_mL_min_1_73m2?: number
  Consent_for_Trial: string
  Potential_Eligibility?: string
  Overall_Match_Score_percent?: number
  Trial_ID?: string
}

interface Stats {
  total_volunteers: number
  eligible: number
  needs_review: number
  ineligible: number
  enrolled: number
  completed_trials: number
}

interface Props {
  disease: string
  onSelectPatient: (patientId: string) => void
  onNavigateToMatching: () => void
}

export default function VolunteerDashboard({ disease, onSelectPatient, onNavigateToMatching }: Props) {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [eligibilityFilter, setEligibilityFilter] = useState('ALL')
  const [showAddModal, setShowAddModal] = useState(false)
  const [commPatientId, setCommPatientId] = useState<string | null>(null)

  // New Volunteer Form State with Contact Information
  const [formData, setFormData] = useState({
    full_name: 'Priya Sharma',
    phone_number: '+91 98201 54321',
    email: 'priya.sharma@healthmail.com',
    emergency_contact_name: 'Amit Sharma (Spouse)',
    emergency_contact_phone: '+91 98201 98765',
    blood_group: 'O+',
    age: 45,
    gender: 'Female',
    location: 'Mumbai',
    height_cm: 165,
    weight_kg: 70,
    blood_pressure: '120/80',
    consent_for_trial: 'Yes',
    hba1c_percent: 8.4,
    fasting_glucose_mg_dL: 155,
    egfr_mL_min: 88,
    current_medication: 'Metformin 500mg BID',
    other_conditions: 'None reported',
    days_since_fever: 2,
    temperature_c: 38.6,
    platelets_per_uL: 65000,
    ns1_antigen: 'Positive',
    warning_signs: 'None'
  })

  const isDengue = disease.toLowerCase().includes('dengue')

  const fetchData = async () => {
    setLoading(true)
    try {
      const [vRes, sRes] = await Promise.all([
        fetch(`/api/patients/?disease=${disease}&limit=500`),
        fetch(`/api/patients/summary/stats?disease=${disease}`)
      ])
      const vData = await vRes.json()
      const sData = await sRes.json()
      setVolunteers(Array.isArray(vData) ? vData : (vData?.items || []))
      setStats(sData)
    } catch (err) {
      console.error('Failed to load volunteers:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [disease])

  const handleAddVolunteer = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        disease: isDengue ? 'Dengue' : 'Type 2 Diabetes',
        ...formData
      }
      const res = await fetch('/api/patients/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        setShowAddModal(false)
        fetchData()
      }
    } catch (err) {
      console.error('Failed to add volunteer:', err)
    }
  }

  const filteredVolunteers = volunteers.filter(v => {
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      v.Patient_ID.toLowerCase().includes(term) ||
      (v.Location && v.Location.toLowerCase().includes(term)) ||
      (v.Gender && v.Gender.toLowerCase().includes(term))

    const elig = (v.Potential_Eligibility || '').toUpperCase()
    let matchesElig = true
    if (eligibilityFilter === 'ELIGIBLE') {
      matchesElig = elig.includes('ELIGIBLE') && !elig.includes('NOT') && !elig.includes('NEEDS')
    } else if (eligibilityFilter === 'REVIEW') {
      matchesElig = elig.includes('REVIEW') || elig.includes('NEEDS')
    } else if (eligibilityFilter === 'INELIGIBLE') {
      matchesElig = elig.includes('NOT') || elig.includes('INELIGIBLE')
    }

    return matchesSearch && matchesElig
  })

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Volunteer Registry & Cohort Directory</h1>
          <p className="view-subtitle">
            Manage clinical study volunteers, evaluate pre-trial eligibility, and register candidate profiles ({isDengue ? 'Dengue Protocol' : 'Type 2 Diabetes Protocol'})
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={onNavigateToMatching}>
            🎯 Go to Patient Matching
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            + Add Volunteer
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card-title">Total Volunteers</span>
          <span className="stat-card-value">{stats?.total_volunteers || volunteers.length}</span>
          <span className="stat-card-sub">Active registry cohort</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Potentially Eligible</span>
          <span className="stat-card-value" style={{ color: 'var(--green)' }}>{stats?.eligible || 0}</span>
          <span className="stat-card-sub">Passed preliminary criteria</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Needs Review</span>
          <span className="stat-card-value" style={{ color: 'var(--amber)' }}>{stats?.needs_review || 0}</span>
          <span className="stat-card-sub">Requires investigator review</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Ineligible</span>
          <span className="stat-card-value" style={{ color: 'var(--red)' }}>{stats?.ineligible || 0}</span>
          <span className="stat-card-sub">Hard exclusion criteria</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Enrolled</span>
          <span className="stat-card-value" style={{ color: 'var(--accent-blue)' }}>{stats?.enrolled || 0}</span>
          <span className="stat-card-sub">In active trial study</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-title">Completed Trials</span>
          <span className="stat-card-value" style={{ color: 'var(--purple)' }}>{stats?.completed_trials || 0}</span>
          <span className="stat-card-sub">Completed protocol follow-up</span>
        </div>
      </div>

      {/* Volunteer Directory Table Card */}
      <div className="card">
        <div className="card-title">
          <span>Registered Volunteers ({filteredVolunteers.length})</span>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search by ID, location..."
              className="form-input"
              style={{ width: '220px', fontSize: '0.8rem', padding: '0.4rem 0.7rem' }}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            <select
              className="form-select"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.7rem' }}
              value={eligibilityFilter}
              onChange={e => setEligibilityFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ELIGIBLE">Eligible Only</option>
              <option value="REVIEW">Needs Review</option>
              <option value="INELIGIBLE">Ineligible</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <div className="spinner" />
            <div style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>Loading volunteer records...</div>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Patient ID & Contact</th>
                  <th>Disease</th>
                  <th>Age / Sex</th>
                  <th>Location</th>
                  <th>Key Clinical Markers</th>
                  <th>Eligibility Status</th>
                  <th>Match Score</th>
                  <th>Consent</th>
                  <th>Associated Trial</th>
                  <th>Communication</th>
                </tr>
              </thead>
              <tbody>
                {filteredVolunteers.map(v => {
                  const elig = v.Potential_Eligibility || 'Needs Review'
                  const isElig = elig.toLowerCase().includes('eligible') && !elig.toLowerCase().includes('not') && !elig.toLowerCase().includes('needs')
                  const isReview = elig.toLowerCase().includes('review') || elig.toLowerCase().includes('needs')
                  const badgeClass = isElig ? 'badge-green' : isReview ? 'badge-amber' : 'badge-red'

                  return (
                    <tr key={v.Patient_ID}>
                      <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                        <a
                          href="#"
                          onClick={e => {
                            e.preventDefault()
                            e.stopPropagation()
                            onSelectPatient?.(v.Patient_ID)
                            setCommPatientId(v.Patient_ID)
                          }}
                          style={{ color: 'var(--accent-blue)', textDecoration: 'none', cursor: 'pointer' }}
                          title="Open Communication & Consent Log"
                        >
                          {v.Patient_ID}
                        </a>
                        {v.Full_Name && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                            {v.Full_Name}
                          </div>
                        )}
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem', lineHeight: 1.35 }}>
                          {v.Phone_Number && <div>📞 {v.Phone_Number}</div>}
                          {v.Email && <div>✉️ {v.Email}</div>}
                        </div>
                      </td>
                      <td>{isDengue ? 'Dengue Fever' : 'Type 2 Diabetes'}</td>
                      <td>{v.Age} yrs / {v.Gender}</td>
                      <td>{v.Location}</td>
                      <td>
                        {isDengue ? (
                          <div style={{ fontSize: '0.78rem' }}>
                            <div>Plt: <strong>{(v.Platelets_per_uL || 0).toLocaleString()}</strong> /uL</div>
                            <div>Temp: {v.Temperature_C || 38.5}°C | NS1: {v.NS1_Antigen || 'Pos'}</div>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.78rem' }}>
                            <div>HbA1c: <strong>{v.HbA1c_percent}%</strong> | FPG: {v.Fasting_Glucose_mg_dL} mg/dL</div>
                            <div>eGFR: {v.eGFR_mL_min_1_73m2} mL/min</div>
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{elig}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>
                        {v.Overall_Match_Score_percent ? `${v.Overall_Match_Score_percent.toFixed(1)}%` : '—'}
                      </td>
                      <td>
                        <span className={`badge ${v.Consent_for_Trial === 'Yes' ? 'badge-green' : 'badge-red'}`}>
                          {v.Consent_for_Trial === 'Yes' ? 'Signed' : 'Missing'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                        {v.Trial_ID || (isDengue ? 'NCT04935801' : 'NCT05502562')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{
                            background: '#EEF2FF',
                            color: '#4F46E5',
                            borderColor: '#C7D2FE',
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            whiteSpace: 'nowrap',
                            cursor: 'pointer'
                          }}
                          onClick={e => {
                            e.preventDefault()
                            e.stopPropagation()
                            onSelectPatient?.(v.Patient_ID)
                            setCommPatientId(v.Patient_ID)
                          }}
                          title={`Log communication or consent for ${v.Patient_ID}`}
                        >
                          💬 Contact
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Volunteer Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '780px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">+ Add New Clinical Volunteer</h2>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Register volunteer contact information, demographics, and baseline clinical trial parameters.
                </p>
              </div>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>

            <form onSubmit={handleAddVolunteer}>
              {/* Section 1: Contact Information */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--accent-blue)',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  borderBottom: '1px solid var(--border-light)',
                  paddingBottom: '0.35rem'
                }}>
                  <span>📞</span> Contact Information & Identification
                </div>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Priya Sharma"
                      value={formData.full_name}
                      onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number *</label>
                    <input
                      type="tel"
                      className="form-input"
                      placeholder="e.g. +91 98201 54321"
                      value={formData.phone_number}
                      onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email ID *</label>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="e.g. priya.sharma@healthmail.com"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Amit Sharma (Spouse)"
                      value={formData.emergency_contact_name}
                      onChange={e => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      placeholder="e.g. +91 98201 98765"
                      value={formData.emergency_contact_phone}
                      onChange={e => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Demographics & Anthropometrics */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--accent-blue)',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  borderBottom: '1px solid var(--border-light)',
                  paddingBottom: '0.35rem'
                }}>
                  <span>👤</span> Demographics & Vitals
                </div>
                <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                  <div className="form-group">
                    <label className="form-label">Disease Protocol</label>
                    <select
                      className="form-select"
                      value={isDengue ? 'Dengue' : 'Type 2 Diabetes'}
                      disabled
                    >
                      <option value="Type 2 Diabetes">Type 2 Diabetes Mellitus</option>
                      <option value="Dengue">Dengue Fever</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Age (years) *</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.age}
                      onChange={e => setFormData({ ...formData, age: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select
                      className="form-select"
                      value={formData.gender}
                      onChange={e => setFormData({ ...formData, gender: e.target.value })}
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other / Prefer not to say</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location / Site *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.location}
                      onChange={e => setFormData({ ...formData, location: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Group</label>
                    <select
                      className="form-select"
                      value={formData.blood_group}
                      onChange={e => setFormData({ ...formData, blood_group: e.target.value })}
                    >
                      <option value="O+">O Positive (O+)</option>
                      <option value="O-">O Negative (O-)</option>
                      <option value="A+">A Positive (A+)</option>
                      <option value="A-">A Negative (A-)</option>
                      <option value="B+">B Positive (B+)</option>
                      <option value="B-">B Negative (B-)</option>
                      <option value="AB+">AB Positive (AB+)</option>
                      <option value="AB-">AB Negative (AB-)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Height (cm) & Weight (kg)
                      {formData.height_cm > 0 && formData.weight_kg > 0 && (
                        <span className="badge badge-blue" style={{ marginLeft: '0.5rem', fontSize: '0.7rem' }}>
                          BMI: {(formData.weight_kg / Math.pow(formData.height_cm / 100, 2)).toFixed(1)}
                        </span>
                      )}
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="number"
                        className="form-input"
                        placeholder="Height cm"
                        value={formData.height_cm}
                        onChange={e => setFormData({ ...formData, height_cm: Number(e.target.value) })}
                      />
                      <input
                        type="number"
                        className="form-input"
                        placeholder="Weight kg"
                        value={formData.weight_kg}
                        onChange={e => setFormData({ ...formData, weight_kg: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Pressure (mmHg)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="120/80"
                      value={formData.blood_pressure}
                      onChange={e => setFormData({ ...formData, blood_pressure: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Written Informed Consent *</label>
                    <select
                      className="form-select"
                      value={formData.consent_for_trial}
                      onChange={e => setFormData({ ...formData, consent_for_trial: e.target.value })}
                    >
                      <option value="Yes">Yes (Consent Signed)</option>
                      <option value="No">No (Pending / Refused)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: Protocol Clinical Biomarkers */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--accent-blue)',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  borderBottom: '1px solid var(--border-light)',
                  paddingBottom: '0.35rem'
                }}>
                  <span>🩺</span> Baseline Clinical Biomarkers ({isDengue ? 'Dengue Protocol' : 'T2D Protocol'})
                </div>

                {!isDengue ? (
                  <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                    <div className="form-group">
                      <label className="form-label">HbA1c (%) *</label>
                      <input
                        type="number"
                        step="0.1"
                        className="form-input"
                        value={formData.hba1c_percent}
                        onChange={e => setFormData({ ...formData, hba1c_percent: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Fasting Glucose (mg/dL) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.fasting_glucose_mg_dL}
                        onChange={e => setFormData({ ...formData, fasting_glucose_mg_dL: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">eGFR (mL/min/1.73m²) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.egfr_mL_min}
                        onChange={e => setFormData({ ...formData, egfr_mL_min: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Current Medication</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Metformin 500mg BID"
                        value={formData.current_medication}
                        onChange={e => setFormData({ ...formData, current_medication: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Other Medical Conditions</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Mild Hypertension"
                        value={formData.other_conditions}
                        onChange={e => setFormData({ ...formData, other_conditions: e.target.value })}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                    <div className="form-group">
                      <label className="form-label">Platelet Count (/uL) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.platelets_per_uL}
                        onChange={e => setFormData({ ...formData, platelets_per_uL: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Body Temperature (°C) *</label>
                      <input
                        type="number"
                        step="0.1"
                        className="form-input"
                        value={formData.temperature_c}
                        onChange={e => setFormData({ ...formData, temperature_c: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">NS1 Antigen Status</label>
                      <select
                        className="form-select"
                        value={formData.ns1_antigen}
                        onChange={e => setFormData({ ...formData, ns1_antigen: e.target.value })}
                      >
                        <option value="Positive">Positive</option>
                        <option value="Negative">Negative</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Days Since Fever Onset</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.days_since_fever}
                        onChange={e => setFormData({ ...formData, days_since_fever: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Clinical Warning Signs</label>
                      <select
                        className="form-select"
                        value={formData.warning_signs}
                        onChange={e => setFormData({ ...formData, warning_signs: e.target.value })}
                      >
                        <option value="None">None</option>
                        <option value="Abdominal Pain">Abdominal Pain</option>
                        <option value="Persistent Vomiting">Persistent Vomiting</option>
                        <option value="Mucosal Bleeding">Mucosal Bleeding</option>
                        <option value="Lethargy / Restlessness">Lethargy / Restlessness</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 700, padding: '0.65rem 1.4rem' }}>
                  ✓ Save Volunteer Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Volunteer Communication Log Modal */}
      {commPatientId && (
        <PatientCommunicationLog
          patientId={commPatientId}
          trialId={isDengue ? 'NCT04935801' : 'NCT05502562'}
          onClose={() => setCommPatientId(null)}
        />
      )}
    </div>
  )
}
