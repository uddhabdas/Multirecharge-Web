import { useEffect, useState, type FormEvent } from 'react'
import { Building2, Plus, RefreshCw, Search, Settings2 } from 'lucide-react'
import {
  createTenant,
  listTenants,
  updateTenantStatus,
  updateTenantSubscription,
} from '../api/admin'
import { Modal, StatusBadge } from '../components'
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

export function TenantsPage() {
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TenantStatus | ''>('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<CreateTenantPayload>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [subTarget, setSubTarget] = useState<TenantSummary | null>(null)
  const [subPlan, setSubPlan] = useState<SubscriptionPlan>('PROFESSIONAL')
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>('ACTIVE')
  const [subFee, setSubFee] = useState('0')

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
      setNotice(`Tenant "${form.brandName}" created with defaults.`)
      setShowCreate(false)
      setForm(EMPTY_FORM)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create tenant')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(t: TenantSummary) {
    const next: TenantStatus = t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    setError(null)
    try {
      await updateTenantStatus(t.tenantId, next)
      setNotice(`Tenant ${t.tenantId} marked ${next}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status')
    }
  }

  function openSubscription(t: TenantSummary) {
    setSubTarget(t)
    setSubPlan(t.subscriptionPlan || 'STARTER')
    setSubStatus(t.subscriptionStatus || 'ACTIVE')
    setSubFee(String(t.monthlyFee ?? 0))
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
      setNotice(`Subscription updated for ${subTarget.tenantId}.`)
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
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      t.tenantId.toLowerCase().includes(q) ||
      t.brandName.toLowerCase().includes(q) ||
      t.businessName.toLowerCase().includes(q) ||
      (t.domain || '').toLowerCase().includes(q)
    )
  })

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
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="toolbar">
        <div style={{ position: 'relative', minWidth: 260, flex: '1 1 260px', maxWidth: 380 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '0.8rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
            }}
          />
          <input
            className="input"
            placeholder="Search tenant ID, brand, domain…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.3rem' }}
          />
        </div>
        <select
          className="select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TenantStatus | '')}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="SUSPENDED">SUSPENDED</option>
          <option value="TERMINATED">TERMINATED</option>
        </select>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tenant ID</th>
                <th>Brand</th>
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
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>Loading tenants…</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>No tenants found.</td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.tenantId}>
                    <td><code>{t.tenantId}</code></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 4,
                            background: t.primaryColor || '#6D28D9',
                            border: '1px solid var(--border)',
                            flexShrink: 0,
                          }}
                          title={`Primary: ${t.primaryColor || '#6D28D9'}`}
                        />
                        <div>
                          <strong>{t.brandName}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                            {t.businessName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.domain || '—'}</td>
                    <td><strong>{t.userCount}</strong></td>
                    <td>
                      <span className="badge badge-info">{t.subscriptionPlan || 'NONE'}</span>{' '}
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        ({t.subscriptionStatus || '—'})
                      </span>
                    </td>
                    <td><StatusBadge status={t.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openSubscription(t)}
                        >
                          <Settings2 size={13} />
                          Plan
                        </button>
                        {t.tenantId !== 'nextgen-super-admin' ? (
                          <button
                            type="button"
                            className={t.status === 'ACTIVE' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                            onClick={() => void handleToggleStatus(t)}
                          >
                            {t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showCreate ? (
        <Modal title="Onboard White-Label Tenant" onClose={() => setShowCreate(false)}>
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
                <label>Primary Brand Color</label>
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
                <label>Contact Phone</label>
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
        <Modal
          title={`Subscription: ${subTarget.brandName}`}
          onClose={() => setSubTarget(null)}
          maxWidth={460}
        >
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
    </div>
  )
}
