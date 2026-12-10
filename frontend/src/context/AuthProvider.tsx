import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../services/auth'
import type { LoginInput, RegisterInput, User } from '../types/auth'
import { AuthContext, type AuthContextValue } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => authApi.getStoredToken())
  const [user, setUser] = useState<User | null>(null)
  // A saved token is only trusted once the server confirms it.
  const [checkedToken, setCheckedToken] = useState<string | null>(null)

  useEffect(() => {
    if (token === null) return

    const controller = new AbortController()

    authApi
      .getCurrentUser(token, controller.signal)
      .then(setUser)
      .catch(() => {
        if (controller.signal.aborted) return
        // Expired or revoked: forget it.
        authApi.storeToken(null)
        setToken(null)
        setUser(null)
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckedToken(token)
      })

    return () => controller.abort()
  }, [token])

  const signIn = useCallback((response: { token: string; user: User }) => {
    authApi.storeToken(response.token)
    setUser(response.user)
    setCheckedToken(response.token)
    setToken(response.token)
  }, [])

  const login = useCallback(async (input: LoginInput) => signIn(await authApi.login(input)), [signIn])
  const register = useCallback(async (input: RegisterInput) => signIn(await authApi.register(input)), [signIn])

  const logout = useCallback(async () => {
    const current = token
    authApi.storeToken(null)
    setToken(null)
    setUser(null)

    if (current) {
      // Revoke it on the server too; the user is logged out locally either way.
      await authApi.logout(current).catch(() => undefined)
    }
  }, [token])

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user: token === null ? null : user,
      checking: token !== null && checkedToken !== token,
      login,
      register,
      logout,
    }),
    [token, user, checkedToken, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
