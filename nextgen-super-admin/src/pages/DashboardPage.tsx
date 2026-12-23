import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Percent,
  PlugZap,
  Plus,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react'
import {
  approveFundRequest,
  fetchAdminDashboard,
  listFundRequests,
  listTenants,
  rejectFundRequest,
  sendSecurityOtp,
} from '../api/admin'
import { fetchHealth } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import {
  ActionMenu,
  ConfirmModal,
  inr,
  Modal,
  StatCard,
  StatusBadge,
  useToast,
} from '../components'
import type { AdminDashboard, FundRequestItem, TenantSummary } from '../types/api'

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [health, setHealth] = useState<'checking' | 'up' | 'down'>('checking')
  const [stats, setStats] = useState<AdminDashboard | null>(null)
  const [recentTenants, setRecentTenants] = useState<TenantSummary[]>([])
  const [pendingRequests, setPendingRequests] = useState<FundRequestItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [hideBalance, setHideBalance] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject'
    item: FundRequestItem
  } | null>(null)
  const [notes, setNotes] = useState('')
  const [creditTpin, setCreditTpin] = useState('')
  const [creditOtp, setCreditOtp] = useState('')
  const [otpHint, setOtpHint] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const loadAll = useCallback(async () => {
    setRefreshing(true)
    setError(null)
    try {
      const [hRes, dRes, tRes, fRes] = await Promise.allSettled([
        fetchHealth(),
        fetchAdminDashboard(),
        listTenants(),
        listFundRequests('PENDING'),
      ])
      setHealth(hRes.status === 'fulfilled' ? 'up' : 'down')
      if (dRes.status === 'fulfilled') setStats(dRes.value)
      else setError(dRes.reason instanceof Error ? dRes.reason.message : 'Failed to load dashboard')
      if (tRes.status === 'fulfilled') setRecentTenants(tRes.value.slice(0, 5))
      if (fRes.status === 'fulfilled') setPendingRequests(fRes.value.content.slice(0, 5))
      setLastUpdated(new Date())
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  async function handleSendOtp() {
    try {
      const res = await sendSecurityOtp('CREDIT_GRANT', 'SMS')
      setOtpHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget}. Valid ${Math.round(res.expiresInSeconds / 60)} min.`,
      )
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to send OTP', 'error')
    }
  }

  async function executeFundAction() {
    if (!confirmAction) return
    setSaving(true)
    try {
      const { type, item } = confirmAction
      if (type === 'approve') {
        await approveFundRequest(item.id, {
          notes: notes.trim() || 'Approved by Super Admin',
          tpin: creditTpin.trim() || undefined,
          otp: creditOtp.trim(),
        })
        showToast(`Approved ${inr(item.amount)} for ${item.tenantId}`, 'success')
      } else {
        await rejectFundRequest(item.id, notes.trim() || 'Rejected by Super Admin')
        showToast(`Rejected request for ${item.tenantId}`, 'info')
      }
      setConfirmAction(null)
      setNotes('')
      setCreditTpin('')
      setCreditOtp('')
      setOtpHint(null)
      await loadAll()
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Action failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const firstName = (user?.fullName || user?.username || 'Admin').split(' ')[0]
  const greeting =
    new Date().getHours() < 12
      ? 'Good Morning'
      : new Date().getHours() < 17
        ? 'Good Afternoon'
        : 'Good Evening'

  return (
    <div>
      {/* Mobile Greeting */}
      <div className="mobile-only" style={{ marginBottom: '0.85rem' }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.18rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
          }}
        >
          {greeting}, {firstName}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          Platform Control Center
        </div>
      </div>

      {/* Desktop Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1>Platform Overview</h1>
          <span className={`badge ${health === 'up' ? 'badge-ok' : 'badge-warn'}`}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: health === 'up' ? 'var(--success)' : 'var(--warning)',
              }}
            />
            {health === 'checking' ? 'Checking…' : health === 'up' ? 'API Online' : 'API Offline'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Last Updated: {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void loadAll()}
            aria-label="Refresh dashboard"
            title="Refresh"
          >
            <RefreshCw size={15} className={refreshing ? 'spin' : undefined} />
          </button>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      {/* Top Split: Wallet Pool + KPI Cards */}
      <div className="dashboard-top-grid">
        <div className="hero-purple">
          <div className="hero-wallet-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div className="hero-wallet-icon">
                <Wallet size={20} />
              </div>
              <span style={{ fontSize: '0.86rem', fontWeight: 500, opacity: 0.92 }}>
                Platform Wallet Pool
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              style={{
                background: 'rgba(255,255,255,0.14)',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                width: 32,
                height: 32,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {hideBalance ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>

          <div>
            <div className="hero-wallet-balance">
              {hideBalance ? '₹ ••••••••' : stats ? inr(stats.totalPlatformWalletBalance) : '—'}
            </div>
            <div style={{ fontSize: '0.76rem', opacity: 0.84, marginTop: '0.25rem' }}>
              Available across {stats ? stats.activeTenants : '—'} active white-label tenants
            </div>
          </div>

          <div className="hero-wallet-actions">
            <Link to="/users" className="btn btn-gold btn-sm" style={{ height: 38 }}>
              <Plus size={15} />
              Add Money
            </Link>
            <Link to="/fund-requests" className="btn btn-translucent btn-sm" style={{ height: 38 }}>
              <CreditCard size={15} />
              Fund Request
            </Link>
          </div>
        </div>

        <div className="kpi-stack">
          <div className="kpi-row-3">
            <StatCard
              label="Active Tenants"
              value={stats ? stats.activeTenants : '—'}
              icon={<Building2 size={18} />}
              tone="purple"
            />
            <StatCard
              label="Total Tenants"
              value={stats ? stats.totalTenants : '—'}
              icon={<Building2 size={18} />}
              tone="purple"
            />
            <StatCard
              label="Today's Volume"
              value={stats ? inr(stats.todayVolume) : '—'}
              sub={stats ? `${stats.todayTransactionCount} txns` : undefined}
              icon={<Wallet size={18} />}
              tone="green"
            />
          </div>
          <div className="kpi-row-4">
            <StatCard
              label="Total Users"
              value={stats ? stats.totalUsers : '—'}
              icon={<Users size={18} />}
              tone="purple"
            />
            <StatCard
              label="Pending Requests"
              value={stats ? stats.pendingFundRequestCount : '—'}
              icon={<Clock size={18} />}
              tone="gold"
            />
            <StatCard
              label="Pending Txns"
              value={stats ? stats.pendingTransactionCount : '—'}
              icon={<CreditCard size={18} />}
              tone="magenta"
            />
            <StatCard
              label="Failed Txns"
              value={stats ? stats.failedTransactionCount : '—'}
              icon={<AlertTriangle size={18} />}
              tone="red"
            />
          </div>
        </div>
      </div>

      {/* Middle 2-Column Section: Recent Tenants & Pending Fund Requests */}
      <div className="grid-2" style={{ marginBottom: '1.15rem' }}>
        {/* Recent Tenants */}
        <section className="panel">
          <div className="panel-header">
            <h2>Recent Tenants</h2>
            <Link
              to="/tenants"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--primary)',
              }}
            >
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-wrap desktop-only">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tenant / Brand</th>
                  <th>Plan</th>
                  <th>Users</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentTenants.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>
                      No tenants found.
                    </td>
                  </tr>
                ) : (
                  recentTenants.map((t, idx) => (
                    <tr key={t.tenantId}>
                      <td style={{ color: 'var(--text-secondary)' }}>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: 999,
                              background: t.primaryColor || 'var(--primary)',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <strong>{t.brandName}</strong>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                              {t.tenantId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">{t.subscriptionPlan || 'NONE'}</span>
                      </td>
                      <td><strong>{t.userCount}</strong></td>
                      <td><StatusBadge status={t.status} /></td>
                      <td>
                        <ActionMenu
                          items={[
                            {
                              label: 'Manage Tenant',
                              onClick: () => navigate('/tenants'),
                            },
                            {
                              label: 'View Users',
                              onClick: () => navigate('/users'),
                            },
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
            {recentTenants.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>No tenants found.</div>
            ) : (
              <div className="admin-mobile-list">
                {recentTenants.map((t) => (
                  <div key={t.tenantId} className="mobile-card" onClick={() => navigate('/tenants')}>
                    <div className="mobile-card-row">
                      <div className="mobile-card-left">
                        <div
                          className="mobile-card-icon"
                          style={{
                            background: 'var(--surface-secondary)',
                            color: t.primaryColor || 'var(--primary)',
                          }}
                        >
                          <Building2 size={17} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ fontSize: '0.86rem' }}>{t.brandName}</strong>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                            {t.tenantId} · {t.userCount} Users
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Pending Fund Requests */}
        <section className="panel">
          <div className="panel-header">
            <h2>Pending Fund Requests ({stats?.pendingFundRequestCount ?? pendingRequests.length})</h2>
            <Link
              to="/fund-requests"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--primary)',
              }}
            >
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-wrap desktop-only">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tenant</th>
                  <th>Payment Mode</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>
                      No pending fund requests.
                    </td>
                  </tr>
                ) : (
                  pendingRequests.map((f, idx) => (
                    <tr key={f.id}>
                      <td style={{ color: 'var(--text-secondary)' }}>{idx + 1}</td>
                      <td><code>{f.tenantId}</code></td>
                      <td>
                        <span className="badge badge-info">{f.paymentMode}</span>
                        {f.bankReference ? (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                            UTR: {f.bankReference}
                          </div>
                        ) : null}
                      </td>
                      <td><strong>{inr(f.amount)}</strong></td>
                      <td><StatusBadge status={f.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setNotes('Approved by Super Admin')
                              setConfirmAction({ type: 'approve', item: f })
                            }}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              setNotes('Rejected by Super Admin')
                              setConfirmAction({ type: 'reject', item: f })
                            }}
                          >
                            Reject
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
            {pendingRequests.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                No pending fund requests.
              </div>
            ) : (
              <div className="admin-mobile-list">
                {pendingRequests.map((f) => (
                  <div key={f.id} className="mobile-card" onClick={() => navigate('/fund-requests')}>
                    <div className="mobile-card-row">
                      <div className="mobile-card-left">
                        <div className="mobile-card-icon">
                          <CreditCard size={17} />
                        </div>
                        <div>
                          <strong style={{ fontSize: '0.86rem' }}>{f.tenantId}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                            {inr(f.amount)} · {f.paymentMode}
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={f.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Operations Shortcuts (Desktop) */}
      <section className="panel desktop-only">
        <div className="panel-header" style={{ marginBottom: '0.75rem' }}>
          <h2>Operations Shortcuts</h2>
        </div>
        <div className="shortcuts-grid">
          <Link to="/users" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><Users size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Users &amp; Top-up</div>
                <div className="shortcut-sub">Create users, manage wallet</div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-secondary)" />
          </Link>

          <Link to="/providers" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><PlugZap size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Providers</div>
                <div className="shortcut-sub">Configure providers &amp; services</div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-secondary)" />
          </Link>

          <Link to="/commission" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><Percent size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Commission</div>
                <div className="shortcut-sub">Manage commission profiles</div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-secondary)" />
          </Link>

          <Link to="/reports" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><BarChart3 size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Reports &amp; CSV</div>
                <div className="shortcut-sub">Transactions, audit &amp; exports</div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-secondary)" />
          </Link>
        </div>
      </section>

      {confirmAction && confirmAction.type === 'approve' ? (
        <Modal title="Approve & Verify Credit Grant" onClose={() => setConfirmAction(null)} maxWidth={440}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void executeFundAction()
            }}
          >
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0, marginBottom: '0.85rem' }}>
              <div className="receipt-row"><span>Tenant</span><strong>{confirmAction.item.tenantId}</strong></div>
              <div className="receipt-row"><span>Amount</span><strong>{inr(confirmAction.item.amount)}</strong></div>
              <div className="receipt-row"><span>Payment Mode</span><strong>{confirmAction.item.paymentMode}</strong></div>
              <div className="receipt-row"><span>UTR / Reference</span><strong>{confirmAction.item.bankReference || '—'}</strong></div>
            </div>
            <div className="form-field" style={{ marginBottom: '0.75rem' }}>
              <label>Review Notes</label>
              <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="security-verify-box">
              <div className="security-verify-header">
                <span className="security-verify-title">Security Verification</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleSendOtp()}>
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
                  value={creditTpin}
                  onChange={(e) => setCreditTpin(e.target.value)}
                  placeholder="Enter T-PIN if enabled on your account"
                />
              </div>
              {otpHint ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>{otpHint}</div>
              ) : null}
              <div className="form-field">
                <label>Verification OTP</label>
                <input
                  className="input"
                  required
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  value={creditOtp}
                  onChange={(e) => setCreditOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmAction(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Approving…' : 'Approve & Credit'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmAction && confirmAction.type === 'reject' ? (
        <ConfirmModal
          title="Reject Fund Request?"
          message="Are you sure you want to reject this fund request?"
          rows={[
            { label: 'Tenant', value: confirmAction.item.tenantId },
            { label: 'Amount', value: inr(confirmAction.item.amount) },
            { label: 'Payment Mode', value: confirmAction.item.paymentMode },
            { label: 'UTR / Reference', value: confirmAction.item.bankReference || '—' },
          ]}
          notesLabel="Review Notes"
          notes={notes}
          onNotesChange={setNotes}
          confirmLabel="Reject"
          confirmTone="danger"
          busy={saving}
          onConfirm={() => void executeFundAction()}
          onClose={() => setConfirmAction(null)}
        />
      ) : null}
    </div>
  )
}
