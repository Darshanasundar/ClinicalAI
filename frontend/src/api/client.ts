// frontend/src/api/client.ts
// Centralized API HTTP client with error handling and request ID propagation

import { ApiCallError } from '../types/index'

const BASE_URL = ''  // Same origin — Vite proxy forwards /api/* to backend

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${BASE_URL}${path}`

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  const res = await fetch(url, { ...options, headers })

  const requestId = res.headers.get('X-Request-ID') ?? undefined

  if (!res.ok) {
    let errorCode = `HTTP_${res.status}`
    let errorMessage = `Request failed with status ${res.status}`

    try {
      const body = await res.json()
      if (body?.error) {
        errorCode = body.error.code ?? errorCode
        errorMessage = body.error.message ?? errorMessage
      }
    } catch {
      // Use defaults
    }

    throw new ApiCallError(errorCode, errorMessage, requestId, res.status)
  }

  return res.json() as Promise<T>
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
