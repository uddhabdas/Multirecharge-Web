import {
  apiRequest,
  getStoredToken,
  getSuperAdminTenantId,
} from './client'
import { resolveApiBaseUrl } from '../native/platform'
import type {
  AdapterInfo,
  AdminDashboard,
  AuditLogItem,
  CommissionProfile,
  CommissionRule,
  CreateTenantPayload,
  CreateUserPayload,
  FundRequestItem,
  FundRequestStatus,
  KycDocumentItem,
  KycStatus,
  NoticeItem,
  NoticePayload,
  PageResponse,
  ProviderConfigItem,
  ReportSummary,
  Role,
  ServiceConfigItem,
  SubscriptionPlan,
  SubscriptionStatus,
  SupportTicketItem,
  TenantStatus,
  TenantSummary,
  TenantTree,
  TicketStatus,
  TransactionItem,
  UserStatus,
  UserSummary,
  UsernameAvailability,
} from '../types/api'

const API_BASE = resolveApiBaseUrl()

export function fetchAdminDashboard() {
  return apiRequest<AdminDashboard>('/v1/dashboard/admin')
}

export function listTenants(status?: TenantStatus) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return apiRequest<TenantSummary[]>(`/v1/tenants${qs}`)
}

export function getTenantTree(tenantId: string) {
  return apiRequest<TenantTree>(`/v1/tenants/${encodeURIComponent(tenantId)}/tree`)
}

export function createTenant(payload: CreateTenantPayload) {
  return apiRequest<TenantSummary>('/v1/tenants', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateTenantStatus(tenantId: string, status: TenantStatus) {
  return apiRequest<TenantSummary>(`/v1/tenants/${encodeURIComponent(tenantId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function updateTenantSubscription(
  tenantId: string,
  payload: {
    plan: SubscriptionPlan
    status: SubscriptionStatus
    monthlyFee?: number
  },
) {
  return apiRequest<TenantSummary>(
    `/v1/tenants/${encodeURIComponent(tenantId)}/subscription`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function listUsers(params: {
  tenantId?: string
  role?: Role | ''
  status?: UserStatus | ''
  search?: string
  page?: number
  size?: number
}) {
  const q = new URLSearchParams()
  if (params.tenantId) q.set('tenantId', params.tenantId)
  if (params.role) q.set('role', params.role)
  if (params.status) q.set('status', params.status)
  if (params.search) q.set('search', params.search)
  q.set('page', String(params.page ?? 0))
  q.set('size', String(params.size ?? 25))
  return apiRequest<PageResponse<UserSummary>>(`/v1/users?${q.toString()}`)
}

export function checkUsernameAvailability(params: {
  prefix: string
  tenantId?: string
  fullName?: string
}) {
  const q = new URLSearchParams({ prefix: params.prefix })
  if (params.tenantId) q.set('tenantId', params.tenantId)
  if (params.fullName?.trim()) q.set('fullName', params.fullName.trim())
  return apiRequest<UsernameAvailability>(`/v1/users/username-availability?${q.toString()}`)
}

export function createUser(payload: CreateUserPayload) {
  return apiRequest<UserSummary>('/v1/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateUserStatus(userId: string, status: UserStatus) {
  return apiRequest<UserSummary>(`/v1/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function resetUserPassword(userId: string, newPassword: string) {
  return apiRequest<void>(`/v1/users/${userId}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  })
}

export function adminTopupWallet(payload: {
  tenantId: string
  ownerType: 'RETAILER' | 'DISTRIBUTOR' | 'USER'
  ownerId: string
  amount: number
  narration?: string
  referenceNumber?: string
  tpin?: string
  otp?: string
}) {
  return apiRequest<Record<string, unknown>>('/v1/wallets/topup', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listAdapters() {
  return apiRequest<AdapterInfo[]>('/v1/providers/adapters')
}

export function listProviders(tenantId?: string) {
  const qs = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ''
  return apiRequest<ProviderConfigItem[]>(`/v1/providers${qs}`)
}

export function upsertProvider(payload: {
  id?: string
  tenantId: string
  providerCode: string
  displayName: string
  description?: string
  providerType: string
  enabled: boolean
  priority: number
  supportedServices: string[]
  credentials?: Record<string, string>
  config?: Record<string, unknown>
}) {
  return apiRequest<ProviderConfigItem>('/v1/providers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function toggleProvider(id: string, tenantId: string, enabled: boolean) {
  return apiRequest<ProviderConfigItem>(
    `/v1/providers/${encodeURIComponent(id)}/toggle?tenantId=${encodeURIComponent(tenantId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    },
  )
}

export function loadProviderFund(
  id: string,
  payload: { tenantId: string; amount: number; bankReference?: string; tpin?: string; otp?: string },
) {
  return apiRequest<ProviderConfigItem>(`/v1/providers/${encodeURIComponent(id)}/load-fund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function resetProviderHealth(id: string, tenantId: string) {
  return apiRequest<ProviderConfigItem>(
    `/v1/providers/${encodeURIComponent(id)}/reset-health?tenantId=${encodeURIComponent(tenantId)}`,
    { method: 'POST' },
  )
}

export function refreshOperatorPlans(payload: {
  tenantId: string
  operatorId: string
  transactionType: string
  allCircles?: boolean
}) {
  return apiRequest<{
    tenantId: string
    operatorId: string
    transactionType: string
    circlesRefreshed: number
    plansLoaded: number
  }>('/v1/catalog/refresh-plans', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listServiceConfigs(tenantId?: string) {
  const qs = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ''
  return apiRequest<ServiceConfigItem[]>(`/v1/providers/services${qs}`)
}

export function updateServiceConfig(
  serviceModule: string,
  payload: Partial<ServiceConfigItem> & { tenantId: string },
) {
  return apiRequest<ServiceConfigItem>(
    `/v1/providers/services/${encodeURIComponent(serviceModule)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function listCommissionProfiles(tenantId?: string) {
  const qs = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ''
  return apiRequest<CommissionProfile[]>(`/v1/commission/profiles${qs}`)
}

export function createCommissionProfile(payload: {
  tenantId: string
  name: string
  description?: string
  profileType?: string
  rules: CommissionRule[]
  isDefault: boolean
  tpin?: string
  otp?: string
}) {
  return apiRequest<CommissionProfile>('/v1/commission/profiles', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateCommissionProfile(
  id: string,
  payload: {
    name: string
    description?: string
    profileType?: string
    rules: CommissionRule[]
    isDefault: boolean
    tpin?: string
    otp?: string
  },
) {
  return apiRequest<CommissionProfile>(`/v1/commission/profiles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteCommissionProfile(id: string, tpin?: string, otp?: string) {
  const q = new URLSearchParams()
  if (tpin) q.set('tpin', tpin)
  if (otp) q.set('otp', otp)
  const qs = q.toString() ? `?${q.toString()}` : ''
  return apiRequest<void>(`/v1/commission/profiles/${id}${qs}`, {
    method: 'DELETE',
  })
}

export function listFundRequests(status?: FundRequestStatus | '', page = 0) {
  const q = new URLSearchParams({ page: String(page), size: '25' })
  if (status) q.set('status', status)
  return apiRequest<PageResponse<FundRequestItem>>(`/v1/fund-requests?${q.toString()}`)
}

export function approveFundRequest(
  id: string,
  payload: { notes?: string; tpin?: string; otp?: string } = {},
) {
  return apiRequest<FundRequestItem>(`/v1/fund-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({
      notes: payload.notes || 'Approved by Super Admin',
      tpin: payload.tpin,
      otp: payload.otp,
    }),
  })
}

export function pauseTenantTransactions(tenantId: string, reason: string) {
  return apiRequest<TenantSummary>(
    `/v1/tenants/${encodeURIComponent(tenantId)}/pause-transactions`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  )
}

export function enableTenantTransactions(tenantId: string) {
  return apiRequest<TenantSummary>(
    `/v1/tenants/${encodeURIComponent(tenantId)}/enable-transactions`,
    { method: 'POST' },
  )
}

export function sendSecurityOtp(purpose = 'CREDIT_GRANT', channel = 'SMS', tpin?: string) {
  return apiRequest<{ maskedTarget: string; expiresInSeconds: number; devOtp?: string | null }>(
    '/v1/security/otp/send',
    {
      method: 'POST',
      body: JSON.stringify({ purpose, channel, tpin: tpin || undefined }),
    },
  )
}

export function rejectFundRequest(id: string, notes?: string) {
  return apiRequest<FundRequestItem>(`/v1/fund-requests/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ notes: notes || 'Rejected by Super Admin' }),
  })
}

export function fetchReportTransactions(params: {
  tenantId?: string
  status?: string
  type?: string
  search?: string
  page?: number
  size?: number
}) {
  const q = new URLSearchParams()
  if (params.tenantId) q.set('tenantId', params.tenantId)
  if (params.status) q.set('status', params.status)
  if (params.type) q.set('type', params.type)
  if (params.search) q.set('search', params.search)
  q.set('page', String(params.page ?? 0))
  q.set('size', String(params.size ?? 25))
  return apiRequest<PageResponse<TransactionItem>>(`/v1/reports/transactions?${q.toString()}`)
}

export function fetchReportSummary(params: {
  tenantId?: string
  status?: string
  type?: string
}) {
  const q = new URLSearchParams()
  if (params.tenantId) q.set('tenantId', params.tenantId)
  if (params.status) q.set('status', params.status)
  if (params.type) q.set('type', params.type)
  return apiRequest<ReportSummary>(`/v1/reports/summary?${q.toString()}`)
}

export function fetchAuditLogs(tenantId?: string, page = 0) {
  const q = new URLSearchParams({ page: String(page), size: '25' })
  if (tenantId) q.set('tenantId', tenantId)
  return apiRequest<PageResponse<AuditLogItem>>(`/v1/reports/audit-logs?${q.toString()}`)
}

export async function downloadTransactionsCsv(params: {
  tenantId?: string
  status?: string
  type?: string
  search?: string
}) {
  const q = new URLSearchParams()
  if (params.tenantId) q.set('tenantId', params.tenantId)
  if (params.status) q.set('status', params.status)
  if (params.type) q.set('type', params.type)
  if (params.search) q.set('search', params.search)

  const headers = new Headers()
  headers.set('X-Tenant-Id', getSuperAdminTenantId())
  const token = getStoredToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_BASE}/v1/reports/transactions/export?${q.toString()}`, {
    headers,
  })
  if (!res.ok) throw new Error(`Export failed (${res.status})`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'nextgen-transactions.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export function listSupportTickets(params: { status?: TicketStatus | ''; tenantId?: string; page?: number }) {
  const q = new URLSearchParams({ page: String(params.page ?? 0), size: '25' })
  if (params.status) q.set('status', params.status)
  if (params.tenantId) q.set('tenantId', params.tenantId)
  return apiRequest<PageResponse<SupportTicketItem>>(`/v1/tickets?${q.toString()}`)
}

export function updateSupportTicket(id: string, payload: { status: TicketStatus; resolutionNotes: string }) {
  return apiRequest<SupportTicketItem>(`/v1/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function listKycQueue(params: { status?: KycStatus | ''; tenantId?: string; page?: number }) {
  const q = new URLSearchParams({ page: String(params.page ?? 0), size: '25' })
  if (params.status) q.set('status', params.status)
  if (params.tenantId) q.set('tenantId', params.tenantId)
  return apiRequest<PageResponse<KycDocumentItem>>(`/v1/kyc/queue?${q.toString()}`)
}

export function approveKycDocument(id: string) {
  return apiRequest<KycDocumentItem>(`/v1/kyc/${id}/approve`, { method: 'POST' })
}

export function rejectKycDocument(id: string, reason: string) {
  return apiRequest<KycDocumentItem>(`/v1/kyc/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

export async function viewKycFile(id: string) {
  const headers = new Headers()
  headers.set('X-Tenant-Id', getSuperAdminTenantId())
  const token = getStoredToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const res = await fetch(`${API_BASE}/v1/kyc/${id}/file`, { headers })
  if (!res.ok) throw new Error(`Failed to fetch file (${res.status})`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function updateTenantBranding(
  tenantId: string,
  payload: Partial<CreateTenantPayload> & { logoUrl?: string },
) {
  return apiRequest<TenantSummary>(`/v1/tenants/${encodeURIComponent(tenantId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function listPlatformNotices(page = 0, size = 50) {
  return apiRequest<PageResponse<NoticeItem>>(`/v1/notices/manage?page=${page}&size=${size}`)
}

export function createPlatformNotice(payload: NoticePayload) {
  return apiRequest<NoticeItem>('/v1/notices', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updatePlatformNotice(id: string, payload: NoticePayload) {
  return apiRequest<NoticeItem>(`/v1/notices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deletePlatformNotice(id: string) {
  return apiRequest<void>(`/v1/notices/${id}`, { method: 'DELETE' })
}
