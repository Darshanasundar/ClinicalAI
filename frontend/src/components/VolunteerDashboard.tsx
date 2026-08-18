import React, { useState, useEffect } from 'react'

interface Volunteer {
  Patient_ID: string
  Age: number
  Gender: string
  Location: string
  _disease?: string
  Condition?: string
  Diabetes_Type?: string
  HbA1c_percent?: number
  Fasting_Glucose_mg_dL?: number
  Platelets_per_uL?: number
  Temperature_C?: number
  NS1_Antigen?: string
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

  // New Volunteer Form State
  const [formData, setFormData] = useState({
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
    current_medication: 'Metformin',
    days_since_fever: 2,
    temperature_c: 38.6,
    platelets_per_uL: 65000,
    ns1_antigen: 'Positive'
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
      setVolunteers(vData)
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
                  <th>Patient ID</th>
                  <th>Disease</th>
                  <th>Age / Sex</th>
                  <th>Location</th>
                  <th>Key Clinical Markers</th>
                  <th>Eligibility Status</th>
                  <th>Match Score</th>
                  <th>Consent</th>
                  <th>Associated Trial</th>
                  <th>Actions</th>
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
                      <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{v.Patient_ID}</td>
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
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectPatient(v.Patient_ID)}
                        >
                          Inspect Report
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
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">+ Add New Clinical Volunteer</h2>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <form onSubmit={handleAddVolunteer}>
              <div className="form-grid">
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
                  <label className="form-label">Age (years)</label>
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
                  <label className="form-label">Location / Site</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.location}
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Written Informed Consent</label>
                  <select
                    className="form-select"
                    value={formData.consent_for_trial}
                    onChange={e => setFormData({ ...formData, consent_for_trial: e.target.value })}
                  >
                    <option value="Yes">Yes (Consent Signed)</option>
                    <option value="No">No (Pending / Refused)</option>
                  </select>
                </div>

                {!isDengue ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">HbA1c (%)</label>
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
                      <label className="form-label">Fasting Glucose (mg/dL)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.fasting_glucose_mg_dL}
                        onChange={e => setFormData({ ...formData, fasting_glucose_mg_dL: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">eGFR (mL/min/1.73m²)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.egfr_mL_min}
                        onChange={e => setFormData({ ...formData, egfr_mL_min: Number(e.target.value) })}
                        required
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Platelet Count (/uL)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.platelets_per_uL}
                        onChange={e => setFormData({ ...formData, platelets_per_uL: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Body Temperature (°C)</label>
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
                  </>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Volunteer Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
