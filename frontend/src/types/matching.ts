// frontend/src/types/matching.ts
// Shared TypeScript types for patient matching

export interface MatchingRequest {
  trial_id: string
  disease?: string
  weights?: Record<string, number>
  filters?: Record<string, unknown>
  page?: number
  page_size?: number
}

export interface CriterionResult {
  criterion_id: string
  type: 'inclusion' | 'exclusion'
  field: string
  description: string
  operator: string
  status: 'PASS' | 'FAIL' | 'UNKNOWN'
  patient_value?: unknown
  expected_value?: unknown
  evidence?: string
  required: boolean
  source?: string
  source_url?: string
  section?: string
}

export interface Demographics {
  age?: number
  gender?: string
  location?: string
}

export interface CriteriaSummary {
  total: number
  passed: number
  failed: number
  unknown: number
}

export type EligibilityStatus = 'POTENTIALLY_ELIGIBLE' | 'NEEDS_REVIEW' | 'INELIGIBLE'

export interface MatchCandidate {
  patient_id: string
  trial_id: string
  eligibility_status: EligibilityStatus
  compatibility_score: number   // 0–100 rule fulfillment score
  match_score: number           // alias for backward compat
  score_label: string           // always "Eligibility Compatibility Score"
  passed: number
  failed: number
  unknown: number
  manual_review: number
  reasons: string[]
  criteria_detail: CriterionResult[]
  criteria_summary?: CriteriaSummary
  demographics: Demographics
  clinical_metrics: Record<string, unknown>
  engine_version?: string
  criteria_version?: string
  evaluated_at?: string
}

export interface CohortSummary {
  total_patients_analyzed: number
  potentially_eligible_count: number
  needs_review_count: number
  ineligible_count: number
  eligible_count: number
}

export interface MatchingResult {
  run_id?: string
  trial_id: string
  disease: string
  score_label: string
  cohort_summary: CohortSummary
  total_patients_analyzed: number
  potentially_eligible_count: number
  eligible_count: number
  needs_review_count: number
  ineligible_count: number
  best_patient_id?: string
  compatibility_score?: number
  match_score?: number
  status?: string
  candidates: MatchCandidate[]
  engine_version?: string
  criteria_version?: string
}

/** Canonical status display helpers */
export function statusLabel(status: EligibilityStatus | string): string {
  switch (status) {
    case 'POTENTIALLY_ELIGIBLE': return 'Potentially Eligible'
    case 'NEEDS_REVIEW': return 'Needs Review'
    case 'INELIGIBLE': return 'Ineligible'
    default: return status
  }
}

export function statusBadgeClass(status: EligibilityStatus | string): string {
  switch (status) {
    case 'POTENTIALLY_ELIGIBLE': return 'badge-green'
    case 'NEEDS_REVIEW': return 'badge-amber'
    case 'INELIGIBLE': return 'badge-red'
    default: return 'badge-red'
  }
}

export function statusIcon(status: EligibilityStatus | string): string {
  switch (status) {
    case 'POTENTIALLY_ELIGIBLE': return '✓'
    case 'NEEDS_REVIEW': return '?'
    case 'INELIGIBLE': return '✗'
    default: return '✗'
  }
}
