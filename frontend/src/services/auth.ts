import { apiRequest } from './http'
import type { AuthResponse, LoginInput, RegisterInput, User } from '../types/auth'

export { ValidationError } from './http'

const TOKEN_KEY = 'auth_token'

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

export function login(input: LoginInput): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', { method: 'POST', body: input })
}

export function register(input: RegisterInput): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', { method: 'POST', body: input })
}

export function logout(token: string): Promise<void> {
  return apiRequest<void>('/api/auth/logout', { method: 'POST', token })
}

export async function getCurrentUser(token: string, signal?: AbortSignal): Promise<User> {
  return (await apiRequest<{ data: User }>('/api/auth/user', { token, signal })).data
}
