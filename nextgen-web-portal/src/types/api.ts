export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'DISTRIBUTOR' | 'RETAILER' | 'STAFF'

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

export interface TenantBranding {
  tenantId: string
  brandName: string
  businessName: string
  logoUrl?: string
  primaryColor: string
  secondaryColor: string
  contactEmail?: string
  contactPhone?: string
  status?: string
  transactionsEnabled?: boolean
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
  mustChangePassword?: boolean
  mustChangeTpin?: boolean
}

export interface AuthUser {
  userId: string
  username: string
  fullName: string
  role: Role
  tenantId: string
  tenantName?: string | null
  retailerId?: string | null
  distributorId?: string | null
  mustChangePassword?: boolean
  mustChangeTpin?: boolean
}

export interface WalletDto {
  walletId: string
  walletType: string
  ownerType: string
  ownerId: string
  currency: string
  balance: number
  availableBalance: number
  holdAmount: number
  ledgerBalance: number
  lastTransactionAt?: string
}

export interface EarningsSummary {
  periodStart: string
  periodEnd: string
  transactionCount: number
  totalRechargeAmount: number
  totalDeductedAmount: number
  totalCommissionEarned: number
}

export interface RetailerDashboard {
  wallet: WalletDto
  today: EarningsSummary
  thisMonth: EarningsSummary
  pendingTransactionCount: number
  failedTransactionCount: number
}

export interface DistributorDashboard {
  wallet: WalletDto
  today: EarningsSummary
  thisMonth: EarningsSummary
  totalRetailers: number
  pendingTransactionCount: number
  failedTransactionCount: number
  pendingFundRequestCount: number
}

export interface CommissionPreview {
  requestAmount: number
  commissionRate: number
  commissionAmount: number
  deductedAmount: number
  distributorMargin: number
  description: string
}

export interface TransactionItem {
  id: string
  transactionIdDisplay: string
  transactionType: string
  status: string
  serviceModule?: string
  operatorId?: string
  accountNumber?: string
  accountName?: string
  customerMobile?: string
  requestAmount: number
  quotedCommissionRate?: number
  quotedCommissionAmount?: number
  quotedDeductedAmount?: number
  realizedCommissionRate?: number
  realizedCommissionAmount?: number
  finalDeductedAmount?: number
  openingBalance?: number
  closingBalance?: number
  providerId?: string
  providerTransactionId?: string
  providerStatusMessage?: string
  failureReasonMessage?: string
  createdAt: string
}

export interface LedgerEntryItem {
  id: string
  entryType: 'CREDIT' | 'DEBIT'
  amount: number
  balanceAfter: number
  referenceType?: string
  transactionId?: string
  entryNarration?: string
  grossAmount?: number
  commissionAmount?: number
  deductedAmount?: number
  createdAt: string
}

export interface FundRequestItem {
  id: string
  tenantId: string
  requesterOwnerType: string
  requesterOwnerId: string
  amount: number
  paymentMode: string
  bankReference?: string
  remarks?: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  reviewNotes?: string
  createdAt: string
}

export interface RetailerItem {
  id: string
  tenantId: string
  distributorId?: string | null
  ownerUserId: string
  shopName: string
  shopCity?: string
  shopState?: string
  contactMobile?: string
  contactEmail?: string
  commissionProfileId?: string | null
  status: string
  kycVerified: boolean
  walletBalance: number
  availableBalance: number
  createdAt: string
  temporaryPassword?: string | null
  temporaryTpin?: string | null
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
  adminPoolAvailableBalance?: number
  totalProviderLoaded?: number
  totalProviderUsed?: number
}

export interface ProviderPoolItem {
  id: string
  tenantId: string
  providerCode: string
  displayName: string
  providerType: string
  enabled: boolean
  priority: number
  loadedBalance?: number
  usedBalance?: number
  availableBalance?: number
  lowBalanceThreshold?: number
  enforceFloatBalance?: boolean
  circuitState?: string
  consecutiveFailures?: number
  cooldownSecondsRemaining?: number
}

export interface AdminPoolSummary {
  tenantId: string
  poolWallet: WalletDto
  totalLoaded: number
  totalUsed: number
  totalProviderAvailable: number
}

export interface UserSummary {
  id: string
  tenantId: string
  username: string
  email?: string
  fullName: string
  mobile?: string
  role: Role
  status: string
  distributorId?: string | null
  retailerId?: string | null
  commissionProfileId?: string | null
  createdAt: string
}

export interface CommissionRule {
  description?: string
  services?: string[]
  operators?: string[]
  circles?: string[]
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

export interface ServiceConfigItem {
  tenantId: string
  serviceModule: string
  platformEnabled: boolean
  tenantEnabled: boolean
  defaultProviderId?: string
  riskRules?: Array<Record<string, unknown>>
}

export interface NotificationItem {
  id: string
  notificationType: string
  title: string
  body?: string
  deepLink?: string
  isRead: boolean
  priority: string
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
  updatedAt?: string
  status: NoticeStatus
  acknowledged?: boolean | null
  acknowledgedCount?: number | null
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
  targetTenantId?: string
}

export interface OperatorDetectResult {
  operatorId: string
  operatorName: string
  circle: string
  serviceType: string
}

export interface RechargePlan {
  planId: string
  amount: number
  validity: string
  dataBenefit: string
  category: string
  description: string
}

export interface BillFetchResult {
  billFound: boolean
  customerName?: string
  billAmount?: number
  billNumber?: string
  dueDate?: string
  billDate?: string
  statusMessage?: string
}

export interface TpinStatus {
  hasTpin: boolean
  tpinSetAt?: string | null
  lockedUntil?: string | null
}

export interface OtpSendResult {
  challengeId: string
  purpose: string
  channel: string
  maskedTarget: string
  expiresInSeconds: number
  devOtp?: string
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

export type KycDocType =
  | 'PAN'
  | 'AADHAAR_FRONT'
  | 'AADHAAR_BACK'
  | 'SHOP_PHOTO'
  | 'CANCELLED_CHEQUE'
  | 'GST_CERT'

export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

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

export interface KycDocumentItem {
  id: string
  tenantId: string
  docType: KycDocType
  docNumber?: string
  fileName: string
  contentType: string
  status: KycStatus
  rejectionReason?: string
  reviewedAt?: string
  createdAt: string
}
