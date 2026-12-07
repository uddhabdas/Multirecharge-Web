import { useEffect, useState, type FormEvent } from 'react'
import {
  adminTopupWallet,
  createUser,
  listTenants,
  listUsers,
  resetUserPassword,
  updateUserStatus,
} from '../api/admin'
import type {
  CreateUserPayload,
  Role,
  TenantSummary,
  UserStatus,
  UserSummary,
} from '../types/api'

const EMPTY_USER: CreateUserPayload = {
  tenantId: 'demo-tenant',
  username: '',
  password: '',
  fullName: '',
  email: '',
  mobile: '',
  role: 'DISTRIBUTOR',
}

export function UsersPage() {
  const [users, setUsers] = useState<UserSummary[]>([])
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [tenantFilter, setTenantFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<CreateUserPayload>(EMPTY_USER)
  const [saving, setSaving] = useState(false)

  const [topupUser, setTopupUser] = useState<UserSummary | null>(null)
  const [topupAmount, setTopupAmount] = useState('5000')
  const [topupRef, setTopupRef] = useState('')

  const [resetTarget, setResetTarget] = useState<UserSummary | null>(null)
  const [newPassword, setNewPassword] = useState('')

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [uPage, tList] = await Promise.all([
        listUsers({ tenantId: tenantFilter || undefined, role: roleFilter, search }),
        listTenants(),
      ])
      setUsers(uPage.content)
      setTenants(tList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [tenantFilter, roleFilter])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createUser(form)
      setNotice(`User "${form.username}" created.`)
      setShowCreate(false)
      setForm(EMPTY_USER)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create user')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(u: UserSummary) {
    const next: UserStatus = u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    setError(null)
    try {
      await updateUserStatus(u.id, next)
      setNotice(`User ${u.username} is now ${next}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status')
    }
  }

  async function handleTopup(e: FormEvent) {
    e.preventDefault()
    if (!topupUser) return
    setSaving(true)
    setError(null)
    try {
      const ownerType = topupUser.retailerId
        ? 'RETAILER'
        : topupUser.distributorId
          ? 'DISTRIBUTOR'
          : 'USER'
      const ownerId = topupUser.retailerId || topupUser.distributorId || topupUser.id
      await adminTopupWallet({
        tenantId: topupUser.tenantId,
        ownerType,
        ownerId,
        amount: Number(topupAmount),
        referenceNumber: topupRef || undefined,
        narration: `Admin topup to ${topupUser.username}`,
      })
      setNotice(`Credited ₹${topupAmount} to ${topupUser.username}'s wallet.`)
      setTopupUser(null)
      setTopupRef('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Wallet top-up failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault()
    if (!resetTarget) return
    setSaving(true)
    setError(null)
    try {
      await resetUserPassword(resetTarget.id, newPassword)
      setNotice(`Password reset for ${resetTarget.username}.`)
      setResetTarget(null)
      setNewPassword('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Password reset failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Users & Wallets</h1>
          <p>Manage distributors, retailers, staff, and direct wallet top-ups.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Create user
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="toolbar">
        <select
          className="select"
          value={tenantFilter}
          onChange={(e) => setTenantFilter(e.target.value)}
        >
          <option value="">All Tenants</option>
          {tenants.map((t) => (
            <option key={t.tenantId} value={t.tenantId}>
              {t.brandName} ({t.tenantId})
            </option>
          ))}
        </select>
        <select
          className="select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as Role | '')}
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          <option value="DISTRIBUTOR">DISTRIBUTOR</option>
          <option value="RETAILER">RETAILER</option>
          <option value="STAFF">STAFF</option>
        </select>
        <input
          className="input"
          placeholder="Search name, username, mobile…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          Search
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Tenant</th>
                <th>Role</th>
                <th>Contact</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="muted">Loading users…</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="muted">No users found.</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>@{u.username}</div>
                    </td>
                    <td><code>{u.tenantId}</code></td>
                    <td><span className="badge badge-info">{u.role}</span></td>
                    <td className="muted">
                      {u.mobile || '—'}
                      <div style={{ fontSize: '0.78rem' }}>{u.email || ''}</div>
                    </td>
                    <td>
                      <span className={u.status === 'ACTIVE' ? 'badge badge-ok' : 'badge badge-warn'}>
                        {u.status}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setTopupUser(u)}
                        >
                          Top-up
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setResetTarget(u)}
                        >
                          Reset PW
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-ghost'}`}
                          onClick={() => void handleToggleStatus(u)}
                        >
                          {u.status === 'ACTIVE' ? 'Lock' : 'Activate'}
                        </button>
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
              <h2>Create User</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>
                Close
              </button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Tenant</label>
                <select
                  value={form.tenantId}
                  onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                >
                  {tenants.map((t) => (
                    <option key={t.tenantId} value={t.tenantId}>
                      {t.brandName} ({t.tenantId})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  <option value="DISTRIBUTOR">DISTRIBUTOR</option>
                  <option value="RETAILER">RETAILER</option>
                  <option value="STAFF">STAFF</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <div className="field">
                <label>Username</label>
                <input
                  required
                  minLength={3}
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Password (min 8)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Full Name</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Mobile</label>
                <input
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                />
              </div>
              <div className="field full">
                <label>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Create</button>
            </div>
          </form>
        </div>
      ) : null}

      {topupUser ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleTopup} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2>Top-up: {topupUser.fullName}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTopupUser(null)}>Close</button>
            </div>
            <div className="field">
              <label>Amount (₹)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                required
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
              />
            </div>
            <div className="field">
              <label>UTR / Bank Reference</label>
              <input
                placeholder="Optional reference number"
                value={topupRef}
                onChange={(e) => setTopupRef(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTopupUser(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Credit Wallet</button>
            </div>
          </form>
        </div>
      ) : null}

      {resetTarget ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleResetPassword} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2>Reset Password: @{resetTarget.username}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setResetTarget(null)}>Close</button>
            </div>
            <div className="field">
              <label>New Password (min 8 chars)</label>
              <input
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setResetTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Reset</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
