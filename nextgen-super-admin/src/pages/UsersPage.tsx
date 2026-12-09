import { useEffect, useState, type FormEvent } from 'react'
import { KeyRound, Lock, Plus, Search, Unlock, UserPlus, Wallet } from 'lucide-react'
import {
  adminTopupWallet,
  createUser,
  listTenants,
  listUsers,
  resetUserPassword,
  updateUserStatus,
} from '../api/admin'
import { Modal, StatusBadge } from '../components'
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
          <h1>Users &amp; Wallets</h1>
          <p>Manage distributors, retailers, staff, and direct wallet top-ups.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          Create User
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

        <div style={{ position: 'relative', minWidth: 230 }}>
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
            placeholder="Search name, username, mobile…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.3rem' }}
          />
        </div>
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
                <tr>
                  <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>Loading users…</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No users found.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>@{u.username}</div>
                    </td>
                    <td><code>{u.tenantId}</code></td>
                    <td><span className="badge badge-info">{u.role}</span></td>
                    <td>
                      <div>{u.mobile || '—'}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{u.email || ''}</div>
                    </td>
                    <td><StatusBadge status={u.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={() => setTopupUser(u)}
                        >
                          <Wallet size={13} />
                          Top-up
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setResetTarget(u)}
                        >
                          <KeyRound size={13} />
                          Reset PW
                        </button>
                        <button
                          type="button"
                          className={u.status === 'ACTIVE' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                          onClick={() => void handleToggleStatus(u)}
                        >
                          {u.status === 'ACTIVE' ? <Lock size={13} /> : <Unlock size={13} />}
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
        <Modal title="Create User" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field">
                <label>Tenant</label>
                <select
                  className="select"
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
              <div className="form-field">
                <label>Role</label>
                <select
                  className="select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  <option value="DISTRIBUTOR">DISTRIBUTOR</option>
                  <option value="RETAILER">RETAILER</option>
                  <option value="STAFF">STAFF</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <div className="form-field">
                <label>Username</label>
                <input
                  className="input"
                  required
                  minLength={3}
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Password (min 8)</label>
                <input
                  className="input"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Full Name</label>
                <input
                  className="input"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Mobile</label>
                <input
                  className="input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  placeholder="10-digit mobile"
                  value={form.mobile}
                  onChange={(e) =>
                    setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })
                  }
                />
              </div>
              <div className="form-field full">
                <label>Email</label>
                <input
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <UserPlus size={15} />
                {saving ? 'Creating…' : 'Create User'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {topupUser ? (
        <Modal
          title={`Top-up Wallet: ${topupUser.fullName}`}
          onClose={() => setTopupUser(null)}
          maxWidth={440}
        >
          <form onSubmit={handleTopup}>
            <div className="form-grid">
              <div className="form-field full">
                <label>Amount (₹)</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>UTR / Bank Reference (optional)</label>
                <input
                  className="input"
                  value={topupRef}
                  onChange={(e) => setTopupRef(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTopupUser(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={saving}>
                <Wallet size={15} />
                {saving ? 'Crediting…' : 'Credit Wallet'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {resetTarget ? (
        <Modal
          title={`Reset Password: @${resetTarget.username}`}
          onClose={() => setResetTarget(null)}
          maxWidth={420}
        >
          <form onSubmit={handleResetPassword}>
            <div className="form-field">
              <label>New Password (min 8 chars)</label>
              <input
                className="input"
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setResetTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                Reset Password
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
