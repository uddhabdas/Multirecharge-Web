import { apiRequest, getSuperAdminTenantId } from './client'
import type { LoginRequest, LoginResponse } from '../types/api'

export async function login(username: string, password: string) {
  const payload: LoginRequest = {
    username,
    password,
    tenantId: getSuperAdminTenantId(),
  }
  return apiRequest<LoginResponse>('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function logout() {
  try {
    await apiRequest<null>('/v1/auth/logout', { method: 'POST' })
  } catch {
    // clear local session even if API is down
  }
}

export async function fetchMe() {
  return apiRequest<Record<string, unknown>>('/v1/auth/me')
}

export async function fetchHealth() {
  return apiRequest<Record<string, unknown>>('/v1/public/health')
}
