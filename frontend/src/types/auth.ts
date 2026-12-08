export interface User {
  id: number
  email: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  password_confirmation: string
}

/** Field errors keyed by field name, as Laravel returns them. */
export type FieldErrors = Partial<Record<string, string[]>>
