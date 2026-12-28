import { useEffect, useState, type FormEvent } from 'react'
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  KeyRound,
  Network,
  Palette,
  Plus,
  Power,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react'
import {
  createTenant,
  enableTenantTransactions,
  getTenantTree,
  listTenants,
  pauseTenantTransactions,
  updateTenantBranding,
  updateTenantStatus,
  updateTenantSubscription,
} from '../api/admin'
import {
  ActionMenu,
  ConfirmModal,
  Modal,
  Pagination,
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type {
  CreateTenantPayload,
  SubscriptionPlan,
  SubscriptionStatus,
  TenantStatus,
  TenantSummary,
  TenantTree,
} from '../types/api'

const SERVICE_OPTIONS = [
  { code: 'RECHARGE', label: 'Mobile & DTH Recharge' },
  { code: 'BBPS', label: 'BBPS Bill Payments' },
  { code: 'DMT', label: 'Domestic Money Transfer' },
  { code: 'AEPS', label: 'AEPS Banking' },
]

const EMPTY_FORM: CreateTenantPayload = {
  businessName: '',
  brandName: '',
  domain: '',
  primaryColor: '#6D28D9',
  secondaryColor: '#F59E0B',
  contactEmail: '',
  contactPhone: '',
  subscriptionPlan: 'PROFESSIONAL',
  monthlyFee: 1999,
  enabledServices: ['RECHARGE', 'BBPS'],
  adminUsername: '',
  adminPassword: '',
  adminFullName: '',
  adminEmail: '',
  adminMobile: '',
}

function generateStrongPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  let out = 'Np@'
  for (let i = 0; i < 9; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

function previewSlug(brandName: string): string {
  const s = brandName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return s || 'auto-generated'
}

const PAGE_SIZE = 10

export function TenantsPage() {
  const { showToast } = useToast()
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TenantStatus | ''>('')
  const [planFilter, setPlanFilter] = useState<SubscriptionPlan | ''>('')
  const [page, setPage] = useState(0)

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<CreateTenantPayload>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [subTarget, setSubTarget] = useState<TenantSummary | null>(null)
  const [subPlan, setSubPlan] = useState<SubscriptionPlan>('PROFESSIONAL')
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>('ACTIVE')
  const [subFee, setSubFee] = useState('0')

  const [editTarget, setEditTarget] = useState<TenantSummary | null>(null)
  const [editBrand, setEditBrand] = useState('')
  const [editColor, setEditColor] = useState('#6D28D9')
  const [editLogo, setEditLogo] = useState('')
  const [editEmail, setEditEmail] = useState('')

  const [statusTarget, setStatusTarget] = useState<TenantSummary | null>(null)
  const [pauseTarget, setPauseTarget] = useState<TenantSummary | null>(null)
  const [pauseReason, setPauseReason] = useState('')

  const [treeTarget, setTreeTarget] = useState<TenantSummary | null>(null)
  const [treeData, setTreeData] = useState<TenantTree | null>(null)
  const [treeLoading, setTreeLoading] = useState(false)
  const [expandedDist, setExpandedDist] = useState<Record<string, boolean>>({})
  const [onboardedKit, setOnboardedKit] = useState<{
    brandName: string
    tenantId: string
    adminUsername: string
    adminPassword: string
    domain?: string
    services: string[]
  } | null>(null)
  const [kitCopied, setKitCopied] = useState(false)

  async function openTree(t: TenantSummary) {
    setTreeTarget(t)
    setTreeData(null)
    setTreeLoading(true)
    setExpandedDist({})
    try {
      const res = await getTenantTree(t.tenantId)
      setTreeData(res)
      const initialExpanded: Record<string, boolean> = {}
      res.distributors.forEach((d, idx) => {
        if (idx < 3) initialExpanded[d.distributorId] = true
      })
      setExpandedDist(initialExpanded)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load tenant hierarchy tree', 'error')
      setTreeTarget(null)
    } finally {
      setTreeLoading(false)
    }
  }

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await listTenants()
      setTenants(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tenants')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const selectedServices =
        form.enabledServices && form.enabledServices.length > 0
          ? form.enabledServices
          : ['RECHARGE', 'BBPS']
      const created = await createTenant({
        ...form,
        tenantId: undefined,
        domain: form.domain?.trim() || undefined,
        enabledServices: selectedServices,
        adminUsername: form.adminUsername?.trim() || undefined,
        adminPassword: form.adminPassword || undefined,
        adminFullName: form.adminFullName?.trim() || undefined,
        adminEmail: form.adminEmail?.trim() || form.contactEmail?.trim() || undefined,
        adminMobile: form.adminMobile?.trim() || form.contactPhone?.trim() || undefined,
      })
      showToast(`Tenant "${created.brandName}" & Tenant Admin onboarded`, 'success')
      setShowCreate(false)
      setKitCopied(false)
      setOnboardedKit({
        brandName: created.brandName,
        tenantId: created.tenantId,
        adminUsername: created.initialAdminUsername || form.adminUsername?.trim() || 'admin',
        adminPassword: created.initialAdminPassword || form.adminPassword || '',
        domain: created.domain,
        services: selectedServices,
      })
      setForm(EMPTY_FORM)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create tenant')
    } finally {
      setSaving(false)
    }
  }

  async function confirmToggleStatus() {
    if (!statusTarget) return
    const next: TenantStatus = statusTarget.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    setSaving(true)
    try {
      await updateTenantStatus(statusTarget.tenantId, next)
      showToast(`Tenant ${statusTarget.tenantId} marked ${next}`, 'success')
      setStatusTarget(null)
      await load()
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update status', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handlePauseTransactions(e: FormEvent) {
    e.preventDefault()
    if (!pauseTarget) return
    setSaving(true)
    try {
      await pauseTenantTransactions(pauseTarget.tenantId, pauseReason.trim() || 'Services paused by Super Admin')
      showToast(`Transactions paused for ${pauseTarget.brandName}`, 'success')
      setPauseTarget(null)
      setPauseReason('')
      await load()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to pause transactions', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleReenableTransactions(t: TenantSummary) {
    setSaving(true)
    try {
      await enableTenantTransactions(t.tenantId)
      showToast(`Transactions re-enabled for ${t.brandName}`, 'success')
      await load()
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to re-enable transactions', 'error')
    } finally {
      setSaving(false)
    }
  }

  function openSubscription(t: TenantSummary) {
    setSubTarget(t)
    setSubPlan(t.subscriptionPlan || 'STARTER')
    setSubStatus(t.subscriptionStatus || 'ACTIVE')
    setSubFee(String(t.monthlyFee ?? 0))
  }

  function openBranding(t: TenantSummary) {
    setEditTarget(t)
    setEditBrand(t.brandName)
    setEditColor(t.primaryColor || '#6D28D9')
    setEditLogo(t.logoUrl || '')
    setEditEmail(t.contactEmail || '')
  }

  async function handleSaveSubscription(e: FormEvent) {
    e.preventDefault()
    if (!subTarget) return
    setSaving(true)
    setError(null)
    try {
      await updateTenantSubscription(subTarget.tenantId, {
        plan: subPlan,
        status: subStatus,
        monthlyFee: Number(subFee) || 0,
      })
      showToast(`Subscription updated for ${subTarget.tenantId}`, 'success')
      setSubTarget(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update subscription')
    } finally {
      setSaving(false)
    }
  }

  const filtered = tenants.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false
    if (planFilter && t.subscriptionPlan !== planFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      t.tenantId.toLowerCase().includes(q) ||
      t.brandName.toLowerCase().includes(q) ||
      t.businessName.toLowerCase().includes(q) ||
      (t.domain || '').toLowerCase().includes(q)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paginated = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tenants</h1>
          <p>White-label brands, custom domains, branding colors, and SaaS subscriptions.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          Create Tenant
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="toolbar">
        <div className="search-input-wrap">
          <Search size={15} className="search-input-icon" />
          <input
            className="input"
            placeholder="Search tenant, brand or domain…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
            style={{ width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>
        <select
          className="select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as TenantStatus | '')
            setPage(0)
          }}
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="TERMINATED">Terminated</option>
        </select>
        <select
          className="select"
          value={planFilter}
          onChange={(e) => {
            setPlanFilter(e.target.value as SubscriptionPlan | '')
            setPage(0)
          }}
        >
          <option value="">All Plan</option>
          <option value="STARTER">Starter</option>
          <option value="PROFESSIONAL">Professional</option>
          <option value="ENTERPRISE">Enterprise</option>
          <option value="CUSTOM">Custom</option>
        </select>
        <button type="button" className="btn btn-ghost btn-sm desktop-only" onClick={() => void load()}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tenant ID</th>
                <th>Brand / Name</th>
                <th>Domain</th>
                <th>Distributors</th>
                <th>Retailers</th>
                <th>Subscription</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ color: 'var(--text-secondary)' }}>Loading tenants…</td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ color: 'var(--text-secondary)' }}>No tenants found.</td>
                </tr>
              ) : (
                paginated.map((t, idx) => (
                  <tr key={t.tenantId}>
                    <td style={{ color: 'var(--text-secondary)' }}>{safePage * PAGE_SIZE + idx + 1}</td>
                    <td><code>{t.tenantId}</code></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 999,
                            background: t.primaryColor || '#6D28D9',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <strong>{t.brandName}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                            {t.businessName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.domain || '—'}</td>
                    <td><strong>{t.distributorCount ?? 0}</strong></td>
                    <td><strong>{t.retailerCount ?? 0}</strong></td>
                    <td>
                      <span className="badge badge-info">{t.subscriptionPlan || 'NONE'}</span>
                    </td>
                    <td>
                      <StatusBadge status={t.status} />
                      {t.transactionsEnabled === false ? (
                        <div style={{ marginTop: 4 }}>
                          <span
                            className="badge badge-danger"
                            title={t.transactionsDisabledReason || 'Transactions paused'}
                          >
                            <ShieldAlert size={11} style={{ marginRight: 3 }} />
                            Service Paused
                          </span>
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <ActionMenu
                        items={[
                          {
                            label: 'Network Tree',
                            icon: <Network size={14} />,
                            onClick: () => void openTree(t),
                          },
                          ...(t.tenantId !== 'nextgen-super-admin'
                            ? t.transactionsEnabled === false
                              ? [
                                  {
                                    label: 'Restore Transactions',
                                    icon: <ShieldCheck size={14} />,
                                    onClick: () => void handleReenableTransactions(t),
                                  },
                                ]
                              : [
                                  {
                                    label: 'Pause Transactions',
                                    icon: <ShieldAlert size={14} />,
                                    danger: true,
                                    onClick: () => {
                                      setPauseTarget(t)
                                      setPauseReason('')
                                    },
                                  },
                                ]
                            : []),
                          {
                            label: 'Edit Branding',
                            icon: <Palette size={14} />,
                            onClick: () => openBranding(t),
                          },
                          {
                            label: 'Subscription Plan',
                            icon: <Settings2 size={14} />,
                            onClick: () => openSubscription(t),
                          },
                          ...(t.tenantId !== 'nextgen-super-admin'
                            ? [
                                {
                                  label: t.status === 'ACTIVE' ? 'Suspend Tenant' : 'Activate Tenant',
                                  icon: <Power size={14} />,
                                  danger: t.status === 'ACTIVE',
                                  onClick: () => setStatusTarget(t),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mobile-only">
          {loading ? (
            <SkeletonList count={4} />
          ) : paginated.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>No tenants found.</div>
          ) : (
            <div className="admin-mobile-list">
              {paginated.map((t) => (
                <div key={t.tenantId} className="mobile-card">
                  <div className="mobile-card-row">
                    <div className="mobile-card-left">
                      <div
                        className="mobile-card-icon"
                        style={{ color: t.primaryColor || 'var(--primary)' }}
                      >
                        <Building2 size={18} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t.tenantId} · {t.brandName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {t.domain || 'No domain'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          {t.subscriptionPlan || 'NONE'} · {t.distributorCount ?? 0} Dist · {t.retailerCount ?? 0} Ret
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <StatusBadge status={t.status} />
                      {t.transactionsEnabled === false ? (
                        <span className="badge badge-danger">Paused</span>
                      ) : null}
                      <ActionMenu
                        items={[
                          {
                            label: 'Network Tree',
                            icon: <Network size={14} />,
                            onClick: () => void openTree(t),
                          },
                          ...(t.tenantId !== 'nextgen-super-admin'
                            ? t.transactionsEnabled === false
                              ? [
                                  {
                                    label: 'Re-enable Txns',
                                    icon: <ShieldCheck size={14} />,
                                    onClick: () => void handleReenableTransactions(t),
                                  },
                                ]
                              : [
                                  {
                                    label: 'Pause Txns',
                                    icon: <ShieldAlert size={14} />,
                                    danger: true,
                                    onClick: () => {
                                      setPauseTarget(t)
                                      setPauseReason('')
                                    },
                                  },
                                ]
                            : []),
                          { label: 'Edit Branding', icon: <Palette size={14} />, onClick: () => openBranding(t) },
                          { label: 'Subscription Plan', icon: <Settings2 size={14} />, onClick: () => openSubscription(t) },
                          ...(t.tenantId !== 'nextgen-super-admin'
                            ? [
                                {
                                  label: t.status === 'ACTIVE' ? 'Suspend' : 'Activate',
                                  icon: <Power size={14} />,
                                  danger: t.status === 'ACTIVE',
                                  onClick: () => setStatusTarget(t),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalElements={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </section>

      <div className="mobile-sticky-cta">
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          Create Tenant
        </button>
      </div>

      {showCreate ? (
        <Modal title="Onboard White-Label Tenant" onClose={() => setShowCreate(false)} maxWidth={680}>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--primary)', marginBottom: '0.5rem' }}>
                  1. Business &amp; Brand Details
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Brand Name *</label>
                    <input
                      className="input"
                      required
                      placeholder="e.g. AcmePay"
                      value={form.brandName}
                      onChange={(e) => {
                        const brand = e.target.value
                        const slug = previewSlug(brand).replace(/[^a-z0-9]/g, '').slice(0, 14)
                        const prevSlug = previewSlug(form.brandName).replace(/[^a-z0-9]/g, '').slice(0, 14)
                        setForm((prev) => ({
                          ...prev,
                          brandName: brand,
                          adminUsername:
                            !prev.adminUsername || prev.adminUsername === prevSlug
                              ? slug && slug !== 'autogenerated'
                                ? slug
                                : ''
                              : prev.adminUsername,
                        }))
                      }}
                    />
                  </div>
                  <div className="form-field">
                    <label>Tenant Code / ID (Auto 4-Digit)</label>
                    <input
                      className="input"
                      readOnly
                      disabled
                      value="Auto-assigned 4-digit ID (e.g. 9080)"
                      title="Unique 4-digit numeric Tenant ID is automatically generated on save"
                    />
                  </div>
                  <div className="form-field full">
                    <label>Legal / Business Name *</label>
                    <input
                      className="input"
                      required
                      placeholder="Acme Fintech Pvt Ltd"
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Custom Domain (Optional)</label>
                    <input
                      className="input"
                      placeholder="portal.acmepay.in"
                      value={form.domain}
                      onChange={(e) => setForm({ ...form, domain: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Primary Brand Colour</label>
                    <input
                      className="input"
                      type="color"
                      style={{ height: 39, padding: '0.2rem 0.35rem' }}
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Business Email *</label>
                    <input
                      className="input"
                      type="email"
                      required
                      placeholder="ops@acmepay.in"
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Business Mobile *</label>
                    <input
                      className="input"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      placeholder="10-digit mobile"
                      value={form.contactPhone}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          contactPhone: e.target.value.replace(/\D/g, '').slice(0, 10),
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle, #e5e7eb)', paddingTop: '0.85rem' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--primary)', marginBottom: '0.5rem' }}>
                  2. Plan &amp; Licensed Services
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Subscription Plan</label>
                    <select
                      className="select"
                      value={form.subscriptionPlan}
                      onChange={(e) =>
                        setForm({ ...form, subscriptionPlan: e.target.value as SubscriptionPlan })
                      }
                    >
                      <option value="STARTER">STARTER</option>
                      <option value="PROFESSIONAL">PROFESSIONAL</option>
                      <option value="ENTERPRISE">ENTERPRISE</option>
                      <option value="CUSTOM">CUSTOM</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Monthly Fee (₹)</label>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      value={form.monthlyFee}
                      onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-field full">
                    <label>Services Requested by Tenant Admin</label>
                    <div className="chip-row" style={{ marginTop: '0.25rem' }}>
                      {SERVICE_OPTIONS.map((svc) => {
                        const active = (form.enabledServices || []).includes(svc.code)
                        return (
                          <button
                            key={svc.code}
                            type="button"
                            className={`chip ${active ? 'active' : ''}`}
                            onClick={() => {
                              const current = form.enabledServices || []
                              const next = active
                                ? current.filter((c) => c !== svc.code)
                                : [...current, svc.code]
                              setForm({ ...form, enabledServices: next })
                            }}
                          >
                            {active ? '✓ ' : '+ '}
                            {svc.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle, #e5e7eb)', paddingTop: '0.85rem' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--primary)', marginBottom: '0.5rem' }}>
                  3. Tenant Admin Account (Created Automatically)
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Admin Full Name *</label>
                    <input
                      className="input"
                      required
                      placeholder="e.g. Rajesh Verma"
                      value={form.adminFullName}
                      onChange={(e) => setForm({ ...form, adminFullName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Admin User ID Prefix *</label>
                    <div style={{ display: 'flex', alignItems: 'stretch' }}>
                      <input
                        className="input"
                        required
                        minLength={3}
                        maxLength={30}
                        pattern="[a-z][a-z0-9._]{2,29}"
                        placeholder="e.g. uddhab"
                        value={form.adminUsername}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            adminUsername: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30),
                          })
                        }
                        style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0, flex: 1, minWidth: 0 }}
                      />
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '0 0.7rem',
                          background: 'var(--surface-secondary, #F4F1EA)',
                          border: '1px solid var(--border, #DCD5C6)',
                          borderLeft: 'none',
                          borderTopRightRadius: 10,
                          borderBottomRightRadius: 10,
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        +4-digit
                      </span>
                    </div>
                    <span style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      Final login ID: <code>{(form.adminUsername || 'admin') + '####'}</code>
                    </span>
                  </div>
                  <div className="form-field full">
                    <label>Initial Login Password (min 8 chars) *</label>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <input
                        className="input"
                        required
                        minLength={8}
                        placeholder="Set strong password or click Generate"
                        value={form.adminPassword}
                        onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                        style={{ flex: 1 }}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setForm({ ...form, adminPassword: generateStrongPassword() })}
                      >
                        <KeyRound size={14} /> Generate
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Building2 size={15} />
                {saving ? 'Onboarding…' : 'Onboard Tenant & Admin'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {onboardedKit ? (
        <Modal
          title={`${onboardedKit.brandName} · Onboarding Complete`}
          onClose={() => setOnboardedKit(null)}
          maxWidth={520}
        >
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Share these login details with the Tenant Admin so they can access their white-label portal,
              configure upstream providers, set commission slabs, and onboard Distributors.
            </div>
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
              <div className="receipt-row">
                <span>Tenant ID</span>
                <strong><code>{onboardedKit.tenantId}</code></strong>
              </div>
              <div className="receipt-row">
                <span>Portal Login URL</span>
                <strong style={{ fontSize: '0.78rem' }}>
                  {onboardedKit.domain
                    ? `https://${onboardedKit.domain}`
                    : 'https://nexpay-ten.vercel.app/login'}
                </strong>
              </div>
              <div className="receipt-row">
                <span>Admin Username</span>
                <strong>@{onboardedKit.adminUsername}</strong>
              </div>
              <div className="receipt-row">
                <span>Initial Password</span>
                <strong><code>{onboardedKit.adminPassword}</code></strong>
              </div>
              <div className="receipt-row">
                <span>Licensed Modules</span>
                <strong>{onboardedKit.services.join(', ')}</strong>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const loginUrl = onboardedKit.domain
                    ? `https://${onboardedKit.domain}`
                    : 'https://nexpay-ten.vercel.app/login'
                  const text =
                    `Welcome to ${onboardedKit.brandName} (NexPay Platform)\n` +
                    `Portal URL: ${loginUrl}\n` +
                    `Admin Username: ${onboardedKit.adminUsername}\n` +
                    `Password: ${onboardedKit.adminPassword}\n` +
                    `Enabled Services: ${onboardedKit.services.join(', ')}`
                  void navigator.clipboard?.writeText(text)
                  setKitCopied(true)
                }}
              >
                {kitCopied ? <Check size={14} /> : <Copy size={14} />}
                {kitCopied ? 'Copied Login Kit' : 'Copy Onboarding Kit'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setOnboardedKit(null)}>
                Done
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {subTarget ? (
        <Modal title={`Subscription: ${subTarget.brandName}`} onClose={() => setSubTarget(null)} maxWidth={440}>
          <form onSubmit={handleSaveSubscription}>
            <div className="form-grid">
              <div className="form-field">
                <label>Plan</label>
                <select
                  className="select"
                  value={subPlan}
                  onChange={(e) => setSubPlan(e.target.value as SubscriptionPlan)}
                >
                  <option value="STARTER">STARTER</option>
                  <option value="PROFESSIONAL">PROFESSIONAL</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                  <option value="CUSTOM">CUSTOM</option>
                </select>
              </div>
              <div className="form-field">
                <label>Status</label>
                <select
                  className="select"
                  value={subStatus}
                  onChange={(e) => setSubStatus(e.target.value as SubscriptionStatus)}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="TRIAL">TRIAL</option>
                  <option value="PAST_DUE">PAST_DUE</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
              <div className="form-field full">
                <label>Monthly Fee (₹)</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={subFee}
                  onChange={(e) => setSubFee(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setSubTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                Save Subscription
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {editTarget ? (
        <Modal title={`Edit Branding: ${editTarget.brandName}`} onClose={() => setEditTarget(null)} maxWidth={460}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              setSaving(true)
              try {
                await updateTenantBranding(editTarget.tenantId, {
                  brandName: editBrand,
                  primaryColor: editColor,
                  contactEmail: editEmail || undefined,
                  logoUrl: editLogo || undefined,
                })
                showToast(`Updated branding for ${editTarget.tenantId}`, 'success')
                setEditTarget(null)
                await load()
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Update failed')
              } finally {
                setSaving(false)
              }
            }}
          >
            <div className="form-grid">
              <div className="form-field">
                <label>Brand Name</label>
                <input className="input" required value={editBrand} onChange={(e) => setEditBrand(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Primary Colour</label>
                <input
                  className="input"
                  type="color"
                  style={{ height: 39, padding: '0.2rem 0.35rem' }}
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Logo URL (optional)</label>
                <input
                  className="input"
                  value={editLogo}
                  onChange={(e) => setEditLogo(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="form-field full">
                <label>Support Email</label>
                <input
                  className="input"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                Save Branding
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {statusTarget ? (
        <ConfirmModal
          title={statusTarget.status === 'ACTIVE' ? 'Suspend Tenant?' : 'Activate Tenant?'}
          message={
            statusTarget.status === 'ACTIVE'
              ? 'Suspending this tenant will block logins and transactions for all its users.'
              : 'Reactivating this tenant will restore portal access for its users.'
          }
          rows={[
            { label: 'Tenant ID', value: statusTarget.tenantId },
            { label: 'Brand Name', value: statusTarget.brandName },
            { label: 'Users', value: String(statusTarget.userCount) },
          ]}
          confirmLabel={statusTarget.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
          confirmTone={statusTarget.status === 'ACTIVE' ? 'danger' : 'primary'}
          busy={saving}
          onConfirm={() => void confirmToggleStatus()}
          onClose={() => setStatusTarget(null)}
        />
      ) : null}

      {pauseTarget ? (
        <Modal
          title={`Pause All Transactions (${pauseTarget.brandName})`}
          onClose={() => setPauseTarget(null)}
          maxWidth={480}
        >
          <div className="error-box" style={{ marginBottom: '0.9rem' }}>
            Users can still log in and view ledger/reports (read-only), but all recharges, bill payments,
            wallet top-ups, transfers, and fund requests will be blocked immediately. Retailers &amp;
            Distributors will be asked to contact their Admin.
          </div>
          <form onSubmit={handlePauseTransactions}>
            <div className="form-field">
              <label>Internal Pause Reason (visible to Tenant Admin &amp; Super Admin)</label>
              <input
                className="input"
                required
                placeholder="e.g. Compliance review / upstream maintenance / suspicious activity"
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setPauseTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={saving}>
                <ShieldAlert size={14} />
                {saving ? 'Pausing…' : 'Pause Transactions'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {treeTarget ? (
        <Modal
          title={`${treeTarget.brandName} · Network Hierarchy Tree`}
          onClose={() => setTreeTarget(null)}
          maxWidth={720}
        >
          {treeLoading ? (
            <SkeletonList count={4} />
          ) : !treeData ? null : (
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '0.6rem',
                }}
              >
                <div className="panel" style={{ padding: '0.7rem 0.9rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Tenant Admins</div>
                  <strong style={{ fontSize: '1.15rem' }}>{treeData.totalAdmins}</strong>
                </div>
                <div className="panel" style={{ padding: '0.7rem 0.9rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Distributors</div>
                  <strong style={{ fontSize: '1.15rem' }}>{treeData.totalDistributors}</strong>
                </div>
                <div className="panel" style={{ padding: '0.7rem 0.9rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Retailers</div>
                  <strong style={{ fontSize: '1.15rem' }}>{treeData.totalRetailers}</strong>
                </div>
              </div>

              <div className="panel" style={{ padding: '0.85rem 1rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldCheck size={15} color="var(--primary)" />
                  Tenant Admin(s)
                </div>
                {treeData.admins.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No Tenant Admin account created yet.</div>
                ) : (
                  <div style={{ display: 'grid', gap: '0.35rem' }}>
                    {treeData.admins.map((a) => (
                      <div key={a.userId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', alignItems: 'center' }}>
                        <div>
                          <strong>{a.fullName}</strong> <span style={{ color: 'var(--text-secondary)' }}>@{a.username}</span>
                          {a.mobile ? <span style={{ color: 'var(--text-secondary)' }}> · {a.mobile}</span> : null}
                        </div>
                        <StatusBadge status={a.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gap: '0.55rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Users size={15} color="var(--primary)" />
                  Distributors &amp; Retailer Tree ({treeData.distributors.length})
                </div>
                {treeData.distributors.length === 0 ? (
                  <div className="panel" style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    No distributors onboarded under this tenant yet.
                  </div>
                ) : (
                  treeData.distributors.map((d) => {
                    const isOpen = Boolean(expandedDist[d.distributorId])
                    return (
                      <div key={d.distributorId} className="panel" style={{ padding: '0.75rem 0.95rem' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDist((prev) => ({
                              ...prev,
                              [d.distributorId]: !prev[d.distributorId],
                            }))
                          }
                          style={{
                            width: '100%',
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                            <div>
                              <strong style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>{d.fullName}</strong>
                              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginLeft: 6 }}>
                                @{d.username} {d.mobile ? `· ${d.mobile}` : ''}
                              </span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span className="badge badge-info">{d.retailerCount} Retailers</span>
                            <StatusBadge status={d.status} />
                          </div>
                        </button>

                        {isOpen ? (
                          <div
                            style={{
                              marginTop: '0.6rem',
                              marginLeft: '1.1rem',
                              paddingLeft: '0.85rem',
                              borderLeft: '2px solid var(--border-subtle, #e5e7eb)',
                              display: 'grid',
                              gap: '0.4rem',
                            }}
                          >
                            {d.retailers.length === 0 ? (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                No retailers under this distributor yet.
                              </div>
                            ) : (
                              d.retailers.map((r) => (
                                <div
                                  key={r.retailerId}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: '0.8rem',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <Store size={13} color="var(--text-secondary)" />
                                    <span>
                                      <strong>{r.shopName}</strong>
                                      {r.city ? <span style={{ color: 'var(--text-secondary)' }}> · {r.city}</span> : null}
                                      {r.contactMobile ? <span style={{ color: 'var(--text-secondary)' }}> · {r.contactMobile}</span> : null}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    {r.kycVerified ? <span className="badge badge-ok">KYC</span> : null}
                                    <StatusBadge status={r.status} />
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        ) : null}
                      </div>
                    )
                  })
                )}
              </div>

              {treeData.directRetailers.length > 0 ? (
                <div className="panel" style={{ padding: '0.85rem 1rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '0.45rem' }}>
                    Direct Retailers ({treeData.directRetailers.length})
                  </div>
                  <div style={{ display: 'grid', gap: '0.35rem' }}>
                    {treeData.directRetailers.map((r) => (
                      <div key={r.retailerId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span><strong>{r.shopName}</strong> {r.contactMobile ? `· ${r.contactMobile}` : ''}</span>
                        <StatusBadge status={r.status} />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </Modal>
      ) : null}
    </div>
  )
}
