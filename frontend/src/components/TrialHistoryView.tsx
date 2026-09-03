import { useState } from 'react'
import TrialDossierView, { HistoricalRecord } from './TrialDossierView'

interface Props {
  executionHistory?: HistoricalRecord[]
}

const DEFAULT_HISTORICAL_TRIALS: HistoricalRecord[] = [
  {
    trial_id: 'NCT03552718',
    title: 'PIONEER 1: Efficacy and Safety of Oral Semaglutide Monotherapy in Patients with Type 2 Diabetes',
    disease: 'Type 2 Diabetes',
    intervention: 'Oral Semaglutide 3mg, 7mg, 14mg',
    phase: 'Phase 3a',
    completed_at: '2018-09-30',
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
    completed_at: '2020-11-20',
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
    completed_at: '2016-03-15',
    participants: 3297,
    primary_endpoint_result: '26% relative risk reduction in major adverse cardiovascular events (MACE)',
    final_outcome: 'SUCCESS',
    summary_report: 'Demonstrated statistically superior reduction in cardiovascular death, nonfatal stroke, and nonfatal myocardial infarction.'
  }
]

export default function TrialHistoryView({ executionHistory = [] }: Props) {
  const [selectedRecord, setSelectedRecord] = useState<HistoricalRecord | null>(null)

  // Merge live session executions with legacy historical trials
  const allRecords: HistoricalRecord[] = [...executionHistory, ...DEFAULT_HISTORICAL_TRIALS]

  if (selectedRecord) {
    return (
      <TrialDossierView
        record={selectedRecord}
        onBack={() => setSelectedRecord(null)}
      />
    )
  }

  return (
    <div>
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Clinical Trials Execution History & Archive</h1>
          <p className="view-subtitle">
            Searchable registry of completed clinical trials. Click any record to inspect the complete unified dossier including endpoints, outcome adjudication, reports, and ML research.
          </p>
        </div>
        {executionHistory.length > 0 && (
          <span className="badge badge-green" style={{ fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}>
            🟢 {executionHistory.length} Session Execution{executionHistory.length > 1 ? 's' : ''} Saved
          </span>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span>Clinical Studies Registry ({allRecords.length})</span>
          <span className="badge badge-purple">Interactive Dossier Archive</span>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Trial ID</th>
                <th>Type</th>
                <th>Disease Condition</th>
                <th>Intervention Arm</th>
                <th>Completion Date</th>
                <th>Subjects</th>
                <th>Primary Endpoint</th>
                <th>Final Outcome</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {allRecords.map((t, idx) => (
                <tr key={`${t.trial_id}-${idx}`} style={{ background: t.is_live_session ? '#F0FDF4' : undefined }}>
                  <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{t.trial_id}</td>
                  <td>
                    {t.is_live_session ? (
                      <span className="badge badge-green" style={{ fontSize: '0.72rem' }}>🟢 Current Session</span>
                    ) : (
                      <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>🏛 Archived</span>
                    )}
                  </td>
                  <td>{t.disease}</td>
                  <td style={{ fontSize: '0.82rem' }}>{t.intervention}</td>
                  <td style={{ fontSize: '0.78rem' }}>{t.completed_at}</td>
                  <td style={{ fontWeight: 600 }}>{t.participants.toLocaleString()}</td>
                  <td style={{ fontSize: '0.8rem', maxWidth: '220px' }}>{t.primary_endpoint_result}</td>
                  <td>
                    <span className="badge badge-green">{t.final_outcome}</span>
                  </td>
                  <td>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedRecord(t)}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      View Full Dossier →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
