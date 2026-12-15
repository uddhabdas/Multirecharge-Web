import {
  apiRequest,
  generateIdempotencyKey,
  getActiveTenantId,
  getStoredToken,
} from './client'
import { resolveApiBaseUrl } from '../native/platform'
import type {
  ApiResponse,
  BillFetchResult,
  CommissionPreview,
  DistributorDashboard,
  FundRequestItem,
  KycDocType,
  KycDocumentItem,
  KycStatus,
  LedgerEntryItem,
  LoginResponse,
  NotificationItem,
  OperatorDetectResult,
  OtpSendResult,
  PageResponse,
  RechargePlan,
  RetailerDashboard,
  RetailerItem,
  SupportTicketItem,
  TenantBranding,
  TicketCategory,
  TicketStatus,
  TpinStatus,
  TransactionItem,
  WalletDto,
} from '../types/api'

const API_BASE = resolveApiBaseUrl()

export function fetchBranding(tenantOrDomain?: string) {
  const path = tenantOrDomain
    ? `/v1/tenants/branding/${encodeURIComponent(tenantOrDomain)}`
    : '/v1/tenants/branding/current'
  return apiRequest<TenantBranding>(path, {}, tenantOrDomain)
}

export function login(username: string, password: string, tenantId: string) {
  return apiRequest<LoginResponse>(
    '/v1/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ username, password, tenantId }),
    },
    tenantId,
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

export function previewCommission(transactionType: string, amount: number) {
  return apiRequest<CommissionPreview>('/v1/commission/preview', {
    method: 'POST',
    body: JSON.stringify({ transactionType, amount }),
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

export function approveFundRequest(id: string) {
  return apiRequest<FundRequestItem>(`/v1/fund-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({ notes: 'Approved by Distributor' }),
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
}) {
  return apiRequest<RetailerItem>('/v1/retailers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateRetailerStatus(id: string, status: 'ACTIVE' | 'SUSPENDED') {
  return apiRequest<RetailerItem>(`/v1/retailers/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function transferToRetailer(payload: {
  toOwnerId: string
  amount: number
  narration?: string
  tpin?: string
}) {
  return apiRequest<void>('/v1/wallets/transfer', {
    method: 'POST',
    body: JSON.stringify({
      toOwnerId: payload.toOwnerId,
      toOwnerType: 'RETAILER',
      amount: payload.amount,
      narration: payload.narration || 'Distributor wallet load',
      tpin: payload.tpin,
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

export function sendOtp(purpose = 'TRANSACTION', channel = 'SMS') {
  return apiRequest<OtpSendResult>('/v1/security/otp/send', {
    method: 'POST',
    body: JSON.stringify({ purpose, channel }),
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
