import { createContext } from 'react'
import type { LoginInput, RegisterInput, User } from '../types/auth'

export interface AuthContextValue {
  /** The Bearer token of the signed-in user, or null. */
  token: string | null
  /** The signed-in user, or null. */
  user: User | null
  /** True while a saved login is being checked on page load. */
  checking: boolean
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
