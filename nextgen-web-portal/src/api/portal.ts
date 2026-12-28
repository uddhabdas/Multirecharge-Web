import {
  apiRequest,
  generateIdempotencyKey,
  getActiveTenantId,
  getStoredToken,
} from './client'
import { resolveApiBaseUrl } from '../native/platform'
import type {
  AdminDashboard,
  AdminPoolSummary,
  ApiResponse,
  BillFetchResult,
  CommissionPreview,
  CommissionProfile,
  CommissionRule,
  DistributorDashboard,
  FundRequestItem,
  KycDocType,
  KycDocumentItem,
  KycStatus,
  LedgerEntryItem,
  LoginResponse,
  NoticeItem,
  NoticePayload,
  NotificationItem,
  OperatorDetectResult,
  OtpSendResult,
  PageResponse,
  ProviderPoolItem,
  RechargePlan,
  RetailerDashboard,
  RetailerItem,
  ServiceConfigItem,
  SupportTicketItem,
  TenantBranding,
  TicketCategory,
  TicketStatus,
  TpinStatus,
  TransactionItem,
  UserSummary,
  UsernameAvailability,
  WalletDto,
} from '../types/api'

const API_BASE = resolveApiBaseUrl()

export function fetchBranding(tenantOrDomain?: string) {
  const path = tenantOrDomain
    ? `/v1/tenants/branding/${encodeURIComponent(tenantOrDomain)}`
    : '/v1/tenants/branding/current'
  return apiRequest<TenantBranding>(path, {}, tenantOrDomain)
}

export function login(username: string, password: string, tenantId?: string) {
  const tid = tenantId?.trim() || undefined
  return apiRequest<LoginResponse>(
    '/v1/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ username, password, ...(tid ? { tenantId: tid } : {}) }),
    },
    tid,
  )
}

export async function logout() {
  try {
    await apiRequest<void>('/v1/auth/logout', { method: 'POST' })
  } catch {
    // ignore
  }
}

export function changePassword(currentPassword: string, newPassword: string) {
  return apiRequest<void>('/v1/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
}

export function fetchRetailerDashboard() {
  return apiRequest<RetailerDashboard>('/v1/dashboard/retailer')
}

export function fetchDistributorDashboard() {
  return apiRequest<DistributorDashboard>('/v1/dashboard/distributor')
}

export function fetchMyWallet() {
  return apiRequest<WalletDto>('/v1/wallets/me')
}

export function fetchLedger(walletId: string, page = 0, size = 25) {
  return apiRequest<PageResponse<LedgerEntryItem>>(
    `/v1/wallets/${walletId}/ledger?page=${page}&size=${size}`,
  )
}

export function previewCommission(transactionType: string, amount: number, operatorId?: string) {
  return apiRequest<CommissionPreview>('/v1/commission/preview', {
    method: 'POST',
    body: JSON.stringify({ transactionType, operatorId, amount }),
  })
}

export function initiateTransaction(payload: {
  transactionType: string
  operatorId?: string
  accountNumber: string
  accountName?: string
  amount: number
  customerMobile?: string
  tpin?: string
  otp?: string
  planId?: string
  billRef?: string
  metadata?: Record<string, unknown>
}) {
  return apiRequest<TransactionItem>('/v1/transactions', {
    method: 'POST',
    headers: {
      'X-Idempotency-Key': generateIdempotencyKey(),
    },
    body: JSON.stringify(payload),
  })
}

export function listTransactions(params: {
  status?: string
  type?: string
  search?: string
  page?: number
  size?: number
}) {
  const q = new URLSearchParams()
  if (params.status) q.set('status', params.status)
  if (params.type) q.set('type', params.type)
  if (params.search) q.set('search', params.search)
  q.set('page', String(params.page ?? 0))
  q.set('size', String(params.size ?? 25))
  return apiRequest<PageResponse<TransactionItem>>(`/v1/transactions?${q.toString()}`)
}

export function checkTransactionStatus(id: string) {
  return apiRequest<TransactionItem>(`/v1/transactions/${id}/check-status`, {
    method: 'POST',
  })
}

export function submitFundRequest(payload: {
  amount: number
  paymentMode: string
  bankReference?: string
  remarks?: string
}) {
  return apiRequest<FundRequestItem>('/v1/fund-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listFundRequests(status?: string, page = 0) {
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
      notes: payload.notes || 'Approved',
      tpin: payload.tpin,
      otp: payload.otp,
    }),
  })
}

export function rejectFundRequest(id: string) {
  return apiRequest<FundRequestItem>(`/v1/fund-requests/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ notes: 'Rejected by Distributor' }),
  })
}

export function listRetailers(page = 0) {
  return apiRequest<PageResponse<RetailerItem>>(`/v1/retailers?page=${page}&size=50`)
}

export function createRetailer(payload: {
  shopName: string
  username: string
  password: string
  fullName: string
  contactMobile: string
  contactEmail?: string
  shopCity?: string
  shopState?: string
  distributorId?: string
  commissionProfileId?: string
}) {
  return apiRequest<RetailerItem>('/v1/retailers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateRetailerStatus(id: string, status: 'ACTIVE' | 'SUSPENDED' | 'LOCKED') {
  return apiRequest<RetailerItem>(`/v1/retailers/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function assignRetailerCommissionProfile(retailerId: string, commissionProfileId: string | null) {
  return apiRequest<RetailerItem>(`/v1/retailers/${retailerId}/commission-profile`, {
    method: 'PATCH',
    body: JSON.stringify({ commissionProfileId }),
  })
}

export function transferToRetailer(payload: {
  toOwnerId: string
  amount: number
  narration?: string
  tpin?: string
  otp?: string
}) {
  return apiRequest<void>('/v1/wallets/transfer', {
    method: 'POST',
    body: JSON.stringify({
      toOwnerId: payload.toOwnerId,
      toOwnerType: 'RETAILER',
      amount: payload.amount,
      narration: payload.narration || 'Distributor wallet load',
      tpin: payload.tpin,
      otp: payload.otp,
    }),
  })
}

export function listNotifications(page = 0) {
  return apiRequest<PageResponse<NotificationItem>>(`/v1/notifications?page=${page}&size=25`)
}

export function fetchUnreadCount() {
  return apiRequest<{ unreadCount: number }>('/v1/notifications/unread-count')
}

export function markNotificationRead(id: string) {
  return apiRequest<NotificationItem>(`/v1/notifications/${id}/read`, {
    method: 'PATCH',
  })
}

export function markAllNotificationsRead() {
  return apiRequest<void>('/v1/notifications/read-all', { method: 'POST' })
}

export function fetchActiveNotices() {
  return apiRequest<NoticeItem[]>('/v1/notices/active')
}

export function acknowledgeNotice(id: string) {
  return apiRequest<void>(`/v1/notices/${id}/ack`, { method: 'POST' })
}

export function listManagedNotices(page = 0, size = 25) {
  return apiRequest<PageResponse<NoticeItem>>(`/v1/notices/manage?page=${page}&size=${size}`)
}

export function createNotice(payload: NoticePayload) {
  return apiRequest<NoticeItem>('/v1/notices', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateNotice(id: string, payload: NoticePayload) {
  return apiRequest<NoticeItem>(`/v1/notices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteNotice(id: string) {
  return apiRequest<void>(`/v1/notices/${id}`, { method: 'DELETE' })
}

export function registerFcmDeviceToken(fcmToken: string, deviceName?: string) {
  return apiRequest<Record<string, unknown>>('/v1/notifications/device-token', {
    method: 'POST',
    body: JSON.stringify({
      fcmToken,
      platform: 'ANDROID',
      deviceName: deviceName || navigator.userAgent.slice(0, 120),
    }),
  })
}

export function unregisterFcmDeviceToken(fcmToken: string) {
  return apiRequest<void>(
    `/v1/notifications/device-token?fcmToken=${encodeURIComponent(fcmToken)}`,
    { method: 'DELETE' },
  )
}

export async function downloadCsvReport(params: { status?: string; type?: string; search?: string }) {
  const q = new URLSearchParams()
  if (params.status) q.set('status', params.status)
  if (params.type) q.set('type', params.type)
  if (params.search) q.set('search', params.search)
  const headers = new Headers()
  headers.set('X-Tenant-Id', getActiveTenantId())
  const token = getStoredToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const res = await fetch(`${API_BASE}/v1/reports/transactions/export?${q.toString()}`, { headers })
  if (!res.ok) throw new Error(`Export failed (${res.status})`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'transactions-report.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export function detectOperator(mobile: string) {
  return apiRequest<OperatorDetectResult>(
    `/v1/catalog/detect-operator?mobile=${encodeURIComponent(mobile)}`,
  )
}

export function fetchPlans(operatorId: string, circle = 'ALL', type = 'RECHARGE_MOBILE') {
  const q = new URLSearchParams({ operatorId, circle, type })
  return apiRequest<RechargePlan[]>(`/v1/catalog/plans?${q.toString()}`)
}

export function fetchBill(payload: {
  operatorId: string
  accountNumber: string
  transactionType: string
}) {
  return apiRequest<BillFetchResult>('/v1/catalog/fetch-bill', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchTpinStatus() {
  return apiRequest<TpinStatus>('/v1/security/tpin/status')
}

export function setTpin(currentPassword: string, tpin: string) {
  return apiRequest<void>('/v1/security/tpin/set', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, tpin }),
  })
}

export function sendOtp(purpose = 'TRANSACTION', channel = 'SMS', tpin?: string) {
  return apiRequest<OtpSendResult>('/v1/security/otp/send', {
    method: 'POST',
    body: JSON.stringify({ purpose, channel, tpin: tpin || undefined }),
  })
}

export function verifyOtp(purpose = 'TRANSACTION', otp: string) {
  return apiRequest<{ verified: boolean }>('/v1/security/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ purpose, otp }),
  })
}

export function createSupportTicket(payload: {
  subject: string
  description: string
  category: TicketCategory
  priority?: string
  transactionId?: string
}) {
  return apiRequest<SupportTicketItem>('/v1/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listSupportTickets(status?: TicketStatus | '', page = 0) {
  const q = new URLSearchParams({ page: String(page), size: '25' })
  if (status) q.set('status', status)
  return apiRequest<PageResponse<SupportTicketItem>>(`/v1/tickets?${q.toString()}`)
}

export function updateSupportTicket(id: string, payload: { status: TicketStatus; resolutionNotes: string }) {
  return apiRequest<SupportTicketItem>(`/v1/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function uploadKycDocument(file: File, docType: KycDocType, docNumber?: string) {
  const form = new FormData()
  form.append('file', file)
  form.append('docType', docType)
  if (docNumber?.trim()) form.append('docNumber', docNumber.trim())

  const headers = new Headers()
  headers.set('X-Tenant-Id', getActiveTenantId())
  const token = getStoredToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_BASE}/v1/kyc/upload`, {
    method: 'POST',
    headers,
    body: form,
  })
  const body = (await res.json()) as ApiResponse<KycDocumentItem>
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || `Upload failed (${res.status})`)
  }
  return body.data
}

export function listMyKycDocuments() {
  return apiRequest<KycDocumentItem[]>('/v1/kyc/my')
}

export function listKycQueue(status?: KycStatus | '', page = 0) {
  const q = new URLSearchParams({ page: String(page), size: '25' })
  if (status) q.set('status', status)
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

export function fetchAdminDashboard() {
  return apiRequest<AdminDashboard>('/v1/dashboard/admin')
}

export function listTenantUsers(params: { role?: string; search?: string; page?: number; size?: number } = {}) {
  const q = new URLSearchParams({
    page: String(params.page ?? 0),
    size: String(params.size ?? 50),
  })
  if (params.role) q.set('role', params.role)
  if (params.search) q.set('search', params.search)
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

export function createTenantUser(payload: {
  username: string
  password: string
  fullName: string
  mobile?: string
  email?: string
  role: 'DISTRIBUTOR' | 'RETAILER' | 'STAFF' | 'ADMIN'
}) {
  return apiRequest<UserSummary>('/v1/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateUserStatus(userId: string, status: 'ACTIVE' | 'INACTIVE' | 'LOCKED') {
  return apiRequest<UserSummary>(`/v1/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function adminTopupWallet(payload: {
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

export function assignDistributorCommissionProfile(
  userId: string,
  payload: { commissionProfileId: string | null; tpin?: string; otp?: string },
) {
  return apiRequest<UserSummary>(`/v1/users/${userId}/commission-profile`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function listCommissionProfiles() {
  return apiRequest<CommissionProfile[]>('/v1/commission/profiles')
}

export function createCommissionProfile(payload: {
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
  return apiRequest<void>(`/v1/commission/profiles/${id}${qs}`, { method: 'DELETE' })
}

export function updateTenantBranding(
  tenantId: string,
  payload: {
    brandName?: string
    businessName?: string
    logoUrl?: string
    primaryColor?: string
    secondaryColor?: string
    contactEmail?: string
    contactPhone?: string
  },
) {
  return apiRequest<Record<string, unknown>>(`/v1/tenants/${encodeURIComponent(tenantId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function listServiceConfigs() {
  return apiRequest<ServiceConfigItem[]>('/v1/providers/services')
}

export function updateServiceConfig(
  serviceModule: string,
  payload: { tenantEnabled?: boolean; riskRules?: Array<Record<string, unknown>> },
) {
  return apiRequest<ServiceConfigItem>(
    `/v1/providers/services/${encodeURIComponent(serviceModule)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function fetchAdminPoolSummary() {
  return apiRequest<AdminPoolSummary>('/v1/wallets/pool-summary')
}

export function listTenantProviders() {
  return apiRequest<ProviderPoolItem[]>('/v1/providers')
}

export function listProviderAdapters() {
  return apiRequest<Array<{ providerCode: string; providerType: string; supportedTypes: string[] }>>(
    '/v1/providers/adapters',
  )
}

export function upsertTenantProvider(payload: {
  id?: string
  providerCode: string
  displayName: string
  providerType: string
  enabled: boolean
  priority: number
  supportedServices: string[]
  credentials?: Record<string, string>
  config?: Record<string, unknown>
}) {
  return apiRequest<ProviderPoolItem>('/v1/providers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function toggleTenantProvider(providerId: string, enabled: boolean) {
  return apiRequest<ProviderPoolItem>(
    `/v1/providers/${encodeURIComponent(providerId)}/toggle`,
    {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    },
  )
}

export function resetTenantProviderHealth(providerId: string) {
  return apiRequest<ProviderPoolItem>(
    `/v1/providers/${encodeURIComponent(providerId)}/reset-health`,
    { method: 'POST' },
  )
}

export function loadProviderPoolFund(
  providerId: string,
  payload: { amount: number; bankReference?: string; tpin?: string; otp?: string },
) {
  return apiRequest<ProviderPoolItem>(`/v1/providers/${encodeURIComponent(providerId)}/load-fund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
