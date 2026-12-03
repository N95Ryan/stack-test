// Client HTTP minimal vers l'API Laravel Go.
// En dev, BASE est vide et Vite relaie /api. En prod, VITE_API_URL pointe vers l'API.
const BASE = import.meta.env.VITE_API_URL ?? ''

// Format des erreurs 422 renvoyées par web.Fail(err) après r.Validate.
export type ValidationErrors = Record<string, string[]>

export class ApiError extends Error {
  readonly status: number
  readonly errors: ValidationErrors

  constructor(status: number, message: string, errors: ValidationErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })

  if (res.status === 204) return undefined as T

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    throw new ApiError(res.status, data?.message ?? res.statusText, data?.errors)
  }

  return data as T
}
