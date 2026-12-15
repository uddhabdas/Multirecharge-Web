export type Role = 'SUPER_ADMIN' | 'DISTRIBUTOR' | 'RETAILER' | 'STAFF'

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
  retailerId?: string | null
  distributorId?: string | null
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
  distributorId: string
  ownerUserId: string
  shopName: string
  shopCity?: string
  shopState?: string
  contactMobile?: string
  contactEmail?: string
  status: string
  kycVerified: boolean
  walletBalance: number
  availableBalance: number
  createdAt: string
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
