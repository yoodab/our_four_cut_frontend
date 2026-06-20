import React, { createContext, useContext, useMemo, useState } from 'react'

type AuthState = {
  token: string | null
  username: string | null
  role: string | null
}

type AuthContextValue = AuthState & {
  isAuthenticated: boolean
  setAuth: (next: AuthState) => void
  logout: () => void
}

const STORAGE_KEY = 'our_four_cut_auth'

function isTokenUsable(token: string | null | undefined) {
  if (!token) return false

  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false

    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const payload = JSON.parse(atob(padded)) as { exp?: number }

    // exp가 있으면 만료 여부를 확인하고,
    // exp가 없는 구버전 토큰이면 형식만 정상일 때 우선 통과시킨다.
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 > Date.now()
    }

    return true
  } catch {
    return false
  }
}

function readStoredAuth(): AuthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { token: null, username: null, role: null }
    const parsed = JSON.parse(raw) as AuthState
    if (!isTokenUsable(parsed.token)) {
      return { token: null, username: null, role: null }
    }
    return parsed
  } catch {
    return { token: null, username: null, role: null }
  }
}

function writeStoredAuth(state: AuthState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>(() => readStoredAuth())

  const setAuth = (next: AuthState) => {
    setAuthState(next)
    writeStoredAuth(next)
  }

  const logout = () => {
    setAuth({ token: null, username: null, role: null })
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      ...auth,
      isAuthenticated: Boolean(auth.token),
      setAuth,
      logout,
    }),
    [auth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
