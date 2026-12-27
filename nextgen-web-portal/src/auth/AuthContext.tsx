import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUserJson,
  setActiveTenantId,
  setStoredAuth,
} from '../api/client'
import * as portalApi from '../api/portal'
import {
  cleanupPushNotifications,
  initPushNotifications,
} from '../native/pushNotifications'
import type { AuthUser, LoginResponse } from '../types/api'

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  login: (username: string, password: string, tenantId?: string) => Promise<AuthUser>
  logout: () => Promise<void>
  clearForcedResets: (field: 'password' | 'tpin' | 'both') => void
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
    retailerId: resp.retailerId,
    distributorId: resp.distributorId,
    mustChangePassword: Boolean(resp.mustChangePassword),
    mustChangeTpin: Boolean(resp.mustChangeTpin),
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

  const login = useCallback(async (username: string, password: string, tenantId?: string) => {
    const resp = await portalApi.login(username, password, tenantId)
    if (resp.role === 'SUPER_ADMIN') {
      throw new Error('Super Admin should sign in via the Super Admin Console')
    }
    setActiveTenantId(resp.tenantId)
    const nextUser = toUser(resp)
    setStoredAuth(resp.accessToken, JSON.stringify(nextUser))
    setToken(resp.accessToken)
    setUser(nextUser)
    if (resp.role === 'RETAILER' || resp.role === 'DISTRIBUTOR' || resp.role === 'ADMIN') {
      void initPushNotifications()
    }
    return nextUser
  }, [])

  const logout = useCallback(async () => {
    await cleanupPushNotifications()
    await portalApi.logout()
    clearStoredAuth()
    setActiveTenantId('')
    setToken(null)
    setUser(null)
  }, [])

  const clearForcedResets = useCallback(
    (field: 'password' | 'tpin' | 'both') => {
      setUser((prev) => {
        if (!prev || !token) return prev
        const next: AuthUser = {
          ...prev,
          mustChangePassword: field === 'password' || field === 'both' ? false : prev.mustChangePassword,
          mustChangeTpin: field === 'tpin' || field === 'both' ? false : prev.mustChangeTpin,
        }
        setStoredAuth(token, JSON.stringify(next))
        return next
      })
    },
    [token],
  )

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      clearForcedResets,
    }),
    [user, token, login, logout, clearForcedResets],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
