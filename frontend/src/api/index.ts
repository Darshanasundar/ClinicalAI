// frontend/src/api/trials.ts
import { apiClient } from './client'
import type { Trial, TrialSummary } from '../types/trial'

export const trialsApi = {
  list: (): Promise<TrialSummary[]> =>
    apiClient.get<TrialSummary[]>('/api/trials'),

  get: (trialId: string): Promise<Trial> =>
    apiClient.get<Trial>(`/api/trials/${trialId}`),

  fetchFromGov: (nctId: string): Promise<Trial> =>
    apiClient.post<Trial>(`/api/trials/fetch/${nctId}`, {}),
}

// frontend/src/api/matching.ts
import type { MatchingRequest, MatchingResult } from '../types/matching'

export const matchingApi = {
  run: (req: MatchingRequest): Promise<MatchingResult> =>
    apiClient.post<MatchingResult>('/api/matching/run', req),

  listRuns: (trialId?: string, page = 1, pageSize = 20) => {
    const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
    if (trialId) params.set('trial_id', trialId)
    return apiClient.get(`/api/matching/runs?${params}`)
  },

  getRun: (runId: string, page = 1, pageSize = 20) =>
    apiClient.get(`/api/matching/runs/${runId}?page=${page}&page_size=${pageSize}`),
}

// frontend/src/api/research.ts
import type { RAGResponse } from '../types/index'

export const researchApi = {
  query: (query: string, trialId?: string): Promise<RAGResponse> =>
    apiClient.post<RAGResponse>('/api/research/query', { query, trial_id: trialId }),
}

// frontend/src/api/health.ts
export const healthApi = {
  check: () => apiClient.get<{ status: string; version: string }>('/health'),
  ready: () => apiClient.get<{ status: string; checks: Record<string, string> }>('/ready'),
}
