import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { KeyRound, Lock, Plus, Search, Unlock, UserPlus, Wallet } from 'lucide-react'
import {
  adminTopupWallet,
  createUser,
  listTenants,
  listUsers,
  resetUserPassword,
  sendSecurityOtp,
  updateUserStatus,
} from '../api/admin'
import {
  ActionMenu,
  ConfirmModal,
  inr,
  Modal,
  Pagination,
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type {
  CreateUserPayload,
  Role,
  TenantSummary,
  UserStatus,
  UserSummary,
} from '../types/api'

const EMPTY_USER: CreateUserPayload = {
  tenantId: '',
  username: '',
  password: '',
  fullName: '',
  email: '',
  mobile: '',
  role: 'DISTRIBUTOR',
}

export function UsersPage() {
  const { showToast } = useToast()
  const [users, setUsers] = useState<UserSummary[]>([])
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [tenantFilter, setTenantFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<CreateUserPayload>(EMPTY_USER)
  const [saving, setSaving] = useState(false)

  const [topupUser, setTopupUser] = useState<UserSummary | null>(null)
  const [topupAmount, setTopupAmount] = useState('5000')
  const [topupRef, setTopupRef] = useState('')
  const [topupTpin, setTopupTpin] = useState('')
  const [topupOtp, setTopupOtp] = useState('')
  const [topupOtpHint, setTopupOtpHint] = useState<string | null>(null)
  const [confirmTopup, setConfirmTopup] = useState(false)

  const [resetTarget, setResetTarget] = useState<UserSummary | null>(null)
  const [newPassword, setNewPassword] = useState('')

  const [statusTarget, setStatusTarget] = useState<UserSummary | null>(null)

  const load = useCallback(
    async (targetPage = page) => {
      setLoading(true)
      setError(null)
      try {
        const [uPage, tList] = await Promise.all([
          listUsers({
            tenantId: tenantFilter || undefined,
            role: roleFilter,
            search: search.trim() || undefined,
            page: targetPage,
            size: 25,
          }),
          listTenants(),
        ])
        setUsers(uPage.content)
        setTotalPages(Math.max(uPage.totalPages, 1))
        setTotalElements(uPage.totalElements)
        setTenants(tList)
        setForm((prev) => ({
          ...prev,
          tenantId: prev.tenantId || tList[0]?.tenantId || 'demo-tenant',
        }))
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load users')
      } finally {
        setLoading(false)
      }
    },
    [tenantFilter, roleFilter, search, page],
  )

  useEffect(() => {
    void load(page)
  }, [tenantFilter, roleFilter, page])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createUser(form)
      showToast(`User "${form.username}" created`, 'success')
      setShowCreate(false)
      setForm({ ...EMPTY_USER, tenantId: tenants[0]?.tenantId || 'demo-tenant' })
      await load(0)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create user')
    } finally {
      setSaving(false)
    }
  }

  async function confirmToggleStatus() {
    if (!statusTarget) return
    const next: UserStatus = statusTarget.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    setSaving(true)
    try {
      await updateUserStatus(statusTarget.id, next)
      showToast(`User @${statusTarget.username} is now ${next}`, 'success')
      setStatusTarget(null)
      await load(page)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update status', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleSendTopupOtp() {
    try {
      const res = await sendSecurityOtp('CREDIT_GRANT', 'SMS')
      setTopupOtpHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget}. Valid ${Math.round(res.expiresInSeconds / 60)} min.`,
      )
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to send OTP', 'error')
    }
  }

  async function executeTopup() {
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
        tpin: topupTpin.trim() || undefined,
        otp: topupOtp.trim(),
      })
      showToast(`Credited ${inr(Number(topupAmount))} to ${topupUser.fullName}`, 'success')
      setConfirmTopup(false)
      setTopupUser(null)
      setTopupRef('')
      setTopupTpin('')
      setTopupOtp('')
      setTopupOtpHint(null)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Wallet top-up failed', 'error')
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
      showToast(`Password reset for @${resetTarget.username}`, 'success')
      setResetTarget(null)
      setNewPassword('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Password reset failed')
    } finally {
      setSaving(false)
    }
  }

  function getInitials(name: string) {
    return name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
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

      <div className="toolbar">
        <div className="search-input-wrap">
          <Search size={15} className="search-input-icon" />
          <input
            className="input"
            placeholder="Search user by name, username, mobile…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(0)
                void load(0)
              }
            }}
            style={{ width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>

        <select
          className="select"
          value={tenantFilter}
          onChange={(e) => {
            setTenantFilter(e.target.value)
            setPage(0)
          }}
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
          onChange={(e) => {
            setRoleFilter(e.target.value as Role | '')
            setPage(0)
          }}
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          <option value="DISTRIBUTOR">DISTRIBUTOR</option>
          <option value="RETAILER">RETAILER</option>
          <option value="STAFF">STAFF</option>
        </select>

        <button
          type="button"
          className="btn btn-ghost btn-sm desktop-only"
          onClick={() => {
            setPage(0)
            void load(0)
          }}
        >
          Search
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Full Name</th>
                <th>Username</th>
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
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading users…</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>No users found.</td>
                </tr>
              ) : (
                users.map((u, idx) => (
                  <tr key={u.id}>
                    <td style={{ color: 'var(--text-secondary)' }}>{page * 25 + idx + 1}</td>
                    <td><strong>{u.fullName}</strong></td>
                    <td style={{ color: 'var(--text-secondary)' }}>@{u.username}</td>
                    <td><code>{u.tenantId}</code></td>
                    <td><span className="badge badge-info">{u.role}</span></td>
                    <td>
                      <div>{u.mobile || '—'}</div>
                      {u.email ? (
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>{u.email}</div>
                      ) : null}
                    </td>
                    <td><StatusBadge status={u.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={() => {
                            setTopupUser(u)
                            setConfirmTopup(false)
                          }}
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
                          onClick={() => setStatusTarget(u)}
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

        <div className="mobile-only">
          {loading ? (
            <SkeletonList count={4} />
          ) : users.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>No users found.</div>
          ) : (
            <div className="admin-mobile-list">
              {users.map((u) => (
                <div key={u.id} className="mobile-card">
                  <div className="mobile-card-row">
                    <div className="mobile-card-left">
                      <div className="mobile-card-icon" style={{ borderRadius: 999 }}>
                        {getInitials(u.fullName || u.username)}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: '0.88rem' }}>{u.fullName}</strong>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          @{u.username} · {u.tenantId}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                          {u.role} {u.mobile ? `· ${u.mobile}` : ''}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <StatusBadge status={u.status} />
                      <ActionMenu
                        items={[
                          {
                            label: 'Wallet Top-up',
                            icon: <Wallet size={14} />,
                            onClick: () => {
                              setTopupUser(u)
                              setConfirmTopup(false)
                            },
                          },
                          {
                            label: 'Reset Password',
                            icon: <KeyRound size={14} />,
                            onClick: () => setResetTarget(u),
                          },
                          {
                            label: u.status === 'ACTIVE' ? 'Lock User' : 'Activate User',
                            icon: u.status === 'ACTIVE' ? <Lock size={14} /> : <Unlock size={14} />,
                            danger: u.status === 'ACTIVE',
                            onClick: () => setStatusTarget(u),
                          },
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
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={25}
          onPageChange={setPage}
        />
      </section>

      <div className="mobile-sticky-cta">
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          Create User
        </button>
      </div>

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

      {topupUser && !confirmTopup ? (
        <Modal
          title={`Wallet Top-up: ${topupUser.fullName}`}
          onClose={() => setTopupUser(null)}
          maxWidth={440}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setConfirmTopup(true)
            }}
          >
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
                  placeholder="e.g. UTR123456789"
                />
              </div>
              <div className="form-field full">
                <div className="security-verify-box" style={{ marginBottom: 0 }}>
                  <div className="security-verify-header">
                    <span className="security-verify-title">Security Verification</span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleSendTopupOtp()}>
                      Send OTP
                    </button>
                  </div>
                  <div className="form-field" style={{ marginBottom: '0.65rem' }}>
                    <label>Transaction PIN (T-PIN)</label>
                    <input
                      className="input"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={topupTpin}
                      onChange={(e) => setTopupTpin(e.target.value)}
                      placeholder="Enter T-PIN if enabled on your account"
                    />
                  </div>
                  {topupOtpHint ? (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                      {topupOtpHint}
                    </div>
                  ) : null}
                  <div className="form-field">
                    <label>Verification OTP</label>
                    <input
                      className="input"
                      required
                      inputMode="numeric"
                      minLength={6}
                      maxLength={6}
                      value={topupOtp}
                      onChange={(e) => setTopupOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit OTP"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTopupUser(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold">
                <Wallet size={15} />
                Review Top-up
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {topupUser && confirmTopup ? (
        <ConfirmModal
          title="Confirm Wallet Top-up"
          message="Are you sure you want to credit this user's wallet?"
          rows={[
            { label: 'User', value: `${topupUser.fullName} (@${topupUser.username})` },
            { label: 'Tenant', value: topupUser.tenantId },
            { label: 'Amount', value: inr(Number(topupAmount)) },
            { label: 'UTR / Reference', value: topupRef || '—' },
          ]}
          confirmLabel="Confirm Credit"
          confirmTone="gold"
          busy={saving}
          onConfirm={() => void executeTopup()}
          onClose={() => setConfirmTopup(false)}
        />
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

      {statusTarget ? (
        <ConfirmModal
          title={statusTarget.status === 'ACTIVE' ? 'Lock User?' : 'Activate User?'}
          message={
            statusTarget.status === 'ACTIVE'
              ? 'Locking this account will prevent the user from signing in.'
              : 'Activating this account will restore user login access.'
          }
          rows={[
            { label: 'User', value: `${statusTarget.fullName} (@${statusTarget.username})` },
            { label: 'Tenant', value: statusTarget.tenantId },
            { label: 'Role', value: statusTarget.role },
          ]}
          confirmLabel={statusTarget.status === 'ACTIVE' ? 'Lock User' : 'Activate User'}
          confirmTone={statusTarget.status === 'ACTIVE' ? 'danger' : 'primary'}
          busy={saving}
          onConfirm={() => void confirmToggleStatus()}
          onClose={() => setStatusTarget(null)}
        />
      ) : null}
    </div>
  )
}
