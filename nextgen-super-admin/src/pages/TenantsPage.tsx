import { useEffect, useState, type FormEvent } from 'react'
import { Building2, Palette, Plus, Power, RefreshCw, Search, Settings2, ShieldAlert, ShieldCheck } from 'lucide-react'
import {
  createTenant,
  enableTenantTransactions,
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
} from '../types/api'

const EMPTY_FORM: CreateTenantPayload = {
  tenantId: '',
  businessName: '',
  brandName: '',
  domain: '',
  primaryColor: '#6D28D9',
  secondaryColor: '#F59E0B',
  contactEmail: '',
  contactPhone: '',
  subscriptionPlan: 'PROFESSIONAL',
  monthlyFee: 1999,
  adminUsername: '',
  adminPassword: '',
  adminFullName: '',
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
      await createTenant({
        ...form,
        tenantId: form.tenantId.trim().toLowerCase(),
        domain: form.domain?.trim() || undefined,
        adminUsername: form.adminUsername?.trim() || undefined,
        adminPassword: form.adminPassword || undefined,
        adminFullName: form.adminFullName?.trim() || undefined,
      })
      showToast(`Tenant "${form.brandName}" created`, 'success')
      setShowCreate(false)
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
                <th>Users</th>
                <th>Subscription</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading tenants…</td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>No tenants found.</td>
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
                    <td><strong>{t.userCount}</strong></td>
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
                          {t.subscriptionPlan || 'NONE'} · {t.userCount} Users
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
        <Modal title="Create White-Label Tenant" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field">
                <label>Tenant ID (slug)</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. acme-pay"
                  value={form.tenantId}
                  onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Brand Name</label>
                <input
                  className="input"
                  required
                  placeholder="AcmePay"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label>Legal / Business Name</label>
                <input
                  className="input"
                  required
                  placeholder="Acme Fintech Pvt Ltd"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Custom Domain</label>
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
                <label>Contact Email</label>
                <input
                  className="input"
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Phone</label>
                <input
                  className="input"
                  type="tel"
                  inputMode="numeric"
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
              <div className="form-field">
                <label>Initial Distributor Username (optional)</label>
                <input
                  className="input"
                  value={form.adminUsername}
                  onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Initial Password (min 8 chars)</label>
                <input
                  className="input"
                  type="password"
                  minLength={8}
                  value={form.adminPassword}
                  onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Building2 size={15} />
                {saving ? 'Creating…' : 'Create Tenant'}
              </button>
            </div>
          </form>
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
    </div>
  )
}
