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
  login: (username: string, password: string, tenantId: string) => Promise<void>
  quickLogin: (role?: 'RETAILER' | 'DISTRIBUTOR', tenantId?: string) => void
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
    retailerId: resp.retailerId,
    distributorId: resp.distributorId,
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

  const login = useCallback(async (username: string, password: string, tenantId: string) => {
    const resp = await portalApi.login(username, password, tenantId)
    if (resp.role === 'SUPER_ADMIN') {
      throw new Error('Super Admin should sign in via the Super Admin Console')
    }
    setActiveTenantId(resp.tenantId)
    const nextUser = toUser(resp)
    setStoredAuth(resp.accessToken, JSON.stringify(nextUser))
    setToken(resp.accessToken)
    setUser(nextUser)
    if (resp.role === 'RETAILER' || resp.role === 'DISTRIBUTOR') {
      void initPushNotifications()
    }
  }, [])

  const quickLogin = useCallback(
    (role: 'RETAILER' | 'DISTRIBUTOR' = 'RETAILER', tenantId = 'demo-tenant') => {
      const normalizedTenant = tenantId.trim() || 'demo-tenant'
      const isDistributor = role === 'DISTRIBUTOR'
      const demoUser: AuthUser = {
        userId: isDistributor ? 'demo-distributor' : 'demo-retailer',
        username: isDistributor ? 'distributor' : 'retailer',
        fullName: isDistributor ? 'Demo Distributor' : 'Demo Retailer',
        role,
        tenantId: normalizedTenant,
        tenantName: 'DemoPay',
        retailerId: isDistributor ? null : 'demo-retailer-1',
        distributorId: isDistributor ? 'demo-distributor-1' : null,
      }
      const demoToken = `demo-${role.toLowerCase()}-token`
      setActiveTenantId(normalizedTenant)
      setStoredAuth(demoToken, JSON.stringify(demoUser))
      setToken(demoToken)
      setUser(demoUser)
    },
    [],
  )

  const logout = useCallback(async () => {
    await cleanupPushNotifications()
    await portalApi.logout()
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
