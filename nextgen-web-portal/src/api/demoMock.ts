import type {
  CommissionPreview,
  DistributorDashboard,
  FundRequestItem,
  LedgerEntryItem,
  NotificationItem,
  PageResponse,
  RetailerDashboard,
  RetailerItem,
  TenantBranding,
  TransactionItem,
  WalletDto,
} from '../types/api'

const nowIso = () => new Date().toISOString()

function pageOf<T>(content: T[]): PageResponse<T> {
  return {
    content,
    totalElements: content.length,
    totalPages: 1,
    number: 0,
    size: Math.max(content.length, 20),
  }
}

const demoWallet: WalletDto = {
  walletId: 'wal-demo-1',
  walletType: 'MAIN',
  ownerType: 'RETAILER',
  ownerId: 'demo-retailer-1',
  currency: 'INR',
  balance: 48250.75,
  availableBalance: 48250.75,
  holdAmount: 0,
  ledgerBalance: 48250.75,
  lastTransactionAt: nowIso(),
}

const demoRetailerDashboard: RetailerDashboard = {
  wallet: demoWallet,
  today: {
    periodStart: nowIso(),
    periodEnd: nowIso(),
    transactionCount: 24,
    totalRechargeAmount: 8420,
    totalDeductedAmount: 8209.5,
    totalCommissionEarned: 210.5,
  },
  thisMonth: {
    periodStart: nowIso(),
    periodEnd: nowIso(),
    transactionCount: 412,
    totalRechargeAmount: 145800,
    totalDeductedAmount: 142155,
    totalCommissionEarned: 3645,
  },
  pendingTransactionCount: 1,
  failedTransactionCount: 2,
}

const demoDistributorDashboard: DistributorDashboard = {
  wallet: { ...demoWallet, ownerType: 'DISTRIBUTOR', balance: 245000, availableBalance: 245000, ledgerBalance: 245000 },
  today: demoRetailerDashboard.today,
  thisMonth: demoRetailerDashboard.thisMonth,
  totalRetailers: 18,
  pendingTransactionCount: 1,
  failedTransactionCount: 2,
  pendingFundRequestCount: 2,
}

const demoTransactions: TransactionItem[] = [
  {
    id: 'tx-demo-1',
    transactionIdDisplay: 'TXN-DEMO-1001',
    transactionType: 'MOBILE_PREPAID',
    status: 'SUCCESS',
    serviceModule: 'MOBILE_PREPAID',
    operatorId: 'JIO',
    accountNumber: '9876543210',
    requestAmount: 299,
    quotedCommissionRate: 2.5,
    quotedCommissionAmount: 7.48,
    quotedDeductedAmount: 291.52,
    realizedCommissionRate: 2.5,
    realizedCommissionAmount: 7.48,
    finalDeductedAmount: 291.52,
    openingBalance: 48542.27,
    closingBalance: 48250.75,
    providerTransactionId: 'PRV-88412',
    createdAt: nowIso(),
  },
]

const demoLedger: LedgerEntryItem[] = [
  {
    id: 'led-1',
    entryType: 'DEBIT',
    amount: 291.52,
    balanceAfter: 48250.75,
    referenceType: 'RECHARGE',
    transactionId: 'tx-demo-1',
    entryNarration: 'JIO Prepaid 9876543210',
    grossAmount: 299,
    commissionAmount: 7.48,
    deductedAmount: 291.52,
    createdAt: nowIso(),
  },
]

const demoFundRequests: FundRequestItem[] = [
  {
    id: 'fr-demo-1',
    tenantId: 'demo-tenant',
    requesterOwnerType: 'RETAILER',
    requesterOwnerId: 'demo-retailer-1',
    amount: 10000,
    paymentMode: 'UPI',
    bankReference: 'UPI44219833',
    remarks: 'Demo wallet load',
    status: 'PENDING',
    createdAt: nowIso(),
  },
]

const demoRetailers: RetailerItem[] = [
  {
    id: 'ret-demo-1',
    tenantId: 'demo-tenant',
    distributorId: 'demo-distributor-1',
    ownerUserId: 'usr-1',
    shopName: 'Demo Telecom & Recharge',
    shopCity: 'Bengaluru',
    shopState: 'KA',
    contactMobile: '9876543210',
    contactEmail: 'shop@demopay.local',
    status: 'ACTIVE',
    kycVerified: true,
    walletBalance: 48250.75,
    availableBalance: 48250.75,
    createdAt: nowIso(),
  },
]

const demoNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    notificationType: 'SYSTEM',
    title: 'Demo Mode Active',
    body: 'Signed in via Quick Login. Showing local sample data.',
    isRead: false,
    priority: 'NORMAL',
    createdAt: nowIso(),
  },
]

const demoBranding: TenantBranding = {
  tenantId: 'demo-tenant',
  brandName: 'DemoPay',
  businessName: 'Partner Portal',
  primaryColor: '#6D28D9',
  secondaryColor: '#4F46E5',
  contactEmail: 'support@demopay.local',
}

export function getDemoResponse<T>(path: string, options: RequestInit = {}): T {
  const pathname = path.split('?')[0]
  const method = (options.method || 'GET').toUpperCase()
  const body =
    typeof options.body === 'string' && options.body
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {}

  if (pathname === '/v1/public/tenant-branding') return demoBranding as T
  if (pathname === '/v1/dashboard/retailer') return demoRetailerDashboard as T
  if (pathname === '/v1/dashboard/distributor') return demoDistributorDashboard as T
  if (pathname === '/v1/wallets/me') return demoWallet as T
  if (pathname === '/v1/wallets/ledger' || pathname.endsWith('/ledger')) return pageOf(demoLedger) as T
  if (pathname === '/v1/wallets/transfer') return undefined as T

  if (pathname === '/v1/commission/preview') {
    const amt = Number(body.amount || 100)
    const comm = Number((amt * 0.025).toFixed(2))
    const preview: CommissionPreview = {
      requestAmount: amt,
      commissionRate: 2.5,
      commissionAmount: comm,
      deductedAmount: Number((amt - comm).toFixed(2)),
      distributorMargin: Number((amt * 0.005).toFixed(2)),
      description: 'Demo 2.5% commission',
    }
    return preview as T
  }

  if (pathname === '/v1/transactions' && method === 'GET') {
    return pageOf(demoTransactions) as T
  }
  if (pathname === '/v1/transactions' && method === 'POST') {
    const amt = Number(body.amount || 199)
    const created: TransactionItem = {
      id: `tx-demo-${Date.now()}`,
      transactionIdDisplay: `TXN-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
      transactionType: String(body.transactionType || 'MOBILE_PREPAID'),
      status: 'SUCCESS',
      operatorId: String(body.operatorId || 'JIO'),
      accountNumber: String(body.accountNumber || '9876543210'),
      requestAmount: amt,
      realizedCommissionRate: 2.5,
      realizedCommissionAmount: Number((amt * 0.025).toFixed(2)),
      finalDeductedAmount: Number((amt * 0.975).toFixed(2)),
      createdAt: nowIso(),
    }
    demoTransactions.unshift(created)
    return created as T
  }
  if (pathname.startsWith('/v1/transactions/')) {
    return (demoTransactions[0] || {}) as T
  }

  if (pathname === '/v1/fund-requests' && method === 'GET') {
    return pageOf(demoFundRequests) as T
  }
  if (pathname === '/v1/fund-requests' && method === 'POST') {
    const created: FundRequestItem = {
      id: `fr-demo-${Date.now()}`,
      tenantId: 'demo-tenant',
      requesterOwnerType: 'RETAILER',
      requesterOwnerId: 'demo-retailer-1',
      amount: Number(body.amount || 1000),
      paymentMode: String(body.paymentMode || 'UPI'),
      bankReference: body.bankReference ? String(body.bankReference) : undefined,
      remarks: body.remarks ? String(body.remarks) : undefined,
      status: 'PENDING',
      createdAt: nowIso(),
    }
    demoFundRequests.unshift(created)
    return created as T
  }
  if (pathname.startsWith('/v1/fund-requests/')) {
    return (demoFundRequests[0] || {}) as T
  }

  if (pathname === '/v1/retailers' && method === 'GET') {
    return pageOf(demoRetailers) as T
  }
  if (pathname.startsWith('/v1/retailers')) {
    return (demoRetailers[0] || {}) as T
  }

  if (pathname === '/v1/notifications') return pageOf(demoNotifications) as T
  if (pathname === '/v1/notifications/unread-count') {
    return { unreadCount: demoNotifications.filter((n) => !n.isRead).length } as T
  }
  if (pathname === '/v1/notifications/read-all') {
    demoNotifications.forEach((n) => {
      n.isRead = true
    })
    return undefined as T
  }
  if (pathname.startsWith('/v1/notifications/')) {
    return (demoNotifications[0] || {}) as T
  }

  return {} as T
}
