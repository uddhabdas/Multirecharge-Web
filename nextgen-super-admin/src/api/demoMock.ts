import type {
  AdapterInfo,
  AdminDashboard,
  AuditLogItem,
  CommissionProfile,
  FundRequestItem,
  PageResponse,
  ProviderConfigItem,
  ReportSummary,
  ServiceConfigItem,
  TenantSummary,
  TransactionItem,
  UserSummary,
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

const demoDashboard: AdminDashboard = {
  totalTenants: 4,
  activeTenants: 3,
  totalUsers: 128,
  todayTransactionCount: 1420,
  todayVolume: 485250,
  pendingTransactionCount: 6,
  failedTransactionCount: 12,
  pendingFundRequestCount: 3,
  totalPlatformWalletBalance: 1842500.5,
}

const demoTenants: TenantSummary[] = [
  {
    tenantId: 'demo-tenant',
    businessName: 'DemoPay Fintech Pvt Ltd',
    brandName: 'DemoPay',
    domain: 'demo.nextgen.local',
    primaryColor: '#0d9488',
    secondaryColor: '#0f172a',
    contactEmail: 'ops@demopay.local',
    contactPhone: '9876543210',
    status: 'ACTIVE',
    subscriptionPlan: 'PROFESSIONAL',
    subscriptionStatus: 'ACTIVE',
    monthlyFee: 4999,
    userCount: 42,
    createdAt: nowIso(),
  },
  {
    tenantId: 'nextgen-super-admin',
    businessName: 'NextGen Platform',
    brandName: 'NextGen',
    status: 'ACTIVE',
    subscriptionPlan: 'ENTERPRISE',
    subscriptionStatus: 'ACTIVE',
    userCount: 5,
    createdAt: nowIso(),
  },
]

const demoUsers: UserSummary[] = [
  {
    id: 'usr-1',
    tenantId: 'demo-tenant',
    username: 'retailer',
    fullName: 'Demo Retailer',
    email: 'retailer@demopay.local',
    mobile: '9876500001',
    role: 'RETAILER',
    status: 'ACTIVE',
    retailerId: 'ret-1',
    createdAt: nowIso(),
  },
  {
    id: 'usr-2',
    tenantId: 'demo-tenant',
    username: 'distributor',
    fullName: 'Demo Distributor',
    email: 'distributor@demopay.local',
    mobile: '9876500002',
    role: 'DISTRIBUTOR',
    status: 'ACTIVE',
    distributorId: 'dist-1',
    createdAt: nowIso(),
  },
]

const demoAdapters: AdapterInfo[] = [
  {
    providerCode: 'MOCK_RECHARGE',
    providerType: 'RECHARGE',
    supportedTypes: ['MOBILE_PREPAID', 'DTH', 'BILL_PAYMENT'],
  },
]

const demoProviders: ProviderConfigItem[] = [
  {
    id: 'prov-1',
    tenantId: 'demo-tenant',
    providerCode: 'MOCK_RECHARGE',
    displayName: 'Mock Recharge Gateway',
    description: 'Local demo provider adapter',
    providerType: 'RECHARGE',
    enabled: true,
    priority: 1,
    supportedServices: ['MOBILE_PREPAID', 'DTH'],
    hasCredentials: true,
    config: {},
    status: 'ACTIVE',
  },
]

const demoServices: ServiceConfigItem[] = [
  {
    tenantId: 'demo-tenant',
    serviceModule: 'MOBILE_PREPAID',
    platformEnabled: true,
    tenantEnabled: true,
    defaultProviderId: 'prov-1',
  },
  {
    tenantId: 'demo-tenant',
    serviceModule: 'DTH',
    platformEnabled: true,
    tenantEnabled: true,
    defaultProviderId: 'prov-1',
  },
]

const demoCommissionProfiles: CommissionProfile[] = [
  {
    id: 'comm-1',
    tenantId: 'demo-tenant',
    name: 'Standard Retail Slab',
    description: 'Default demo commission profile',
    profileType: 'PERCENTAGE',
    isDefault: true,
    rules: [
      {
        description: 'Prepaid & DTH',
        services: ['MOBILE_PREPAID', 'DTH'],
        minAmount: 10,
        maxAmount: 10000,
        retailerPercent: 2.5,
        distributorPercent: 0.5,
        retailerFixed: 0,
      },
    ],
    createdAt: nowIso(),
  },
]

const demoFundRequests: FundRequestItem[] = [
  {
    id: 'fr-1',
    tenantId: 'demo-tenant',
    requesterUserId: 'usr-1',
    requesterOwnerType: 'RETAILER',
    requesterOwnerId: 'ret-1',
    amount: 25000,
    paymentMode: 'IMPS',
    bankReference: 'IMPS99283741',
    remarks: 'Demo top-up request',
    status: 'PENDING',
    createdAt: nowIso(),
  },
]

const demoTransactions: TransactionItem[] = [
  {
    id: 'tx-1',
    transactionIdDisplay: 'TXN-DEMO-1001',
    transactionType: 'MOBILE_PREPAID',
    status: 'SUCCESS',
    operatorId: 'JIO',
    accountNumber: '9876543210',
    requestAmount: 299,
    realizedCommissionAmount: 7.48,
    finalDeductedAmount: 291.52,
    providerId: 'prov-1',
    providerTransactionId: 'PRV-88412',
    createdAt: nowIso(),
  },
]

const demoReportSummary: ReportSummary = {
  totalCount: 1420,
  successCount: 1402,
  pendingCount: 6,
  failedCount: 12,
  totalVolume: 485250,
  successVolume: 479100,
  totalRetailerCommission: 11977.5,
  totalDistributorMargin: 2395.5,
  totalDeductedAmount: 464727,
}

const demoAuditLogs: AuditLogItem[] = [
  {
    id: 1,
    tenantId: 'demo-tenant',
    eventType: 'DEMO_SESSION_STARTED',
    actorUsername: 'superadmin',
    actorRole: 'SUPER_ADMIN',
    targetType: 'SYSTEM',
    targetId: 'demo',
    summary: 'Signed in using Quick Login demo mode',
    createdAt: nowIso(),
  },
]

export function getDemoResponse<T>(path: string, options: RequestInit = {}): T {
  const pathname = path.split('?')[0]
  const method = (options.method || 'GET').toUpperCase()
  const body =
    typeof options.body === 'string' && options.body
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {}

  if (pathname === '/v1/dashboard/admin') return demoDashboard as T
  if (pathname === '/v1/tenants' && method === 'GET') return demoTenants as T
  if (pathname === '/v1/tenants' && method === 'POST') {
    const created: TenantSummary = {
      tenantId: String(body.tenantId || `tenant-${Date.now()}`),
      businessName: String(body.businessName || 'New Tenant'),
      brandName: String(body.brandName || 'NewBrand'),
      status: 'ACTIVE',
      userCount: 1,
      createdAt: nowIso(),
    }
    demoTenants.unshift(created)
    return created as T
  }
  if (pathname.startsWith('/v1/tenants/')) {
    return (demoTenants[0] || {}) as T
  }

  if (pathname === '/v1/users' && method === 'GET') return pageOf(demoUsers) as T
  if (pathname === '/v1/users' && method === 'POST') {
    const created: UserSummary = {
      id: `usr-${Date.now()}`,
      tenantId: String(body.tenantId || 'demo-tenant'),
      username: String(body.username || 'newuser'),
      fullName: String(body.fullName || 'New User'),
      role: (body.role as UserSummary['role']) || 'RETAILER',
      status: 'ACTIVE',
      createdAt: nowIso(),
    }
    demoUsers.unshift(created)
    return created as T
  }
  if (pathname.startsWith('/v1/users/')) return (demoUsers[0] || {}) as T

  if (pathname === '/v1/wallets/topup') {
    return { status: 'SUCCESS', amount: body.amount || 0 } as T
  }

  if (pathname === '/v1/providers/adapters') return demoAdapters as T
  if (pathname === '/v1/providers/services') return demoServices as T
  if (pathname.startsWith('/v1/providers/services/')) {
    return (demoServices[0] || {}) as T
  }
  if (pathname === '/v1/providers' && method === 'GET') return demoProviders as T
  if (pathname.startsWith('/v1/providers')) return (demoProviders[0] || {}) as T

  if (pathname === '/v1/commission/profiles' && method === 'GET') {
    return demoCommissionProfiles as T
  }
  if (pathname.startsWith('/v1/commission/profiles')) {
    return (demoCommissionProfiles[0] || {}) as T
  }

  if (pathname === '/v1/fund-requests' && method === 'GET') {
    return pageOf(demoFundRequests) as T
  }
  if (pathname.startsWith('/v1/fund-requests/')) {
    const id = pathname.split('/')[3]
    const item = demoFundRequests.find((f) => f.id === id) || demoFundRequests[0]
    if (pathname.endsWith('/approve')) item.status = 'APPROVED'
    if (pathname.endsWith('/reject')) item.status = 'REJECTED'
    return item as T
  }

  if (pathname === '/v1/reports/transactions') return pageOf(demoTransactions) as T
  if (pathname === '/v1/reports/summary') return demoReportSummary as T
  if (pathname === '/v1/reports/audit-logs') return pageOf(demoAuditLogs) as T

  return {} as T
}
