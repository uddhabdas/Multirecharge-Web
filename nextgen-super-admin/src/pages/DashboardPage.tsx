import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  PlugZap,
  Plus,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react'
import {
  fetchAdminDashboard,
  listTenants,
} from '../api/admin'
import { fetchHealth } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import {
  ActionMenu,
  inr,
  StatCard,
  StatusBadge,
} from '../components'
import type { AdminDashboard, TenantSummary } from '../types/api'

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [health, setHealth] = useState<'checking' | 'up' | 'down'>('checking')
  const [stats, setStats] = useState<AdminDashboard | null>(null)
  const [recentTenants, setRecentTenants] = useState<TenantSummary[]>([])
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [hideBalance, setHideBalance] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadAll = useCallback(async () => {
    setRefreshing(true)
    setError(null)
    try {
      const [hRes, dRes, tRes] = await Promise.allSettled([
        fetchHealth(),
        fetchAdminDashboard(),
        listTenants(),
      ])
      setHealth(hRes.status === 'fulfilled' ? 'up' : 'down')
      if (dRes.status === 'fulfilled') setStats(dRes.value)
      else setError(dRes.reason instanceof Error ? dRes.reason.message : 'Failed to load dashboard')
      if (tRes.status === 'fulfilled') setRecentTenants(tRes.value.slice(0, 5))
      setLastUpdated(new Date())
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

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
            <Link to="/tenants" className="btn btn-gold btn-sm" style={{ height: 38 }}>
              <Plus size={15} />
              Onboard Tenant
            </Link>
            <Link to="/users" className="btn btn-translucent btn-sm" style={{ height: 38 }}>
              <Users size={15} />
              Users &amp; Wallets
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
          <div className="kpi-row-3">
            <StatCard
              label="Total Users"
              value={stats ? stats.totalUsers : '—'}
              icon={<Users size={18} />}
              tone="purple"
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

      {/* Recent Tenants */}
      <div style={{ marginBottom: '1.15rem' }}>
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
                  <th>Distributors</th>
                  <th>Retailers</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentTenants.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>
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
                      <td><strong>{t.distributorCount ?? 0}</strong></td>
                      <td><strong>{t.retailerCount ?? 0}</strong></td>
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
                            {t.tenantId} · {t.distributorCount ?? 0} Dist · {t.retailerCount ?? 0} Ret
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
      </div>

      {/* Operations Shortcuts (Desktop) */}
      <section className="panel desktop-only">
        <div className="panel-header" style={{ marginBottom: '0.75rem' }}>
          <h2>Operations Shortcuts</h2>
        </div>
        <div className="shortcuts-grid">
          <Link to="/tenants" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><Building2 size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Tenants &amp; Tree</div>
                <div className="shortcut-sub">Onboard, hierarchy &amp; plans</div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-secondary)" />
          </Link>

          <Link to="/providers" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><PlugZap size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Service Access</div>
                <div className="shortcut-sub">Control allowed tenant modules</div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--text-secondary)" />
          </Link>

          <Link to="/users" className="shortcut-card">
            <div className="shortcut-left">
              <div className="stat-icon purple"><Users size={18} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="shortcut-title">Users &amp; Directory</div>
                <div className="shortcut-sub">Tenant admins, dist &amp; retailers</div>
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
    </div>
  )
}
