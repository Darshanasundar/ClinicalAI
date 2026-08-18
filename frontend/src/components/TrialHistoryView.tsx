import { useState } from 'react'

interface HistoricalTrial {
  trial_id: string
  title: string
  disease: string
  intervention: string
  phase: string
  start_date: string
  end_date: string
  participants: number
  primary_endpoint_result: string
  final_outcome: 'SUCCESS' | 'PARTIALLY_SUCCESSFUL' | 'FAILED'
  summary_report: string
}

export default function TrialHistoryView() {
  const [selectedTrial, setSelectedTrial] = useState<HistoricalTrial | null>(null)

  const historicalTrials: HistoricalTrial[] = [
    {
      trial_id: 'NCT03552718',
      title: 'PIONEER 1: Efficacy and Safety of Oral Semaglutide Monotherapy in Patients with Type 2 Diabetes',
      disease: 'Type 2 Diabetes',
      intervention: 'Oral Semaglutide 3mg, 7mg, 14mg',
      phase: 'Phase 3a',
      start_date: '2017-02-15',
      end_date: '2018-09-30',
      participants: 703,
      primary_endpoint_result: 'Mean HbA1c reduction of -1.4% at Week 26 (p < 0.0001 vs placebo)',
      final_outcome: 'SUCCESS',
      summary_report: 'Oral semaglutide monotherapy significantly improved glycemic control and induced meaningful body weight reductions across all therapeutic dosage cohorts.'
    },
    {
      trial_id: 'NCT03865888',
      title: 'DENV-PREV: Evaluation of Antiviral Efficacy and Platelet Maintenance in Early Dengue',
      disease: 'Dengue Fever',
      intervention: 'DENV-Targeted Monotherapy 300mg',
      phase: 'Phase 2a',
      start_date: '2019-06-10',
      end_date: '2020-11-20',
      participants: 180,
      primary_endpoint_result: 'Platelet count recovery achieved in 88% by Day 7',
      final_outcome: 'SUCCESS',
      summary_report: 'Early antiviral administration accelerated defervescence and mitigated rapid thrombocytopenia decline without safety signals.'
    },
    {
      trial_id: 'NCT02985866',
      title: 'SUSTAIN 6: Long-Term Cardiovascular Outcomes with Semaglutide in High-Risk T2D',
      disease: 'Type 2 Diabetes',
      intervention: 'Semaglutide 0.5mg / 1.0mg',
      phase: 'Phase 3b',
      start_date: '2013-02-01',
      end_date: '2016-03-15',
      participants: 3297,
      primary_endpoint_result: '26% relative risk reduction in major adverse cardiovascular events (MACE)',
      final_outcome: 'SUCCESS',
      summary_report: 'Demonstrated statistically superior reduction in cardiovascular death, nonfatal stroke, and nonfatal myocardial infarction.'
    }
  ]

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Historical Clinical Trials Archive</h1>
          <p className="view-subtitle">
            Read-only registry of previously completed clinical trials, historical endpoints, and archived regulatory study dossiers.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Archived Clinical Studies ({historicalTrials.length})</span>
          <span className="badge badge-purple">Read-Only Archive</span>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Trial ID</th>
                <th>Disease Condition</th>
                <th>Intervention Arm</th>
                <th>Study Timeline</th>
                <th>Enrolled Subjects</th>
                <th>Primary Endpoint Result</th>
                <th>Final Outcome</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {historicalTrials.map(t => (
                <tr key={t.trial_id}>
                  <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{t.trial_id}</td>
                  <td>{t.disease}</td>
                  <td style={{ fontSize: '0.82rem' }}>{t.intervention}</td>
                  <td style={{ fontSize: '0.78rem' }}>{t.start_date} → {t.end_date}</td>
                  <td style={{ fontWeight: 600 }}>{t.participants.toLocaleString()}</td>
                  <td style={{ fontSize: '0.8rem', maxWidth: '240px' }}>{t.primary_endpoint_result}</td>
                  <td>
                    <span className="badge badge-green">{t.final_outcome}</span>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedTrial(t)}
                    >
                      View Summary
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTrial && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Historical Trial Dossier: {selectedTrial.trial_id}</h2>
              <button className="modal-close" onClick={() => setSelectedTrial(null)}>×</button>
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.5rem' }}>
                {selectedTrial.title}
              </h3>
              <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <span className="badge badge-blue">{selectedTrial.disease}</span>
                <span className="badge badge-purple">{selectedTrial.phase}</span>
                <span className="badge badge-green">Outcome: {selectedTrial.final_outcome}</span>
              </div>

              <div style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.25rem' }}>Primary Endpoint Result:</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--primary-navy)' }}>{selectedTrial.primary_endpoint_result}</div>
              </div>

              <div style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                <strong>Executive Summary:</strong> {selectedTrial.summary_report}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button className="btn btn-primary" onClick={() => setSelectedTrial(null)}>
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
