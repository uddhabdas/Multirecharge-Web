import type { ApiResponse } from '../types/api'
import { resolveApiBaseUrl } from '../native/platform'
import { getDemoResponse } from './demoMock'

const API_BASE = resolveApiBaseUrl()
const DEFAULT_TENANT = import.meta.env.VITE_DEFAULT_TENANT_ID || 'demo-tenant'

const TOKEN_KEY = 'ng_portal_token'
const USER_KEY = 'ng_portal_user'
const TENANT_KEY = 'ng_portal_tenant'

export function getActiveTenantId(): string {
  const params = new URLSearchParams(window.location.search)
  const fromQuery = params.get('tenant')
  if (fromQuery && fromQuery.trim()) {
    localStorage.setItem(TENANT_KEY, fromQuery.trim())
    return fromQuery.trim()
  }
  return localStorage.getItem(TENANT_KEY) || DEFAULT_TENANT
}

export function setActiveTenantId(tenantId: string) {
  localStorage.setItem(TENANT_KEY, tenantId.trim() || DEFAULT_TENANT)
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUserJson(): string | null {
  return localStorage.getItem(USER_KEY)
}

export function setStoredAuth(token: string, userJson: string) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, userJson)
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export class ApiError extends Error {
  status: number
  errorCode?: string | null

  constructor(message: string, status: number, errorCode?: string | null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errorCode = errorCode
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  tenantOverride?: string,
): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  headers.set('X-Tenant-Id', tenantOverride || getActiveTenantId())

  const token = getStoredToken()
  if (token?.startsWith('demo-')) {
    return getDemoResponse<T>(path, options)
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  let body: ApiResponse<T> | null = null
  try {
    body = (await res.json()) as ApiResponse<T>
  } catch {
    body = null
  }

  if (!res.ok || !body?.success) {
    throw new ApiError(
      body?.message || `Request failed (${res.status})`,
      res.status,
      body?.errorCode,
    )
  }

  return body.data
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
