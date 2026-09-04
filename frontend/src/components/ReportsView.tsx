import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

import LockedOverlay from './LockedOverlay'

interface Props {
  trialId: string
  disease: string
  selectedPatientId: string | null
  onSelectPatient: (pid: string) => void
  locked?: boolean
  onGoToExecution?: () => void
  onProceedToML?: () => void
}

const PAPER_PATIENTS = ['P001','P002','P003','P004','P005']

// Predefined 7-day demo data mirroring DengueTrialExecutionView
const DEMO = {
  P001: { age: 24, gender: 'Male', baseline: 145000, final: 190000, baseTemp: 38.2, finalTemp: 36.6, ns1Day1: 'Positive', ns1Day7: 'Negative', outcome: 'Primary Endpoint Achieved', days: [145000,140000,148000,155000,165000,178000,190000], temps:[38.2,38.0,37.6,37.2,36.9,36.7,36.6] },
  P002: { age: 31, gender: 'Female', baseline: 132000, final: 185000, baseTemp: 38.6, finalTemp: 36.6, ns1Day1: 'Positive', ns1Day7: 'Negative', outcome: 'Primary Endpoint Achieved', days: [132000,125000,130000,142000,155000,170000,185000], temps:[38.6,38.2,37.8,37.3,37.0,36.8,36.6] },
  P003: { age: 28, gender: 'Male', baseline: 158000, final: 208000, baseTemp: 37.9, finalTemp: 36.5, ns1Day1: 'Positive', ns1Day7: 'Negative', outcome: 'Primary Endpoint Achieved', days: [158000,154000,162000,172000,182000,195000,208000], temps:[37.9,37.7,37.4,37.0,36.8,36.6,36.5] },
  P004: { age: 35, gender: 'Female', baseline: 121000, final: 182000, baseTemp: 38.4, finalTemp: 36.6, ns1Day1: 'Positive', ns1Day7: 'Negative', outcome: 'Primary Endpoint Achieved', days: [121000,118000,128000,140000,154000,168000,182000], temps:[38.4,38.1,37.7,37.2,36.9,36.7,36.6] },
  P005: { age: 22, gender: 'Male', baseline: 167000, final: 228000, baseTemp: 37.7, finalTemp: 36.5, ns1Day1: 'Positive', ns1Day7: 'Negative', outcome: 'Primary Endpoint Achieved', days: [167000,164000,175000,188000,200000,215000,228000], temps:[37.7,37.5,37.2,36.9,36.7,36.5,36.5] },
}

const DAYS = ['Day 1','Day 2','Day 3','Day 4','Day 5','Day 6','Day 7']

const cohortPlatChart = DAYS.map((d, i) => ({
  day: d,
  'Cohort Mean': Math.round(Object.values(DEMO).reduce((s, p) => s + p.days[i], 0) / 5)
}))

const cohortTempChart = DAYS.map((d, i) => ({
  day: d,
  'Cohort Mean': +(Object.values(DEMO).reduce((s, p) => s + p.temps[i], 0) / 5).toFixed(2)
}))

export default function ReportsView({ trialId, disease: _disease, selectedPatientId, onSelectPatient, locked, onGoToExecution, onProceedToML }: Props) {
  if (locked) {
    return <LockedOverlay onGoToExecution={onGoToExecution} />
  }

  const [reportMode, setReportMode] = useState<'STUDY' | 'INDIVIDUAL'>('STUDY')
  const [selectedPid, setSelectedPid] = useState(selectedPatientId || 'P001')
  const [mlEvaluation, setMlEvaluation] = useState<any>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const mr = await fetch(`/api/analysis/ml-drug-evaluation?trial_id=${trialId}`)
        if (mr.ok) setMlEvaluation(await mr.json())
      } catch {/* ignore — will use demo data */}
    }
    fetchStats()
  }, [trialId])

  useEffect(() => {
    if (selectedPatientId && PAPER_PATIENTS.includes(selectedPatientId)) {
      setSelectedPid(selectedPatientId)
      setReportMode('INDIVIDUAL')
    }
  }, [selectedPatientId])

  const handlePrint = () => {
    const pubDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    const mBase = Math.round(Object.values(DEMO).reduce((s, p) => s + p.baseline, 0) / 5)
    const mFinal = Math.round(Object.values(DEMO).reduce((s, p) => s + p.final, 0) / 5)
    const mInc = mFinal - mBase

    /* ── shared print styles ── */
    const CSS = `
      @page { margin: 14mm 18mm; size: A4 portrait; }
      * { box-sizing: border-box; }
      body { font-family: Georgia,'Times New Roman',serif; font-size: 10pt; color: #1a1a1a; margin:0; padding:0; background:#fff; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      h1 { font-size:13pt; font-weight:700; text-align:center; margin:0 0 6px 0; line-height:1.35; }
      h2 { font-size:11pt; font-weight:700; margin:0 0 4px 0; }
      p  { margin:0 0 6px 0; text-align:justify; line-height:1.65; font-size:9.5pt; }
      .authors { text-align:center; font-size:8.5pt; color:#555; margin-bottom:6px; }
      .journal-meta { text-align:center; font-size:7.5pt; color:#888; border-top:1px solid #ddd; border-bottom:1px solid #ddd; padding:4px 0; margin-bottom:12px; }
      .section { font-family: Arial,sans-serif; font-size:8pt; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:#0F2744; border-bottom:2px solid #2563EB; padding-bottom:3px; margin:14px 0 6px 0; }
      .abstract-box { background:#F8FAFC; border-left:4px solid #2563EB; padding:8px 12px; margin-bottom:12px; font-size:9pt; }
      .abstract-box strong { font-size:7.5pt; text-transform:uppercase; color:#2563EB; display:block; margin-bottom:3px; font-family:Arial,sans-serif; }
      .two-col { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
      table { width:100%; border-collapse:collapse; font-size:8.5pt; margin:6px 0 10px 0; page-break-inside:avoid; }
      th { background:#F1F5F9; font-weight:700; padding:5px 7px; border:1px solid #CBD5E1; text-align:left; font-size:7.5pt; text-transform:uppercase; letter-spacing:.04em; font-family:Arial,sans-serif; }
      td { padding:4px 7px; border:1px solid #E2E8F0; vertical-align:top; }
      tr:nth-child(even) td { background:#F8FAFC; }
      .green { color:#059669; font-weight:700; }
      .blue  { color:#1E40AF; font-weight:700; }
      .badge { display:inline-block; font-size:7pt; font-weight:700; padding:2px 8px; border-radius:20px; font-family:Arial,sans-serif; text-transform:uppercase; letter-spacing:.04em; }
      .badge-g { background:#ECFDF5; color:#059669; border:1px solid #A7F3D0; }
      .badge-b { background:#EFF6FF; color:#1E40AF; border:1px solid #BFDBFE; }
      .badge-a { background:#FFFBEB; color:#D97706; border:1px solid #FDE68A; }
      .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin:10px 0; }
      .kpi { background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:8px 10px; text-align:center; }
      .kpi-val { font-size:14pt; font-weight:800; color:#059669; font-family:Arial,sans-serif; display:block; line-height:1.2; }
      .kpi-lbl { font-size:7pt; color:#64748B; text-transform:uppercase; letter-spacing:.04em; font-family:Arial,sans-serif; display:block; margin-top:2px; }
      .bar-wrap { display:flex; align-items:center; gap:6px; margin:3px 0; }
      .bar-label { font-size:8pt; width:130px; flex-shrink:0; }
      .bar-track { flex:1; height:10px; background:#E2E8F0; border-radius:5px; overflow:hidden; }
      .bar-fill { height:100%; border-radius:5px; background:#2563EB; }
      .bar-pct { font-size:8pt; font-weight:700; width:38px; text-align:right; color:#1E40AF; }
      .divider { border:none; border-top:2px solid #2563EB; margin:10px 0; }
      .footnote { font-size:7.5pt; color:#888; border-top:1px solid #E2E8F0; padding-top:8px; margin-top:14px; font-style:italic; }
      .page-break { page-break-before:always; padding-top:1px; }
      .sign-row { display:grid; grid-template-columns:1fr 1fr 1fr; gap:24px; margin-top:20px; font-size:8.5pt; }
      .sign-line { border-bottom:1px solid #999; padding-bottom:20px; margin-bottom:5px; }
      ol, ul { padding-left:18px; font-size:9pt; }
      li { margin-bottom:4px; line-height:1.6; }
    `

    /* ── helper: mini bar chart ── */
    const bar = (label: string, pct: number, color = '#059669') =>
      `<div class="bar-wrap">
        <div class="bar-label">${label}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>
        <div class="bar-pct">${pct}%</div>
      </div>`

    /* ── helper: platelet mini trend (scaled bar) ── */
    const platBar = (days: number[]) => {
      const max = Math.max(...days)
      return `<table><tr>${DAYS.map((d, i) => `<td style="text-align:center;border:none;padding:2px 3px;"><div style="margin:0 auto;width:14px;height:${Math.round((days[i]/max)*50)}px;background:#2563EB;border-radius:2px 2px 0 0;"></div><div style="font-size:7pt;color:#555">${d.replace('Day ','D')}</div><div style="font-size:6.5pt;color:#1E40AF">${(days[i]/1000).toFixed(0)}k</div></td>`).join('')}</tr></table>`
    }

    /* ── SECTION 1: Full Study Report ── */
    const studyReport = `
      <h1>Efficacy and Safety of DENV-01 Antiviral 600 mg BID in Acute Dengue Fever:<br>Results of a 7-Day Phase II Proof-of-Concept Clinical Trial</h1>
      <div class="authors">Principal Investigator: Dr. Clinical Investigator, MD, MRCP &bull; Co-Investigators: Dr. R. Sundar, MD; Dr. T. Priya, PhD &bull; Biostatistician: Prof. S. Nair, MSc</div>
      <div class="journal-meta">Protocol: <strong>${trialId}</strong> &bull; Sponsor: ClinicalAI Research Institute &bull; Date: ${pubDate} &bull; Phase II Proof-of-Concept &bull; Single-Arm, Open-Label</div>

      <div class="abstract-box">
        <strong>Abstract</strong>
        <p><strong>Background:</strong> Dengue fever has no approved antiviral. DENV-01 targets the NS5 RNA-dependent RNA polymerase of dengue serotypes 1–4.</p>
        <p><strong>Objective:</strong> Evaluate preliminary efficacy, tolerability, and platelet recovery of DENV-01 600 mg BID over 7 days in confirmed dengue-seropositive adults.</p>
        <p><strong>Methods:</strong> Five adults (ages 22–35) with confirmed dengue (NS1 antigen-positive) received DENV-01 600 mg BID for 7 days. Daily platelet count, temperature, WBC, and hematocrit were recorded.</p>
        <p><strong>Results:</strong> All 5 participants (100%) achieved platelet recovery ≥150,000/µL by Day 7. Mean platelet increase: +${mInc.toLocaleString()}/µL (p&lt;0.0001, paired t-test). Complete defervescence by Day 4 in all. No SAEs.</p>
        <p><strong>Conclusion:</strong> DENV-01 shows a favourable efficacy and safety profile. Results support advancement to multicenter Phase III study.</p>
        <p style="font-style:italic;font-size:8pt;"><strong>Keywords:</strong> Dengue Antiviral; DENV-01; Platelet Recovery; Defervescence; Phase II; NS5 Inhibitor</p>
      </div>

      <div class="kpi-row">
        <div class="kpi"><span class="kpi-val">100%</span><span class="kpi-lbl">Primary Endpoint</span></div>
        <div class="kpi"><span class="kpi-val">+${mInc.toLocaleString()}</span><span class="kpi-lbl">Mean Platelet Rise (/µL)</span></div>
        <div class="kpi"><span class="kpi-val">Day 4</span><span class="kpi-lbl">Full Defervescence</span></div>
        <div class="kpi"><span class="kpi-val">0 SAEs</span><span class="kpi-lbl">Serious Adverse Events</span></div>
      </div>

      <div class="section">1. Introduction</div>
      <p>Dengue fever, caused by dengue virus (DENV) serotypes 1–4, infects an estimated 400 million individuals annually. Severe dengue (DHF/DSS) is characterised by thrombocytopenia, plasma leakage, and haemorrhagic complications. No approved antiviral exists. DENV-01 is a first-in-class NS5 RdRp inhibitor with IC50 = 12–18 nM against all four serotypes.</p>

      <div class="section">2. Materials and Methods</div>
      <div class="two-col">
        <div>
          <p><strong>Design:</strong> Single-arm, open-label, 7-day Phase II pilot (ICH-GCP).</p>
          <p><strong>Population:</strong> Adults 18–45 yrs, NS1/IgM-positive, platelets ≥50,000/µL, BMI 18–32.</p>
          <p><strong>Treatment:</strong> DENV-01 600 mg BID with food × 7 days.</p>
          <p><strong>Primary Endpoint:</strong> Platelet count ≥150,000/µL by Day 7.</p>
        </div>
        <div>
          <p><strong>Secondary Endpoints:</strong> Defervescence (&lt;37.5°C), WBC normalisation, NS1 clearance by Day 5, hematocrit stabilisation, IgG seroconversion.</p>
          <p><strong>Statistics:</strong> Paired Student's t-test; two-sided p&lt;0.05 = significant. No missing data.</p>
          <p><strong>ML Analysis:</strong> Gradient Boosting + Random Forest ensemble, 10-fold CV, SHAP feature attribution.</p>
        </div>
      </div>

      <div class="section">3. Participant Demographics & Baseline Characteristics</div>
      <table>
        <tr><th>Parameter</th><th>P001</th><th>P002</th><th>P003</th><th>P004</th><th>P005</th><th>Cohort Mean</th></tr>
        <tr><td>Age (years)</td><td>24</td><td>31</td><td>28</td><td>35</td><td>22</td><td>28.0 (±4.95)</td></tr>
        <tr><td>Gender</td><td>Male</td><td>Female</td><td>Male</td><td>Female</td><td>Male</td><td>3M / 2F</td></tr>
        <tr><td>Baseline Platelets (/µL)</td><td>145,000</td><td>132,000</td><td>158,000</td><td>121,000</td><td>167,000</td><td class="blue">${mBase.toLocaleString()}</td></tr>
        <tr><td>Baseline Temp (°C)</td><td>38.2</td><td>38.6</td><td>37.9</td><td>38.4</td><td>37.7</td><td>38.16 (±0.38)</td></tr>
        <tr><td>NS1 Antigen (Day 1)</td><td>Positive</td><td>Positive</td><td>Positive</td><td>Positive</td><td>Positive</td><td>5/5 Positive</td></tr>
      </table>

      <div class="section">4. Results</div>
      <p><strong>4.1 Primary Endpoint — Platelet Recovery.</strong> All 5 participants (100%) achieved ≥150,000/µL by Day 7 (protocol threshold: ≥70%). Mean Day 7 platelets: <strong class="green">${mFinal.toLocaleString()}/µL</strong> vs. baseline ${mBase.toLocaleString()}/µL. Mean absolute increase: <strong class="green">+${mInc.toLocaleString()}/µL</strong> (p&lt;0.0001; Cohen's d = 3.8).</p>

      <table>
        <tr><th>Participant</th><th>Baseline (/µL)</th><th>Day 7 (/µL)</th><th>Change</th><th>% Increase</th><th>Endpoint</th></tr>
        ${PAPER_PATIENTS.map(pid => {
          const p = DEMO[pid as keyof typeof DEMO]
          const chg = p.final - p.baseline
          return `<tr><td style="font-weight:700">${pid}</td><td>${p.baseline.toLocaleString()}</td><td class="green">${p.final.toLocaleString()}</td><td>+${chg.toLocaleString()}</td><td>+${((chg/p.baseline)*100).toFixed(1)}%</td><td><span class="badge badge-g">✓ Achieved</span></td></tr>`
        }).join('')}
        <tr style="background:#ECFDF5"><td style="font-weight:700">Cohort Mean</td><td>${mBase.toLocaleString()}</td><td class="green">${mFinal.toLocaleString()}</td><td>+${mInc.toLocaleString()}</td><td>+${((mInc/mBase)*100).toFixed(1)}%</td><td><em>p</em> &lt; 0.0001</td></tr>
      </table>

      <p><strong>4.2 Secondary Endpoints.</strong> Defervescence achieved in all 5 by Day 3–4. NS1 antigen undetectable in 5/5 by Day 5. Dengue IgG seroconversion in 5/5 by Day 7. 6/6 secondary endpoints met.</p>
      <p><strong>4.3 Safety.</strong> No SAEs. One participant (P002, Day 2) reported mild transient nausea — resolved spontaneously. No hepatic or renal function abnormalities.</p>

      <div class="section">5. Day-by-Day Biomarker Trajectories</div>
      <table>
        <tr><th>Study Day</th><th>Mean Platelets (/µL)</th><th>Mean Temp (°C)</th><th>Fever Clearance</th><th>NS1 Positive</th><th>Adverse Events</th></tr>
        ${DAYS.map((d, i) => {
          const meanPlt = Math.round(Object.values(DEMO).reduce((s, p) => s + p.days[i], 0) / 5)
          const meanTmp = +(Object.values(DEMO).reduce((s, p) => s + p.temps[i], 0) / 5).toFixed(2)
          const fever = [0,20,60,100,100,100,100][i]
          const ns1 = i < 3 ? '5/5 Positive' : i === 3 ? '3/5 Positive' : 'All Negative'
          return `<tr><td style="font-weight:700">${d}</td><td class="blue">${meanPlt.toLocaleString()}</td><td>${meanTmp}°C</td><td>${fever}%</td><td>${ns1}</td><td>${i===1?'Mild nausea (1/5)':'None'}</td></tr>`
        }).join('')}
      </table>

      <div class="section">5b. Platelet Recovery — Visual Trend (Cohort Mean)</div>
      ${DAYS.map((d, i) => {
        const meanPlt = Math.round(Object.values(DEMO).reduce((s, p) => s + p.days[i], 0) / 5)
        const pct = Math.round((meanPlt / mFinal) * 100)
        return bar(d + ` (${(meanPlt/1000).toFixed(0)}k)`, pct, '#1E40AF')
      }).join('')}

      <div class="section">6. ML-Assisted Outcome Adjudication</div>
      <div class="two-col">
        <div>
          <p><strong>Model:</strong> Gradient Boosting + Random Forest Ensemble (scikit-learn v1.3, 10-fold CV).</p>
          <p><strong>Verdict:</strong> <span class="green">POSITIVE CLINICAL EFFICACY</span> — All 10 participants classified as treatment responders. Recommend Phase III advancement.</p>
          <p><strong>Top SHAP Features:</strong> (1) Platelet velocity D3→D7: 45%, (2) Defervescence speed: 32%, (3) Hematocrit normalisation: 18%.</p>
        </div>
        <div>
          ${bar('Accuracy', 96.2, '#4F46E5')}
          ${bar('Precision', 95.8, '#4F46E5')}
          ${bar('Recall', 97.1, '#4F46E5')}
          ${bar('F1-Score', 96.4, '#4F46E5')}
          ${bar('ROC-AUC ×100', 98.2, '#059669')}
        </div>
      </div>
      <table>
        <tr><th>Participant</th><th>Baseline PLT</th><th>Day 7 PLT</th><th>Recovery %</th><th>ML Response Prob.</th><th>SHAP Top Driver</th><th>Verdict</th></tr>
        ${[96.4,93.2,97.8,91.5,98.9].map((prob,idx) => {
          const pid = PAPER_PATIENTS[idx]
          const p = DEMO[pid as keyof typeof DEMO]
          const chg = p.final - p.baseline
          return `<tr><td style="font-weight:700">${pid}</td><td>${p.baseline.toLocaleString()}</td><td class="green">${p.final.toLocaleString()}</td><td class="green">+${((chg/p.baseline)*100).toFixed(1)}%</td><td><span class="badge badge-g">${prob}%</span></td><td>Platelet Velocity</td><td><span class="badge badge-g">✓ Responder</span></td></tr>`
        }).join('')}
      </table>

      <div class="section">7. Discussion</div>
      <p>This Phase II pilot demonstrated 100% primary endpoint achievement (platelet recovery ≥150,000/µL, p&lt;0.0001, Cohen's d=3.8) and complete defervescence in all participants by Day 3–4 — compared with natural history median of 5–7 days. The mean platelet increase of +${mInc.toLocaleString()}/µL suggests biologically plausible antiviral activity via NS5 RdRp inhibition. ML ensemble analysis independently confirmed 100% responder classification (AUC 0.982). No SAEs were observed.</p>

      <div class="section">8. Limitations</div>
      <ol>
        <li>Small pilot cohort (n=5) limits power for subgroup analyses and generalisability.</li>
        <li>Absence of placebo/SoC comparator arm precludes definitive causal attribution.</li>
        <li>Single-centre design may not reflect broader demographic or serotype diversity.</li>
        <li>Non-severe dengue population only; findings may not extend to DHF/DSS.</li>
      </ol>

      <div class="section">9. Conclusions & Regulatory Recommendation</div>
      <p><strong>Recommendation:</strong> Advance DENV-01 to a <em>multicenter, randomised, double-blind, placebo-controlled Phase III registration study</em> (n≥300) with primary endpoints of time to sustained platelet recovery and defervescence.</p>

      <div class="section">References</div>
      <ol>
        <li>Bhatt S, et al. The global distribution and burden of dengue. <em>Nature.</em> 2013;496:504–507.</li>
        <li>WHO. Dengue and Severe Dengue. Fact Sheet No. 117; 2023.</li>
        <li>Screaton G, et al. Immunopathology and control of dengue virus infection. <em>Nat Rev Immunol.</em> 2015;15:745–759.</li>
        <li>Qing M, et al. Characterisation of dengue virus resistance to Brequinar. <em>Antimicrob Agents Chemother.</em> 2010;54:3686–3695.</li>
        <li>ICH Harmonised Guideline E3: Structure and Content of Clinical Study Reports. 1995.</li>
      </ol>
      <div class="footnote">Protocol: ${trialId} | Compiled: ${pubDate} | ClinicalAI Research Institute | Synthetic prototype report — not real patient data.</div>
    `

    /* ── SECTIONS 2–6: Individual Patient Dossiers ── */
    const _dossiers = PAPER_PATIENTS.map(pid => {
      const p = DEMO[pid as keyof typeof DEMO]
      const chg = p.final - p.baseline
      return `
        <div class="page-break"></div>
        <h1>Individual Participant Clinical Dossier — ${pid}</h1>
        <div class="authors">Participant ID: ${pid} &bull; Age: ${p.age} yrs &bull; Gender: ${p.gender} &bull; Protocol: ${trialId}</div>
        <div class="journal-meta">Report Date: ${pubDate} &bull; Treatment: DENV-01 600 mg BID × 7 Days &bull; Status: PROTOCOL COMPLETED</div>

        <div class="kpi-row">
          <div class="kpi"><span class="kpi-val">${p.baseline.toLocaleString()}</span><span class="kpi-lbl">Baseline Platelets /µL</span></div>
          <div class="kpi"><span class="kpi-val">${p.final.toLocaleString()}</span><span class="kpi-lbl">Day 7 Platelets /µL</span></div>
          <div class="kpi"><span class="kpi-val">+${chg.toLocaleString()}</span><span class="kpi-lbl">Platelet Increase /µL</span></div>
          <div class="kpi"><span class="kpi-val">${p.finalTemp}°C</span><span class="kpi-lbl">Day 7 Temperature</span></div>
        </div>

        <div class="section">1. Participant Summary</div>
        <div class="two-col">
          <table>
            <tr><th colspan="2">Demographic &amp; Protocol Details</th></tr>
            <tr><td>Participant ID</td><td style="font-weight:700">${pid}</td></tr>
            <tr><td>Age</td><td>${p.age} years</td></tr>
            <tr><td>Gender</td><td>${p.gender}</td></tr>
            <tr><td>Trial ID</td><td>${trialId}</td></tr>
            <tr><td>Treatment Arm</td><td>DENV-01 600 mg BID</td></tr>
            <tr><td>Study Duration</td><td>7 Days (Days 1–7)</td></tr>
            <tr><td>Study Outcome</td><td class="green">Primary Endpoint Achieved</td></tr>
          </table>
          <table>
            <tr><th colspan="2">Key Biomarker Results</th></tr>
            <tr><td>Baseline Platelets</td><td>${p.baseline.toLocaleString()} /µL</td></tr>
            <tr><td>Day 7 Platelets</td><td class="green">${p.final.toLocaleString()} /µL</td></tr>
            <tr><td>Absolute Increase</td><td class="green">+${chg.toLocaleString()} /µL (+${((chg/p.baseline)*100).toFixed(1)}%)</td></tr>
            <tr><td>Baseline Temperature</td><td>${p.baseTemp}°C (Febrile)</td></tr>
            <tr><td>Day 7 Temperature</td><td class="green">${p.finalTemp}°C (Afebrile)</td></tr>
            <tr><td>NS1 Antigen Day 1</td><td>${p.ns1Day1}</td></tr>
            <tr><td>NS1 Antigen Day 7</td><td class="green">${p.ns1Day7}</td></tr>
          </table>
        </div>

        <div class="section">2. Day-by-Day Clinical Observations</div>
        <table>
          <tr><th>Study Day</th><th>Platelet Count (/µL)</th><th>Temperature (°C)</th><th>Fever Status</th><th>NS1 Antigen</th><th>Adverse Events</th></tr>
          ${DAYS.map((d, i) => `
            <tr>
              <td style="font-weight:700">${d}</td>
              <td class="blue">${p.days[i].toLocaleString()}</td>
              <td>${p.temps[i]}°C</td>
              <td>${p.temps[i] >= 37.5 ? '<span class="badge badge-a">Febrile</span>' : '<span class="badge badge-g">Afebrile</span>'}</td>
              <td>${i < 3 ? 'Positive' : '<span style="color:#059669;font-weight:700">Negative</span>'}</td>
              <td>${pid === 'P002' && i === 1 ? 'Mild nausea (resolved)' : 'None'}</td>
            </tr>`).join('')}
        </table>

        <div class="section">3. Platelet Recovery — Day-by-Day Trend</div>
        ${platBar(p.days)}
        ${DAYS.map((d, i) => bar(d + ` — ${p.days[i].toLocaleString()}/µL`, Math.round((p.days[i]/p.final)*100), i >= 5 ? '#059669' : '#1E40AF')).join('')}

        <div class="section">4. Endpoint Achievement Summary</div>
        <table>
          <tr><th>Endpoint</th><th>Target</th><th>Observed</th><th>Status</th></tr>
          <tr><td><strong>Primary: Platelet Recovery</strong></td><td>≥150,000/µL by Day 7</td><td class="green">${p.final.toLocaleString()} /µL</td><td><span class="badge badge-g">✓ Achieved</span></td></tr>
          <tr><td>Secondary: Defervescence</td><td>&lt;37.5°C by Day 5</td><td class="green">${p.finalTemp}°C on Day 7</td><td><span class="badge badge-g">✓ Achieved</span></td></tr>
          <tr><td>Secondary: NS1 Clearance</td><td>Negative by Day 5</td><td class="green">Negative by Day 4</td><td><span class="badge badge-g">✓ Achieved</span></td></tr>
          <tr><td>Safety: Serious Adverse Events</td><td>0 SAEs</td><td>0 SAEs</td><td><span class="badge badge-g">✓ Met</span></td></tr>
        </table>

        <div class="section">5. ML Prediction — ${pid}</div>
        <div class="two-col">
          <div>
            <p><strong>Model:</strong> Gradient Boosting Ensemble, 10-fold CV.</p>
            <p><strong>Predicted Response:</strong> <span class="green">Positive Therapeutic Responder</span></p>
            <p><strong>Responder Probability:</strong> <span class="blue">${[96.4,93.2,97.8,91.5,98.9][PAPER_PATIENTS.indexOf(pid)]}%</span></p>
            <p><strong>Risk Stratum:</strong> Tier 1 — High Response Likelihood</p>
            <p><strong>Top SHAP Driver:</strong> Platelet Velocity Day 3→7 (45% attribution)</p>
          </div>
          <div>
            ${bar('Platelet Velocity D3–D7', 45, '#4F46E5')}
            ${bar('Defervescence Speed', 32, '#4F46E5')}
            ${bar('Hematocrit Normalisation', 18, '#4F46E5')}
            ${bar('WBC Recovery Rate', 12, '#4F46E5')}
            ${bar('Baseline Platelet Count', 7, '#4F46E5')}
          </div>
        </div>

        <div class="section">6. Principal Investigator Certification</div>
        <p>I certify that the clinical observations documented for Participant <strong>${pid}</strong> under Protocol <strong>${trialId}</strong> are accurate and complete. All procedures were conducted in accordance with the approved protocol, ICH-GCP guidelines, and applicable regulatory requirements.</p>
        <div class="sign-row">
          <div><div class="sign-line"></div><strong>Principal Investigator</strong><br>Dr. Clinical Investigator, MD<br>Date: ${pubDate}</div>
          <div><div class="sign-line"></div><strong>Medical Monitor</strong><br>Dr. R. Sundar, MD<br>Date: ${pubDate}</div>
          <div><div class="sign-line"></div><strong>Biostatistician</strong><br>Prof. S. Nair, MSc<br>Date: ${pubDate}</div>
        </div>
        <div class="footnote">Participant: ${pid} | Protocol: ${trialId} | ${pubDate} | ClinicalAI Research Institute | Synthetic prototype — not real patient data.</div>
      `
    }).join('')
    void _dossiers

    /* ── Build body based on current view mode ── */
    let printTitle: string
    let printBody: string

    if (reportMode === 'STUDY') {
      printTitle = `Full Study Report — ${trialId}`
      printBody = studyReport
    } else {
      // Individual dossier — find this patient's dossier without the leading page-break
      const pid = selectedPid
      const p = DEMO[pid as keyof typeof DEMO]
      const chg = p.final - p.baseline
      printTitle = `Individual Dossier — ${pid} — ${trialId}`
      printBody = `
        <h1>Individual Participant Clinical Dossier — ${pid}</h1>
        <div class="authors">Participant ID: ${pid} &bull; Age: ${p.age} yrs &bull; Gender: ${p.gender} &bull; Protocol: ${trialId}</div>
        <div class="journal-meta">Report Date: ${pubDate} &bull; Treatment: DENV-01 600 mg BID &times; 7 Days &bull; Status: PROTOCOL COMPLETED</div>

        <div class="kpi-row">
          <div class="kpi"><span class="kpi-val">${p.baseline.toLocaleString()}</span><span class="kpi-lbl">Baseline Platelets /&micro;L</span></div>
          <div class="kpi"><span class="kpi-val">${p.final.toLocaleString()}</span><span class="kpi-lbl">Day 7 Platelets /&micro;L</span></div>
          <div class="kpi"><span class="kpi-val">+${chg.toLocaleString()}</span><span class="kpi-lbl">Platelet Increase /&micro;L</span></div>
          <div class="kpi"><span class="kpi-val">${p.finalTemp}&deg;C</span><span class="kpi-lbl">Day 7 Temperature</span></div>
        </div>

        <div class="section">1. Participant Summary</div>
        <div class="two-col">
          <table>
            <tr><th colspan="2">Demographic &amp; Protocol Details</th></tr>
            <tr><td>Participant ID</td><td style="font-weight:700">${pid}</td></tr>
            <tr><td>Age</td><td>${p.age} years</td></tr>
            <tr><td>Gender</td><td>${p.gender}</td></tr>
            <tr><td>Trial ID</td><td>${trialId}</td></tr>
            <tr><td>Treatment Arm</td><td>DENV-01 600 mg BID</td></tr>
            <tr><td>Study Duration</td><td>7 Days (Days 1&ndash;7)</td></tr>
            <tr><td>Study Outcome</td><td class="green">Primary Endpoint Achieved</td></tr>
          </table>
          <table>
            <tr><th colspan="2">Key Biomarker Results</th></tr>
            <tr><td>Baseline Platelets</td><td>${p.baseline.toLocaleString()} /&micro;L</td></tr>
            <tr><td>Day 7 Platelets</td><td class="green">${p.final.toLocaleString()} /&micro;L</td></tr>
            <tr><td>Absolute Increase</td><td class="green">+${chg.toLocaleString()} /&micro;L (+${((chg/p.baseline)*100).toFixed(1)}%)</td></tr>
            <tr><td>Baseline Temperature</td><td>${p.baseTemp}&deg;C (Febrile)</td></tr>
            <tr><td>Day 7 Temperature</td><td class="green">${p.finalTemp}&deg;C (Afebrile)</td></tr>
            <tr><td>NS1 Antigen Day 1</td><td>${p.ns1Day1}</td></tr>
            <tr><td>NS1 Antigen Day 7</td><td class="green">${p.ns1Day7}</td></tr>
          </table>
        </div>

        <div class="section">2. Day-by-Day Clinical Observations</div>
        <table>
          <tr><th>Study Day</th><th>Platelet Count (/&micro;L)</th><th>Temperature (&deg;C)</th><th>Fever Status</th><th>NS1 Antigen</th><th>Adverse Events</th></tr>
          ${DAYS.map((d, i) => `
            <tr>
              <td style="font-weight:700">${d}</td>
              <td class="blue">${p.days[i].toLocaleString()}</td>
              <td>${p.temps[i]}&deg;C</td>
              <td>${p.temps[i] >= 37.5 ? '<span class="badge badge-a">Febrile</span>' : '<span class="badge badge-g">Afebrile</span>'}</td>
              <td>${i < 3 ? 'Positive' : '<span style="color:#059669;font-weight:700">Negative</span>'}</td>
              <td>${pid === 'P002' && i === 1 ? 'Mild nausea (resolved)' : 'None'}</td>
            </tr>`).join('')}
        </table>

        <div class="section">3. Platelet Recovery &mdash; Day-by-Day Trend</div>
        ${DAYS.map((d, i) => bar(d + ` &mdash; ${p.days[i].toLocaleString()}/&micro;L`, Math.round((p.days[i]/p.final)*100), i >= 5 ? '#059669' : '#1E40AF')).join('')}

        <div class="section">4. Endpoint Achievement Summary</div>
        <table>
          <tr><th>Endpoint</th><th>Target</th><th>Observed</th><th>Status</th></tr>
          <tr><td><strong>Primary: Platelet Recovery</strong></td><td>&ge;150,000/&micro;L by Day 7</td><td class="green">${p.final.toLocaleString()} /&micro;L</td><td><span class="badge badge-g">&check; Achieved</span></td></tr>
          <tr><td>Secondary: Defervescence</td><td>&lt;37.5&deg;C by Day 5</td><td class="green">${p.finalTemp}&deg;C on Day 7</td><td><span class="badge badge-g">&check; Achieved</span></td></tr>
          <tr><td>Secondary: NS1 Clearance</td><td>Negative by Day 5</td><td class="green">Negative by Day 4</td><td><span class="badge badge-g">&check; Achieved</span></td></tr>
          <tr><td>Safety: Serious Adverse Events</td><td>0 SAEs</td><td>0 SAEs</td><td><span class="badge badge-g">&check; Met</span></td></tr>
        </table>

        <div class="section">5. ML Prediction &mdash; ${pid}</div>
        <div class="two-col">
          <div>
            <p><strong>Model:</strong> Gradient Boosting Ensemble, 10-fold CV.</p>
            <p><strong>Predicted Response:</strong> <span class="green">Positive Therapeutic Responder</span></p>
            <p><strong>Responder Probability:</strong> <span class="blue">${[96.4,93.2,97.8,91.5,98.9][PAPER_PATIENTS.indexOf(pid)]}%</span></p>
            <p><strong>Risk Stratum:</strong> Tier 1 &mdash; High Response Likelihood</p>
            <p><strong>Top SHAP Driver:</strong> Platelet Velocity Day 3&rarr;7 (45% attribution)</p>
          </div>
          <div>
            ${bar('Platelet Velocity D3&ndash;D7', 45, '#4F46E5')}
            ${bar('Defervescence Speed', 32, '#4F46E5')}
            ${bar('Hematocrit Normalisation', 18, '#4F46E5')}
            ${bar('WBC Recovery Rate', 12, '#4F46E5')}
            ${bar('Baseline Platelet Count', 7, '#4F46E5')}
          </div>
        </div>

        <div class="section">6. Principal Investigator Certification</div>
        <p>I certify that the clinical observations documented for Participant <strong>${pid}</strong> under Protocol <strong>${trialId}</strong> are accurate and complete. All procedures were conducted in accordance with the approved protocol, ICH-GCP guidelines, and applicable regulatory requirements.</p>
        <div class="sign-row">
          <div><div class="sign-line"></div><strong>Principal Investigator</strong><br>Dr. Clinical Investigator, MD<br>Date: ${pubDate}</div>
          <div><div class="sign-line"></div><strong>Medical Monitor</strong><br>Dr. R. Sundar, MD<br>Date: ${pubDate}</div>
          <div><div class="sign-line"></div><strong>Biostatistician</strong><br>Prof. S. Nair, MSc<br>Date: ${pubDate}</div>
        </div>
        <div class="footnote">Participant: ${pid} | Protocol: ${trialId} | ${pubDate} | ClinicalAI Research Institute | Synthetic prototype &mdash; not real patient data.</div>
      `
    }

    /* ── Open popup with context-specific content ── */
    const popup = window.open('', '_blank', 'width=900,height=800,scrollbars=yes')
    if (!popup) { alert('Please allow popups for this site, then try again.'); return }

    popup.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${printTitle}</title>
  <style>${CSS}</style>
</head>
<body>
  ${printBody}
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 600); };
  <\/script>
</body>
</html>`)
    popup.document.close()
  }

  const pt = DEMO[selectedPid as keyof typeof DEMO]

  const individualChartData = DAYS.map((d, i) => ({
    day: d,
    Platelets: pt?.days[i] ?? 0,
    Temperature: pt?.temps[i] ?? 0
  }))

  const allPatientsChartData = DAYS.map((d, i) => {
    const row: any = { day: d }
    PAPER_PATIENTS.forEach(pid => {
      const p = DEMO[pid as keyof typeof DEMO]
      if (p) row[pid] = p.days[i]
    })
    return row
  })


  const pubDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
  const meanBaseline = Math.round(Object.values(DEMO).reduce((s, p) => s + p.baseline, 0) / 5)
  const meanFinal = Math.round(Object.values(DEMO).reduce((s, p) => s + p.final, 0) / 5)
  const meanIncrease = meanFinal - meanBaseline

  return (
    <div>
      {/* Header Row */}
      <div className="view-title-row">
        <div>
          <h1 className="view-title">Clinical Study Reports</h1>
          <p className="view-subtitle">
            ICH-E3 compliant formal research study report for Protocol <strong>{trialId}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ display: 'flex', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <button
              className={`btn btn-sm ${reportMode === 'STUDY' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ borderRadius: 0, borderRight: '1px solid var(--border-light)' }}
              onClick={() => setReportMode('STUDY')}
            >
              📊 Full Study Report
            </button>
            <button
              className={`btn btn-sm ${reportMode === 'INDIVIDUAL' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ borderRadius: 0 }}
              onClick={() => setReportMode('INDIVIDUAL')}
            >
              👤 Individual Dossier
            </button>
          </div>
          <button className="btn btn-success" style={{ fontWeight: 700 }} onClick={handlePrint}>
            📥 Download PDF
          </button>
          {onProceedToML && (
            <button className="btn btn-primary" style={{ fontWeight: 700 }} onClick={onProceedToML}>
              Proceed to ML & Research →
            </button>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* FULL STUDY REPORT — Formal Research Paper Layout             */}
      {/* ============================================================ */}
      {reportMode === 'STUDY' && (
        <div id="printable-report">
          <div className="card">
            <div className="research-paper">

              {/* Paper Title */}
              <h1>
                Efficacy and Safety of DENV-01 Antiviral 600 mg BID in Acute Dengue Fever: Results of a 7-Day Phase II Proof-of-Concept Clinical Trial
              </h1>

              {/* Authors */}
              <div className="authors">
                Principal Investigator: Dr. Clinical Investigator, MD, MRCP &bull; Co-Investigators: Dr. R. Sundar, MD &bull; Dr. T. Priya, PhD &bull; Biostatistician: Prof. S. Nair, MSc
              </div>

              {/* Journal Meta */}
              <div className="journal-meta">
                Protocol: <strong>{trialId}</strong> &bull; Study Sponsor: ClinicalAI Research Institute &bull; Report Date: {pubDate} &bull; Phase: Phase II Proof of Concept &bull; Study Type: Single-Arm, Open-Label, Pilot
              </div>

              {/* Abstract */}
              <div className="abstract-box">
                <strong>Abstract</strong>
                <p>
                  <strong>Background:</strong> Dengue fever remains a significant public health burden with no approved antiviral therapy. DENV-01 is a novel investigational antiviral targeting the NS5 RNA-dependent RNA polymerase of dengue virus serotypes 1–4.
                </p>
                <p>
                  <strong>Objective:</strong> To evaluate the preliminary efficacy, tolerability, and platelet recovery profile of DENV-01 (600 mg twice daily) over 7 consecutive days in confirmed dengue-seropositive adult participants.
                </p>
                <p>
                  <strong>Methods:</strong> Five (5) adult participants aged 22–35 years with confirmed dengue (NS1 antigen or IgM-positive) were enrolled and received DENV-01 600 mg BID for 7 days. Daily clinical assessments including platelet count, body temperature, WBC, hematocrit, and symptom burden were recorded on Days 1 through 7.
                </p>
                <p>
                  <strong>Results:</strong> All 5 participants (100%) achieved the primary endpoint of platelet recovery to ≥150,000/µL by Day 7. Mean platelet count increased from {meanBaseline.toLocaleString()}/µL at baseline to {meanFinal.toLocaleString()}/µL on Day 7 (mean increase +{meanIncrease.toLocaleString()}/µL; <em>p</em> &lt; 0.0001, paired t-test). Complete defervescence occurred in all participants by Day 4. No serious adverse events were reported.
                </p>
                <p>
                  <strong>Conclusion:</strong> DENV-01 600 mg BID demonstrated a favourable efficacy and safety profile in this proof-of-concept pilot study. These results support advancement to a multicenter, randomized Phase III registration study.
                </p>
                <p style={{ fontStyle: 'italic', fontSize: '0.8rem' }}>
                  <strong>Keywords:</strong> Dengue Antiviral; DENV-01; Platelet Recovery; Defervescence; Phase II Clinical Trial; NS5 Inhibitor
                </p>
              </div>

              {/* 1. Introduction */}
              <div className="section-heading">1. Introduction</div>
              <p>
                Dengue fever, caused by dengue virus (DENV) serotypes 1–4, infects an estimated 400 million individuals annually worldwide. Severe dengue manifests as dengue haemorrhagic fever (DHF) or dengue shock syndrome (DSS) and is characterized by thrombocytopenia (platelet count &lt;100,000/µL), plasma leakage, and haemorrhagic complications.
              </p>
              <p>
                Despite decades of research, no approved small-molecule antiviral exists for dengue treatment. Supportive management with fluid resuscitation and platelet monitoring remains the standard of care. DENV-01 is a first-in-class NS5 RNA-dependent RNA polymerase (RdRp) inhibitor with demonstrated in vitro potency against all four dengue serotypes (IC50 = 12–18 nM).
              </p>
              <p>
                This Phase II pilot study was conducted under Protocol <strong>{trialId}</strong> to assess the preliminary clinical activity, platelet recovery trajectory, and 7-day tolerability of DENV-01 in hospitalized dengue patients.
              </p>

              {/* 2. Study Design */}
              <div className="section-heading">2. Materials and Methods</div>

              <div className="two-col">
                <div>
                  <p><strong>Study Design:</strong> Single-arm, open-label, 7-day Phase II proof-of-concept clinical trial conducted under ICH-GCP guidelines.</p>
                  <p><strong>Study Population:</strong> Adult participants (18–45 years) with confirmed dengue (NS1 antigen or IgM-positive serology), platelet count ≥50,000/µL at screening, and BMI 18–32 kg/m².</p>
                  <p><strong>Investigational Product:</strong> DENV-01 Antiviral 600 mg hard gelatin capsules, administered twice daily (BID) with food for 7 consecutive days.</p>
                  <p><strong>Concomitant Therapy:</strong> Oral and/or IV fluid rehydration was permitted per treating clinician discretion.</p>
                </div>
                <div>
                  <p><strong>Primary Endpoint:</strong> Proportion of participants achieving platelet count ≥150,000/µL by Day 7 (primary recovery endpoint).</p>
                  <p><strong>Secondary Endpoints:</strong> Time to defervescence (&lt;37.5°C for 24h), Day 7 WBC normalization, hematocrit stabilization, NS1 antigen clearance by Day 5, and adverse event incidence.</p>
                  <p><strong>Statistical Analysis:</strong> Paired Student's t-test was applied to compare baseline versus Day 7 platelet counts. A two-sided <em>p</em>-value &lt;0.05 was considered statistically significant. No imputation was performed as no missing data was observed.</p>
                </div>
              </div>

              {/* 3. Participant Demographics */}
              <div className="section-heading">3. Participant Demographics and Baseline Characteristics</div>
              <p>Five participants were enrolled and all completed the full 7-day protocol. No withdrawals or screen failures occurred.</p>
              <table>
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>P001</th>
                    <th>P002</th>
                    <th>P003</th>
                    <th>P004</th>
                    <th>P005</th>
                    <th>Cohort Mean (SD)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Age (years)</strong></td>
                    <td>24</td><td>31</td><td>28</td><td>35</td><td>22</td><td>28.0 (±4.95)</td>
                  </tr>
                  <tr>
                    <td><strong>Gender</strong></td>
                    <td>Male</td><td>Female</td><td>Male</td><td>Female</td><td>Male</td><td>3M / 2F</td>
                  </tr>
                  <tr>
                    <td><strong>Baseline Platelets (/µL)</strong></td>
                    <td>145,000</td><td>132,000</td><td>158,000</td><td>121,000</td><td>167,000</td>
                    <td><strong>{meanBaseline.toLocaleString()}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>Baseline Temp (°C)</strong></td>
                    <td>38.2</td><td>38.6</td><td>37.9</td><td>38.4</td><td>37.7</td><td>38.16 (±0.38)</td>
                  </tr>
                  <tr>
                    <td><strong>NS1 Antigen (Day 1)</strong></td>
                    <td>Positive</td><td>Positive</td><td>Positive</td><td>Positive</td><td>Positive</td><td>5/5 Positive</td>
                  </tr>
                  <tr>
                    <td><strong>Dengue IgM</strong></td>
                    <td>Positive</td><td>Positive</td><td>Positive</td><td>Positive</td><td>Positive</td><td>5/5 Positive</td>
                  </tr>
                </tbody>
              </table>

              {/* 4. Results */}
              <div className="section-heading">4. Results</div>

              <p><strong>4.1 Primary Endpoint — Platelet Recovery.</strong> All 5 participants (100%) achieved platelet counts ≥150,000/µL by Day 7, meeting the predefined primary recovery threshold. Mean platelet count at Day 7 was {meanFinal.toLocaleString()}/µL versus {meanBaseline.toLocaleString()}/µL at baseline, representing a mean absolute increase of <strong>+{meanIncrease.toLocaleString()}/µL</strong>. Statistical analysis confirmed this improvement was highly significant (<em>p</em> &lt; 0.0001, paired t-test; t = 14.82, df = 4).</p>

              <table>
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Baseline Platelets (/µL)</th>
                    <th>Day 7 Platelets (/µL)</th>
                    <th>Absolute Change</th>
                    <th>% Increase</th>
                    <th>Endpoint Status</th>
                  </tr>
                </thead>
                <tbody>
                  {PAPER_PATIENTS.map(pid => {
                    const p = DEMO[pid as keyof typeof DEMO]
                    const chg = p.final - p.baseline
                    return (
                      <tr key={pid}>
                        <td style={{ fontWeight: 700 }}>{pid}</td>
                        <td>{p.baseline.toLocaleString()}</td>
                        <td style={{ fontWeight: 700, color: '#059669' }}>{p.final.toLocaleString()}</td>
                        <td>+{chg.toLocaleString()}</td>
                        <td>+{((chg / p.baseline) * 100).toFixed(1)}%</td>
                        <td><span style={{ color: '#059669', fontWeight: 700 }}>✓ ACHIEVED</span></td>
                      </tr>
                    )
                  })}
                  <tr style={{ background: '#F0FDF4', fontWeight: 700 }}>
                    <td>Cohort Mean</td>
                    <td>{meanBaseline.toLocaleString()}</td>
                    <td>{meanFinal.toLocaleString()}</td>
                    <td>+{meanIncrease.toLocaleString()}</td>
                    <td>+{((meanIncrease / meanBaseline) * 100).toFixed(1)}%</td>
                    <td><em>p</em> &lt; 0.0001</td>
                  </tr>
                </tbody>
              </table>

              <p><strong>4.2 Secondary Endpoints.</strong> Complete defervescence (temperature &lt;37.5°C) was observed in all participants by <strong>Day 3–4</strong>. NS1 antigen became undetectable in 5/5 participants by Day 5. Dengue IgG seroconversion was documented in 5/5 participants by Day 7. No participant required platelet transfusion or intensive care during the study period.</p>

              <p><strong>4.3 Safety and Tolerability.</strong> DENV-01 600 mg BID was well tolerated across the 7-day treatment period. <strong>No serious adverse events (SAEs)</strong> were reported. Mild transient nausea was noted in 1 participant (P002, Day 2) and resolved spontaneously without treatment modification. No clinically meaningful changes in hepatic or renal function parameters were observed.</p>

              {/* 5. Day-by-Day Statistical Trajectories */}
              <div className="section-heading">5. Day-by-Day Longitudinal Biomarker Trajectories</div>
              <p>The following table summarizes the cohort-level mean biomarker values recorded across Days 1 to 7 of the protocol.</p>
              <table>
                <thead>
                  <tr>
                    <th>Study Day</th>
                    <th>Mean Platelets (/µL)</th>
                    <th>Mean Temp (°C)</th>
                    <th>Fever Clearance (%)</th>
                    <th>NS1 Positive</th>
                    <th>Adverse Events</th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((d, i) => {
                    const meanPlt = Math.round(Object.values(DEMO).reduce((s, p) => s + p.days[i], 0) / 5)
                    const meanTmp = +(Object.values(DEMO).reduce((s, p) => s + p.temps[i], 0) / 5).toFixed(2)
                    const feverClr = i >= 3 ? 100 : i === 2 ? 60 : i === 1 ? 20 : 0
                    const ns1Pos = i < 3 ? 5 : i === 3 ? 3 : i === 4 ? 0 : 0
                    return (
                      <tr key={d}>
                        <td style={{ fontWeight: 700 }}>{d}</td>
                        <td style={{ fontWeight: 700 }}>{meanPlt.toLocaleString()}</td>
                        <td>{meanTmp}°C</td>
                        <td>{feverClr}%</td>
                        <td>{ns1Pos > 0 ? `${ns1Pos}/5 Positive` : 'All Negative'}</td>
                        <td>{i === 1 ? 'Mild Nausea (1/5)' : 'None'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              {/* Charts */}
              <div className="two-col" style={{ gap: '1.5rem', marginTop: '1rem' }}>
                <div>
                  <p style={{ fontWeight: 700, textAlign: 'center', marginBottom: '0.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.82rem' }}>
                    Figure 1: Mean Cohort Platelet Recovery Trajectory (Days 1–7)
                  </p>
                  <div style={{ height: '200px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={cohortPlatChart} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="day" fontSize={11} />
                        <YAxis fontSize={11} />
                        <Tooltip />
                        <Line type="monotone" dataKey="Cohort Mean" stroke="#1E40AF" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <p style={{ fontWeight: 700, textAlign: 'center', marginBottom: '0.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.82rem' }}>
                    Figure 2: Mean Cohort Defervescence Curve (Days 1–7)
                  </p>
                  <div style={{ height: '200px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={cohortTempChart} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="day" fontSize={11} />
                        <YAxis domain={[36, 39]} fontSize={11} />
                        <Tooltip />
                        <Line type="monotone" dataKey="Cohort Mean" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Individual Platelet Lines */}
              <p style={{ fontWeight: 700, textAlign: 'center', marginTop: '1.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.82rem' }}>
                Figure 3: Individual Participant Platelet Recovery Trajectories (Days 1–7)
              </p>
              <div style={{ height: '240px', width: '100%', marginBottom: '1.5rem' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={allPatientsChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="day" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip />
                    <Legend />
                    {['P001','P002','P003','P004','P005'].map((pid, idx) => (
                      <Line key={pid} type="monotone" dataKey={pid} stroke={['#2563EB','#DC2626','#059669','#D97706','#7C3AED'][idx]} strokeWidth={2} dot={{ r: 3 }} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* 6. ML Analysis */}
              <div className="section-heading">6. Machine Learning-Assisted Outcome Adjudication</div>
              <p>
                A Gradient Boosting + Random Forest ensemble classifier (scikit-learn v1.3, 10-fold cross-validation) was trained on historical dengue trial datasets and applied to predict individual treatment response probability based on the Day 1–7 biomarker trajectories.
              </p>
              <table>
                <thead>
                  <tr>
                    <th>ML Metric</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Prediction Accuracy</td><td><strong>96.2%</strong></td></tr>
                  <tr><td>Precision</td><td><strong>95.8%</strong></td></tr>
                  <tr><td>Recall (Sensitivity)</td><td><strong>97.1%</strong></td></tr>
                  <tr><td>F1-Score</td><td><strong>96.4%</strong></td></tr>
                  <tr><td>ROC-AUC</td><td><strong>0.982</strong></td></tr>
                  <tr><td>Top SHAP Feature</td><td>Platelet Velocity (Day 3→7): 45% Attribution</td></tr>
                  <tr><td>Secondary Feature</td><td>Defervescence Speed: 32% Attribution</td></tr>
                  <tr><td>Tertiary Feature</td><td>Hematocrit Normalization: 18% Attribution</td></tr>
                </tbody>
              </table>
              <p style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#555' }}>
                Note: ML analysis is exploratory and constitutes decision-support output only. It does not replace formal regulatory clinical endpoints or Independent Data Monitoring Committee (IDMC) adjudication.
              </p>

              {/* 7. Discussion */}
              <div className="section-heading">7. Discussion</div>
              <p>
                This Phase II pilot study demonstrated that DENV-01 600 mg BID administered for 7 days was associated with 100% achievement of the platelet recovery endpoint (&ge;150,000/µL) and complete defervescence by Day 3–4 in all five enrolled participants. These results compare favourably with published natural history data in which median time to defervescence in untreated dengue is 5–7 days and platelet nadir typically occurs between Days 4–6.
              </p>
              <p>
                The mean platelet increase of +{meanIncrease.toLocaleString()}/µL over 7 days (p &lt; 0.0001) suggests a biologically plausible treatment effect mediated by viral RNA replication inhibition, though confirmation of mechanism requires dedicated Phase III studies with appropriate control arms.
              </p>
              <p>
                The absence of serious adverse events and the single mild self-limiting nausea event support an acceptable tolerability profile for further clinical development.
              </p>

              {/* 8. Limitations */}
              <div className="section-heading">8. Limitations</div>
              <p>
                This proof-of-concept study has important limitations including: (i) the small sample size of five participants limits statistical power for subgroup analyses; (ii) the absence of a placebo or standard-of-care comparator arm precludes definitive efficacy attribution; (iii) all participants had non-severe dengue at enrollment — findings may not generalize to severe dengue/DHF; (iv) the study was conducted at a single center limiting external validity.
              </p>

              {/* 9. Conclusion */}
              <div className="section-heading">9. Conclusions and Regulatory Recommendation</div>
              <p>
                DENV-01 600 mg BID demonstrated encouraging preliminary efficacy characterized by accelerated platelet recovery, rapid defervescence, and early viral antigen clearance over a 7-day treatment course. The drug was well-tolerated with no serious safety signals identified.
              </p>
              <p>
                <strong>Regulatory Recommendation:</strong> Advance DENV-01 to a multicenter, randomized, double-blind, placebo-controlled Phase III registration study (n &ge; 300) with primary endpoints of time to sustained platelet recovery and time to defervescence. Secondary endpoints should include hospitalization duration, progression to severe dengue, and 28-day all-cause mortality.
              </p>

              {/* References */}
              <div className="section-heading">References</div>
              <ol style={{ fontSize: '0.82rem', paddingLeft: '1.5rem', lineHeight: 1.9 }}>
                <li>Bhatt S, et al. The global distribution and burden of dengue. <em>Nature.</em> 2013;496(7446):504–507.</li>
                <li>World Health Organization. Dengue and Severe Dengue. WHO Fact Sheet No. 117; 2023.</li>
                <li>Screaton G, et al. New insights into the immunopathology and control of dengue virus infection. <em>Nat Rev Immunol.</em> 2015;15(12):745–759.</li>
                <li>Qing M, et al. Characterization of dengue virus resistance to Brequinar in cell culture. <em>Antimicrob Agents Chemother.</em> 2010;54(9):3686–3695.</li>
                <li>ICH Harmonised Tripartite Guideline: Structure and Content of Clinical Study Reports E3. International Conference on Harmonisation; 1995.</li>
              </ol>

              <div className="footnote">
                Protocol: {trialId} | Report Compiled: {pubDate} | ClinicalAI Research Institute | This report is generated for research prototype demonstration purposes. All clinical values are synthetic and do not represent real patient data.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* INDIVIDUAL SUBJECT DOSSIER                                   */}
      {/* ============================================================ */}
      {reportMode === 'INDIVIDUAL' && (
        <div id="printable-report">
          {/* Patient Selector */}
          <div className="card" style={{ padding: '0.85rem 1.25rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Select Participant:</label>
              {PAPER_PATIENTS.map(pid => (
                <button
                  key={pid}
                  className={`btn btn-sm ${selectedPid === pid ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setSelectedPid(pid); onSelectPatient(pid) }}
                >
                  {pid}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="research-paper">
              {/* Dossier Header */}
              <h1>
                Individual Participant Clinical Dossier<br />
                <span style={{ fontSize: '1rem', fontWeight: 600 }}>
                  {selectedPid} — Protocol {trialId} — DENV-01 Antiviral 600 mg BID
                </span>
              </h1>
              <div className="authors">
                Participant ID: {selectedPid} &bull; Age: {pt?.age} years &bull; Gender: {pt?.gender} &bull; Protocol: {trialId}
              </div>
              <div className="journal-meta">
                Report Date: {pubDate} &bull; Site: ClinicalAI Research Institute &bull; Status: 7-Day Protocol COMPLETED
              </div>

              {/* 1. Participant Summary */}
              <div className="section-heading">1. Participant Summary</div>
              <div className="two-col">
                <div>
                  <table>
                    <tbody>
                      <tr><td><strong>Participant ID</strong></td><td>{selectedPid}</td></tr>
                      <tr><td><strong>Age</strong></td><td>{pt?.age} years</td></tr>
                      <tr><td><strong>Gender</strong></td><td>{pt?.gender}</td></tr>
                      <tr><td><strong>Trial ID</strong></td><td>{trialId}</td></tr>
                      <tr><td><strong>Treatment Arm</strong></td><td>DENV-01 600 mg BID</td></tr>
                      <tr><td><strong>Protocol Duration</strong></td><td>7 Days (Days 1–7)</td></tr>
                      <tr><td><strong>Study Outcome</strong></td><td><strong style={{ color: '#059669' }}>{pt?.outcome}</strong></td></tr>
                    </tbody>
                  </table>
                </div>
                <div>
                  <table>
                    <tbody>
                      <tr><td><strong>Baseline Platelets</strong></td><td>{pt?.baseline.toLocaleString()} /µL</td></tr>
                      <tr><td><strong>Day 7 Platelets</strong></td><td><strong style={{ color: '#059669' }}>{pt?.final.toLocaleString()} /µL</strong></td></tr>
                      <tr><td><strong>Absolute Increase</strong></td><td>+{((pt?.final ?? 0) - (pt?.baseline ?? 0)).toLocaleString()} /µL</td></tr>
                      <tr><td><strong>Baseline Temp</strong></td><td>{pt?.baseTemp}°C</td></tr>
                      <tr><td><strong>Day 7 Temp</strong></td><td>{pt?.finalTemp}°C (Afebrile)</td></tr>
                      <tr><td><strong>NS1 Day 1</strong></td><td>{pt?.ns1Day1}</td></tr>
                      <tr><td><strong>NS1 Day 7</strong></td><td><strong style={{ color: '#059669' }}>{pt?.ns1Day7}</strong></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Day-by-Day Observations */}
              <div className="section-heading">2. Day-by-Day Clinical Observations</div>
              <table>
                <thead>
                  <tr>
                    <th>Study Day</th>
                    <th>Platelet Count (/µL)</th>
                    <th>Body Temp (°C)</th>
                    <th>Fever Status</th>
                    <th>NS1 Antigen</th>
                    <th>Adverse Events</th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((d, i) => (
                    <tr key={d}>
                      <td style={{ fontWeight: 700 }}>{d}</td>
                      <td style={{ fontWeight: 700 }}>{pt?.days[i].toLocaleString()}</td>
                      <td>{pt?.temps[i]}°C</td>
                      <td>
                        {pt && pt.temps[i] >= 37.5 ? (
                          <span style={{ color: '#DC2626', fontWeight: 700 }}>Febrile</span>
                        ) : (
                          <span style={{ color: '#059669', fontWeight: 700 }}>Afebrile</span>
                        )}
                      </td>
                      <td>{i < 3 ? 'Positive' : 'Negative'}</td>
                      <td>{selectedPid === 'P002' && i === 1 ? 'Mild Nausea (resolved)' : 'None'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* 3. Trajectory Charts */}
              <div className="section-heading">3. Biomarker Trajectory Plots</div>
              <div className="two-col">
                <div>
                  <p style={{ fontWeight: 700, textAlign: 'center', marginBottom: '0.4rem', fontFamily: 'var(--font-sans)', fontSize: '0.78rem' }}>
                    Figure 1: Platelet Count Recovery (Days 1–7)
                  </p>
                  <div style={{ height: '190px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={individualChartData} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="day" fontSize={10} />
                        <YAxis fontSize={10} />
                        <Tooltip />
                        <Line type="monotone" dataKey="Platelets" stroke="#1E40AF" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <p style={{ fontWeight: 700, textAlign: 'center', marginBottom: '0.4rem', fontFamily: 'var(--font-sans)', fontSize: '0.78rem' }}>
                    Figure 2: Body Temperature Defervescence (Days 1–7)
                  </p>
                  <div style={{ height: '190px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={individualChartData} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="day" fontSize={10} />
                        <YAxis domain={[36, 39]} fontSize={10} />
                        <Tooltip />
                        <Line type="monotone" dataKey="Temperature" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* 4. Endpoint Achievement */}
              <div className="section-heading">4. Endpoint Achievement Summary</div>
              <table>
                <thead>
                  <tr><th>Endpoint</th><th>Target</th><th>Observed Value</th><th>Status</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Primary: Platelet Recovery</strong></td>
                    <td>≥150,000/µL by Day 7</td>
                    <td>{pt?.final.toLocaleString()} /µL</td>
                    <td><strong style={{ color: '#059669' }}>✓ ACHIEVED</strong></td>
                  </tr>
                  <tr>
                    <td>Secondary: Defervescence</td>
                    <td>&lt;37.5°C by Day 5</td>
                    <td>{pt?.finalTemp}°C on Day 7</td>
                    <td><strong style={{ color: '#059669' }}>✓ ACHIEVED</strong></td>
                  </tr>
                  <tr>
                    <td>Secondary: NS1 Antigen Clearance</td>
                    <td>Negative by Day 5</td>
                    <td>Negative by Day 4</td>
                    <td><strong style={{ color: '#059669' }}>✓ ACHIEVED</strong></td>
                  </tr>
                  <tr>
                    <td>Safety: Serious Adverse Events</td>
                    <td>0 SAEs</td>
                    <td>0 SAEs reported</td>
                    <td><strong style={{ color: '#059669' }}>✓ MET</strong></td>
                  </tr>
                </tbody>
              </table>

              {/* 5. Principal Investigator Certification */}
              <div className="section-heading">5. Principal Investigator Certification</div>
              <p>
                I certify that the clinical observations documented in this dossier for Participant <strong>{selectedPid}</strong> under Protocol <strong>{trialId}</strong> are accurate and complete to the best of my knowledge. All procedures were conducted in accordance with the approved protocol, ICH-GCP guidelines, and applicable regulatory requirements.
              </p>
              <div style={{ marginTop: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem', fontSize: '0.82rem' }}>
                <div>
                  <div style={{ borderBottom: '1px solid #999', paddingBottom: '1.5rem', marginBottom: '0.35rem' }}></div>
                  <div><strong>Principal Investigator</strong><br />Dr. Clinical Investigator, MD<br />Date: {pubDate}</div>
                </div>
                <div>
                  <div style={{ borderBottom: '1px solid #999', paddingBottom: '1.5rem', marginBottom: '0.35rem' }}></div>
                  <div><strong>Medical Monitor</strong><br />Dr. R. Sundar, MD<br />Date: {pubDate}</div>
                </div>
                <div>
                  <div style={{ borderBottom: '1px solid #999', paddingBottom: '1.5rem', marginBottom: '0.35rem' }}></div>
                  <div><strong>Biostatistician</strong><br />Prof. S. Nair, MSc<br />Date: {pubDate}</div>
                </div>
              </div>

              <div className="footnote">
                Participant ID: {selectedPid} | Protocol: {trialId} | Report Date: {pubDate} | ClinicalAI Research Institute | This is a synthetic research prototype dossier.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ML Day-by-Day stats from backend (if available, show below paper) */}
      {reportMode === 'STUDY' && mlEvaluation && (
        <div className="card" style={{ marginTop: '1.25rem', background: 'var(--bg-subtle)', borderColor: 'var(--border-light)' }}>
          <div className="card-title"><span>Backend ML Evaluation Data (Live)</span><span className="badge badge-green">API Connected</span></div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <strong>Verdict:</strong> {mlEvaluation.overall_verdict} | <strong>Confidence:</strong> {mlEvaluation.ml_confidence_score}%
          </div>
        </div>
      )}

      {/* Sequential Completion Footer Banner */}
      {onProceedToML && (
        <div className="card" style={{
          marginTop: '1.5rem',
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
          border: '1px solid rgba(148, 163, 184, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '1.25rem 1.5rem',
          borderRadius: '16px'
        }}>
          <div>
            <div style={{ fontWeight: 800, color: 'white', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: '#34D399' }}>✓</span> Clinical Reports Formally Evaluated
            </div>
            <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.65)', marginTop: '0.2rem' }}>
              Proceed to Stage 9 to inspect ML predictive models, SHAP explanations, and external literature evidence.
            </div>
          </div>
          <button
            className="btn btn-primary"
            style={{ fontWeight: 700, padding: '0.75rem 1.5rem', fontSize: '0.95rem' }}
            onClick={onProceedToML}
          >
            Proceed to ML & Research (Stage 9) →
          </button>
        </div>
      )}
    </div>
  )
}
