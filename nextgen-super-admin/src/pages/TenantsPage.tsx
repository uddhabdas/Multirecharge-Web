import { useEffect, useState, type FormEvent } from 'react'
import {
  createTenant,
  listTenants,
  updateTenantStatus,
  updateTenantSubscription,
} from '../api/admin'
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
  primaryColor: '#0f766e',
  secondaryColor: '#14b8a6',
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
          <p>White-label brands, custom domains, and SaaS subscriptions.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Create tenant
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="toolbar">
        <input
          className="input"
          placeholder="Search tenant ID, brand, domain…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 260 }}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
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
                <tr><td colSpan={7} className="muted">Loading tenants…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="muted">No tenants found.</td></tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.tenantId}>
                    <td><code>{t.tenantId}</code></td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 10,
                          height: 10,
                          borderRadius: 3,
                          background: t.primaryColor || '#0f766e',
                          marginRight: 8,
                        }}
                      />
                      <strong>{t.brandName}</strong>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>{t.businessName}</div>
                    </td>
                    <td className="muted">{t.domain || '—'}</td>
                    <td>{t.userCount}</td>
                    <td>
                      <span className="badge badge-info">{t.subscriptionPlan || 'NONE'}</span>{' '}
                      <span className="muted" style={{ fontSize: '0.78rem' }}>
                        ({t.subscriptionStatus || '—'})
                      </span>
                    </td>
                    <td>
                      <span className={t.status === 'ACTIVE' ? 'badge badge-ok' : 'badge badge-danger'}>
                        {t.status}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openSubscription(t)}
                        >
                          Plan
                        </button>
                        {t.tenantId !== 'nextgen-super-admin' ? (
                          <button
                            type="button"
                            className={`btn btn-sm ${t.status === 'ACTIVE' ? 'btn-danger' : 'btn-ghost'}`}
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
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleCreate}>
            <div className="modal-header">
              <h2>Onboard White-Label Tenant</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>
                Close
              </button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Tenant ID (slug)</label>
                <input
                  required
                  placeholder="e.g. citypay"
                  value={form.tenantId}
                  onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Brand Name</label>
                <input
                  required
                  placeholder="CityPay"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                />
              </div>
              <div className="field full">
                <label>Legal / Business Name</label>
                <input
                  required
                  placeholder="CityPay Fintech Pvt Ltd"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Custom Domain</label>
                <input
                  placeholder="portal.citypay.in"
                  value={form.domain}
                  onChange={(e) => setForm({ ...form, domain: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Primary Color</label>
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  style={{ height: 42, padding: 4 }}
                />
              </div>
              <div className="field">
                <label>Contact Email</label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Contact Phone</label>
                <input
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Subscription Plan</label>
                <select
                  value={form.subscriptionPlan}
                  onChange={(e) => setForm({ ...form, subscriptionPlan: e.target.value as SubscriptionPlan })}
                >
                  <option value="STARTER">STARTER</option>
                  <option value="PROFESSIONAL">PROFESSIONAL</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                  <option value="CUSTOM">CUSTOM</option>
                </select>
              </div>
              <div className="field">
                <label>Monthly Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.monthlyFee}
                  onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label>Initial Distributor Username (optional)</label>
                <input
                  placeholder="admin_citypay"
                  value={form.adminUsername}
                  onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Initial Password (min 8 chars)</label>
                <input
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
                {saving ? 'Creating…' : 'Create Tenant'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {subTarget ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleSaveSubscription} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2>Subscription: {subTarget.brandName}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubTarget(null)}>
                Close
              </button>
            </div>
            <div className="field">
              <label>Plan</label>
              <select value={subPlan} onChange={(e) => setSubPlan(e.target.value as SubscriptionPlan)}>
                <option value="STARTER">STARTER</option>
                <option value="PROFESSIONAL">PROFESSIONAL</option>
                <option value="ENTERPRISE">ENTERPRISE</option>
                <option value="CUSTOM">CUSTOM</option>
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={subStatus} onChange={(e) => setSubStatus(e.target.value as SubscriptionStatus)}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="TRIAL">TRIAL</option>
                <option value="PAST_DUE">PAST_DUE</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <div className="field">
              <label>Monthly Fee (₹)</label>
              <input type="number" min={0} value={subFee} onChange={(e) => setSubFee(e.target.value)} />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setSubTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Save</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
