// frontend/src/types/ml.ts
// Types for experimental ML outcome analytics

export interface SHAPFeature {
  feature: string
  value: unknown
  shap_value: number
  direction: 'increases_risk' | 'reduces_risk'
}

export interface MLPrediction {
  analytics_type: string
  model_name: string
  prediction: 0 | 1
  probability: number
  disclaimer: string
  explanation_estimate?: string
  top_features: SHAPFeature[]
  error?: string
}

// frontend/src/types/research.ts
export interface RAGResult {
  text: string
  score: number
  source: string
  trial_id?: string
  section?: string
  criterion_id?: string
  chunk_id?: number
  url?: string
  retrieval_method?: string
}

export interface RAGResponse {
  query: string
  answer: string
  answer_type: string
  disclaimer: string
  results: RAGResult[]
  total_retrieved: number
  trial_id?: string
}

// frontend/src/types/enrollment.ts
export interface Enrollment {
  enrollment_id: string
  trial_id: string
  patient_id: string
  status: 'ENROLLED' | 'ACTIVE' | 'WITHDRAWN' | 'COMPLETED'
  enrolled_at?: string
  completed_at?: string
  notes?: string
}

// frontend/src/types/api.ts — Generic API wrappers
export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ApiError {
  error: {
    code: string
    message: string
    request_id?: string
    field?: string
  }
}

export class ApiCallError extends Error {
  constructor(
    public code: string,
    message: string,
    public request_id?: string,
    public status?: number,
  ) {
    super(message)
    this.name = 'ApiCallError'
  }
}
