import { API_BASE_URL } from './api'
import type { AuthResponse, FieldErrors, LoginInput, RegisterInput, User } from '../types/auth'

const TOKEN_KEY = 'auth_token'

/** The server rejected the input; `errors` says which fields and why. */
export class ValidationError extends Error {
  readonly errors: FieldErrors

  constructor(message: string, errors: FieldErrors) {
    super(message)
    this.name = 'ValidationError'
    this.errors = errors
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function storeToken(token: string | null): void {
  if (token === null) {
    localStorage.removeItem(TOKEN_KEY)
  } else {
    localStorage.setItem(TOKEN_KEY, token)
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })

  if (response.status === 422) {
    const body = (await response.json()) as { message?: string; errors?: FieldErrors }
    throw new ValidationError(body.message ?? 'Please check the form.', body.errors ?? {})
  }

  if (response.status === 429) {
    throw new Error('Too many attempts. Please wait a minute and try again.')
  }

  if (!response.ok) {
    throw new Error(`Request failed with HTTP ${response.status}`)
  }

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

export function login(input: LoginInput): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(input) })
}

export function register(input: RegisterInput): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(input) })
}

export function logout(token: string): Promise<void> {
  return request<void>('/api/auth/logout', { method: 'POST' }, token)
}

export async function getCurrentUser(token: string, signal?: AbortSignal): Promise<User> {
  return (await request<{ data: User }>('/api/auth/user', { signal }, token)).data
}
