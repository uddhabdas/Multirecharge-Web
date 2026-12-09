import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import * as authApi from '../api/auth'
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUserJson,
  getSuperAdminTenantId,
  setStoredAuth,
} from '../api/client'
import type { AuthUser, LoginResponse } from '../types/api'

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  quickLogin: () => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toUser(resp: LoginResponse): AuthUser {
  return {
    userId: resp.userId,
    username: resp.username,
    fullName: resp.fullName,
    role: resp.role,
    tenantId: resp.tenantId,
    tenantName: resp.tenantName,
    permissions: resp.permissions,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = getStoredUserJson()
    if (!raw) return null
    try {
      return JSON.parse(raw) as AuthUser
    } catch {
      return null
    }
  })

  const login = useCallback(async (username: string, password: string) => {
    const resp = await authApi.login(username, password)
    if (resp.role !== 'SUPER_ADMIN') {
      throw new Error('Only Super Admin accounts can access this portal')
    }
    const nextUser = toUser(resp)
    setStoredAuth(resp.accessToken, JSON.stringify(nextUser))
    setToken(resp.accessToken)
    setUser(nextUser)
  }, [])

  const quickLogin = useCallback(() => {
    const demoUser: AuthUser = {
      userId: 'demo-super-admin',
      username: 'superadmin',
      fullName: 'Demo Super Admin',
      role: 'SUPER_ADMIN',
      tenantId: getSuperAdminTenantId(),
      tenantName: 'NextGen Platform',
      permissions: ['*'],
    }
    const demoToken = 'demo-super-admin-token'
    setStoredAuth(demoToken, JSON.stringify(demoUser))
    setToken(demoToken)
    setUser(demoUser)
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    clearStoredAuth()
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      login,
      quickLogin,
      logout,
    }),
    [user, token, login, quickLogin, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
