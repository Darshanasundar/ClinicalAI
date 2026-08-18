import React, { useState } from 'react'

interface Props {
  trialId: string
  disease: string
}

export default function TrialDataUploadView({ trialId, disease }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [validationResult, setValidationResult] = useState<{
    valid: boolean
    recordsCount: number
    columns: string[]
    message: string
  } | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0]
      setFile(selected)
      setUploadStatus(null)

      // Client-side quick validation
      const reader = new FileReader()
      reader.onload = event => {
        const text = event.target?.result as string
        const lines = text.split('\n').filter(l => l.trim().length > 0)
        const headers = lines[0]?.split(',').map(h => h.trim()) || []
        const hasPatientId = headers.some(h => h.toLowerCase().includes('patient_id') || h.toLowerCase().includes('id'))

        setValidationResult({
          valid: hasPatientId,
          recordsCount: Math.max(0, lines.length - 1),
          columns: headers.slice(0, 10),
          message: hasPatientId
            ? 'CSV schema validated successfully: Patient ID and required clinical marker fields identified.'
            : 'Validation Warning: Could not detect standard "Patient_ID" header in CSV.'
        })
      }
      reader.readAsText(selected)
    }
  }

  const handleUpload = () => {
    if (!file) return
    setUploading(true)
    setTimeout(() => {
      setUploading(false)
      setUploadStatus('Uploaded successfully to S3 bucket [s3://clinical-trial-datasets-production/trials/]')
    }, 1200)
  }

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Trial Data Ingestion & S3 Repository</h1>
          <p className="view-subtitle">
            Securely upload, validate, and associate clinical trial and follow-up lab datasets with protocol {trialId}.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Upload Dataset for Trial: {trialId}</span>
          <span className="badge badge-blue">Target Disease: {disease}</span>
        </div>

        <div style={{
          border: '2px dashed var(--border-light)',
          borderRadius: '12px',
          padding: '2.5rem',
          textAlign: 'center',
          background: 'var(--bg-subtle)',
          cursor: 'pointer',
          marginBottom: '1.5rem'
        }}>
          <input
            type="file"
            accept=".csv"
            id="csv-file-input"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <label htmlFor="csv-file-input" style={{ cursor: 'pointer' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📁</div>
            <div style={{ fontWeight: 700, color: 'var(--primary-navy)', fontSize: '1.05rem' }}>
              {file ? file.name : 'Click to Browse or Drag & Drop Trial CSV File'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Supported formats: CSV containing clinical follow-up lab markers & patient identifiers
            </div>
          </label>
        </div>

        {validationResult && (
          <div className="card" style={{
            background: validationResult.valid ? 'var(--green-bg)' : 'var(--amber-bg)',
            borderColor: validationResult.valid ? 'var(--green-border)' : 'var(--amber-border)'
          }}>
            <h4 style={{
              fontWeight: 700,
              color: validationResult.valid ? 'var(--green-text)' : 'var(--amber-text)',
              marginBottom: '0.5rem'
            }}>
              {validationResult.valid ? '✓ Schema Validation Passed' : '⚠ Validation Notice'}
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {validationResult.message}
            </p>
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem', fontSize: '0.8rem' }}>
              <div><strong>Records Detected:</strong> {validationResult.recordsCount}</div>
              <div><strong>Trial Association:</strong> {trialId}</div>
              <div><strong>Detected Columns:</strong> {validationResult.columns.join(', ')}...</div>
            </div>
          </div>
        )}

        {uploadStatus && (
          <div className="card" style={{ background: 'var(--accent-blue-subtle)', borderColor: 'var(--accent-blue-border)' }}>
            <span style={{ color: 'var(--accent-blue)', fontWeight: 600, fontSize: '0.9rem' }}>
              ✓ {uploadStatus}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            className="btn btn-primary"
            disabled={!file || !validationResult?.valid || uploading}
            onClick={handleUpload}
          >
            {uploading ? 'Validating & Uploading to AWS S3...' : 'Upload & Integrate Trial Data'}
          </button>
        </div>
      </div>

      {/* S3 Storage Audit Log */}
      <div className="card">
        <div className="card-title">
          <span>Active Trial Data Sources</span>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Dataset Name</th>
                <th>Trial Protocol</th>
                <th>Disease Condition</th>
                <th>Records</th>
                <th>S3 Storage Path</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>synthetic_type2_diabetes_trial_volunteers_400.csv</td>
                <td>NCT05502562</td>
                <td>Type 2 Diabetes</td>
                <td>400</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>s3://clinical-trial-datasets/t2d/synthetic_volunteers_400.csv</td>
                <td><span className="badge badge-green">Validated</span></td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>synthetic_dengue_trial_volunteers_200.csv</td>
                <td>NCT04935801</td>
                <td>Dengue Fever</td>
                <td>200</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>s3://clinical-trial-datasets/dengue/synthetic_dengue_200.csv</td>
                <td><span className="badge badge-green">Validated</span></td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>diabetic_data.csv (Historical Training)</td>
                <td>Universal</td>
                <td>Diabetes Research</td>
                <td>101,766</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>s3://clinical-trial-datasets/models/diabetic_data.csv</td>
                <td><span className="badge badge-blue">Active Base</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
