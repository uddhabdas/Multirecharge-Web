export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'DISTRIBUTOR' | 'RETAILER' | 'STAFF'
export type TenantStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED'
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED' | 'PENDING_APPROVAL'
export type SubscriptionPlan = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE' | 'CUSTOM'
export type SubscriptionStatus = 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED' | 'PAST_DUE'
export type FundRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export type DisputeStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED'

export interface ApiResponse<T> {
  success: boolean
  message?: string
  errorCode?: string | null
  data: T
  requestId?: string
  timestamp?: string
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface LoginRequest {
  username: string
  password: string
  tenantId?: string
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  userId: string
  username: string
  fullName: string
  role: Role
  tenantId: string
  tenantName?: string | null
  retailerId?: string | null
  distributorId?: string | null
  permissions?: string[]
}

export interface AuthUser {
  userId: string
  username: string
  fullName: string
  role: Role
  tenantId: string
  tenantName?: string | null
  permissions?: string[]
}

export interface AdminDashboard {
  totalTenants: number
  activeTenants: number
  totalUsers: number
  todayTransactionCount: number
  todayVolume: number
  pendingTransactionCount: number
  failedTransactionCount: number
  pendingFundRequestCount: number
  totalPlatformWalletBalance: number
}

export interface TenantSummary {
  tenantId: string
  tenantCode?: string
  businessName: string
  legalName?: string
  brandName: string
  logoUrl?: string
  primaryColor?: string
  secondaryColor?: string
  domain?: string
  contactEmail?: string
  contactPhone?: string
  city?: string
  state?: string
  status: TenantStatus
  subscriptionPlan?: SubscriptionPlan
  subscriptionStatus?: SubscriptionStatus
  monthlyFee?: number
  subscriptionEndsAt?: string
  transactionsEnabled?: boolean
  transactionsDisabledReason?: string | null
  transactionsDisabledAt?: string | null
  userCount: number
  adminCount?: number
  distributorCount?: number
  retailerCount?: number
  initialAdminUsername?: string
  initialAdminPassword?: string
  createdAt: string
}

export interface TenantTree {
  tenantId: string
  brandName: string
  businessName: string
  status: TenantStatus
  totalAdmins: number
  totalDistributors: number
  totalRetailers: number
  admins: Array<{
    userId: string
    username: string
    fullName: string
    email?: string
    mobile?: string
    status: UserStatus
  }>
  distributors: Array<{
    distributorId: string
    userId: string
    username: string
    fullName: string
    mobile?: string
    email?: string
    status: UserStatus
    retailerCount: number
    retailers: Array<{
      retailerId: string
      ownerUserId?: string
      shopName: string
      city?: string
      state?: string
      contactMobile?: string
      status: string
      kycVerified?: boolean
    }>
  }>
  directRetailers: Array<{
    retailerId: string
    ownerUserId?: string
    shopName: string
    city?: string
    state?: string
    contactMobile?: string
    status: string
    kycVerified?: boolean
  }>
}

export interface UsernameAvailability {
  tenantId: string
  tenantCode?: string | null
  prefix: string
  candidateUsername: string
  valid: boolean
  available: boolean
  validationMessage?: string | null
  suggestions: string[]
}

export interface CreateTenantPayload {
  tenantId?: string
  businessName: string
  brandName: string
  domain?: string
  primaryColor?: string
  secondaryColor?: string
  contactEmail?: string
  contactPhone?: string
  subscriptionPlan?: SubscriptionPlan
  monthlyFee?: number
  enabledServices?: string[]
  adminUsername?: string
  adminPassword?: string
  adminFullName?: string
  adminEmail?: string
  adminMobile?: string
}

export interface UserSummary {
  id: string
  tenantId: string
  username: string
  email?: string
  fullName: string
  mobile?: string
  role: Role
  status: UserStatus
  distributorId?: string
  retailerId?: string
  lastLoginAt?: string
  createdAt: string
}

export interface CreateUserPayload {
  tenantId?: string
  username: string
  password: string
  fullName: string
  email?: string
  mobile?: string
  role: Role
  status?: UserStatus
  distributorId?: string
}

export interface ProviderConfigItem {
  id: string
  tenantId: string
  providerCode: string
  displayName: string
  description?: string
  providerType: string
  enabled: boolean
  priority: number
  supportedServices: string[]
  hasCredentials: boolean
  config: Record<string, unknown>
  status: string
  loadedBalance?: number
  usedBalance?: number
  availableBalance?: number
  lowBalanceThreshold?: number
  enforceFloatBalance?: boolean
  circuitState?: string
  consecutiveFailures?: number
  cooldownSecondsRemaining?: number
}

export interface AdapterInfo {
  providerCode: string
  providerType: string
  supportedTypes: string[]
}

export interface ServiceConfigItem {
  tenantId: string
  serviceModule: string
  platformEnabled: boolean
  tenantEnabled: boolean
  defaultProviderId?: string
}

export interface CommissionRule {
  description?: string
  services?: string[]
  minAmount?: number
  maxAmount?: number
  retailerPercent?: number
  distributorPercent?: number
  retailerFixed?: number
}

export interface CommissionProfile {
  id: string
  tenantId: string
  name: string
  description?: string
  profileType: string
  rules: CommissionRule[]
  isDefault: boolean
  createdAt: string
}

export interface FundRequestItem {
  id: string
  tenantId: string
  requesterUserId: string
  requesterOwnerType: string
  requesterOwnerId: string
  amount: number
  paymentMode: string
  bankReference?: string
  remarks?: string
  status: FundRequestStatus
  reviewNotes?: string
  createdAt: string
}

export interface TransactionItem {
  id: string
  transactionIdDisplay: string
  transactionType: string
  status: string
  operatorId?: string
  accountNumber?: string
  requestAmount: number
  realizedCommissionAmount?: number
  finalDeductedAmount?: number
  providerId?: string
  providerTransactionId?: string
  createdAt: string
}

export interface ReportSummary {
  totalCount: number
  successCount: number
  pendingCount: number
  failedCount: number
  totalVolume: number
  successVolume: number
  totalRetailerCommission: number
  totalDistributorMargin: number
  totalDeductedAmount: number
}

export interface AuditLogItem {
  id: number
  tenantId?: string
  eventType: string
  actorUsername?: string
  actorRole?: string
  targetType?: string
  targetId?: string
  summary?: string
  createdAt: string
}

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
export type TicketCategory =
  | 'TRANSACTION_DISPUTE'
  | 'WALLET_ISSUE'
  | 'KYC_QUERY'
  | 'TECHNICAL'
  | 'GENERAL'

export interface SupportTicketItem {
  id: string
  tenantId: string
  ticketNumber: string
  userId: string
  retailerId?: string
  distributorId?: string
  transactionId?: string
  category: TicketCategory
  priority: string
  status: TicketStatus
  subject: string
  description: string
  resolutionNotes?: string
  slaDueAt?: string
  resolvedAt?: string
  createdAt: string
}

export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface KycDocumentItem {
  id: string
  tenantId: string
  userId: string
  retailerId?: string
  docType: string
  docNumber?: string
  fileName: string
  contentType: string
  status: KycStatus
  rejectionReason?: string
  reviewedAt?: string
  createdAt: string
}

export type NoticeAudience = 'ALL' | 'DISTRIBUTOR' | 'RETAILER' | 'ADMIN'
export type NoticeSeverity = 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL'
export type NoticeStatus = 'LIVE' | 'SCHEDULED' | 'EXPIRED' | 'PAUSED'

export interface NoticeItem {
  id: string
  scope: 'TENANT' | 'PLATFORM'
  tenantId?: string | null
  audience: NoticeAudience
  severity: NoticeSeverity
  title: string
  message: string
  showPopup: boolean
  active: boolean
  startsAt: string
  expiresAt: string
  createdByName?: string | null
  createdAt: string
  updatedAt?: string | null
  status: NoticeStatus
  acknowledged?: boolean
  acknowledgedCount?: number
}

export interface NoticePayload {
  title: string
  message: string
  audience?: NoticeAudience
  severity: NoticeSeverity
  validDays: number
  startsAt?: string
  showPopup: boolean
  active?: boolean
  /** Super admin only: limit a notice to one business's admins; omit for all businesses. */
  targetTenantId?: string | null
}
