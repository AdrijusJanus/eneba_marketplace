import { API_BASE_URL } from './api'
import type { FieldErrors } from '../types/auth'

/** The server rejected the input; `errors` says which fields and why. */
export class ValidationError extends Error {
  readonly errors: FieldErrors

  constructor(message: string, errors: FieldErrors) {
    super(message)
    this.name = 'ValidationError'
    this.errors = errors
  }

  /** The first message, for forms that show a single error. */
  firstMessage(): string {
    const first = Object.values(this.errors).find((messages) => messages && messages.length > 0)
    return first?.[0] ?? this.message
  }
}

/** The request needs a login (no token, or it expired). */
export class UnauthorizedError extends Error {
  constructor() {
    super('Please log in.')
    this.name = 'UnauthorizedError'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
  /** This browser's guest cart token (cart requests only). */
  cartToken?: string
  signal?: AbortSignal
}

export async function apiRequest<T>(path: string, { method = 'GET', body, token, cartToken, signal }: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (cartToken) headers.set('X-Cart-Token', cartToken)

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (response.status === 422) {
    const data = (await response.json()) as { message?: string; errors?: FieldErrors }
    throw new ValidationError(data.message ?? 'Please check the form.', data.errors ?? {})
  }

  if (response.status === 429) {
    throw new Error('Too many attempts. Please wait a minute and try again.')
  }

  if (!response.ok) {
    throw new Error(`Request failed with HTTP ${response.status}`)
  }

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}
