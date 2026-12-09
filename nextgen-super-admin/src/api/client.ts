import type { ApiResponse } from '../types/api'
import { resolveApiBaseUrl } from '../native/platform'
import { getDemoResponse } from './demoMock'

const API_BASE = resolveApiBaseUrl()
const TENANT_ID =
  import.meta.env.VITE_SUPER_ADMIN_TENANT_ID || 'nextgen-super-admin'

const TOKEN_KEY = 'ng_sa_token'
const USER_KEY = 'ng_sa_user'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredAuth(token: string, userJson: string) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, userJson)
}

export function getStoredUserJson(): string | null {
  return localStorage.getItem(USER_KEY)
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getSuperAdminTenantId() {
  return TENANT_ID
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
): Promise<T> {
  const headers = new Headers(options.headers || {})
  headers.set('Content-Type', 'application/json')
  headers.set('X-Tenant-Id', TENANT_ID)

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
