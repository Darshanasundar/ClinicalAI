// frontend/src/types/trial.ts
// Shared TypeScript types for clinical trial data

export interface Intervention {
  name: string
  type: string
  mechanism?: string
  doses?: string[]
  frequency?: string
}

export interface EligibilityText {
  inclusion: string[]
  exclusion: string[]
}

export interface StudyDesign {
  allocation?: string
  intervention_model?: string
  primary_purpose?: string
  masking?: string
  enrollment?: number
}

export interface Outcomes {
  primary: string[]
  secondary: string[]
}

export interface StructuredCriterion {
  criterion_id: string
  type: 'inclusion' | 'exclusion'
  field: string
  operator: string
  value?: unknown
  unit?: string
  description: string
  required: boolean
  source?: string
  source_url?: string
  section?: string
  retrieved_at?: string
}

export interface TrialSummary {
  trial_id: string
  title?: string
  condition: string
  disease?: string
  phase?: string
  status?: string
  intervention?: string
  criteria_count: number
  enrollment_target?: number
}

export interface Trial {
  trial_id: string
  title?: string
  condition: string
  phase?: string
  status?: string
  brief_summary?: string
  intervention: Intervention
  eligibility: EligibilityText
  structured_criteria: StructuredCriterion[]
  outcomes: Outcomes
  study_design: StudyDesign
  timeframes: string[]
  criteria_version?: string
  source_date?: string
  source_url?: string
}
