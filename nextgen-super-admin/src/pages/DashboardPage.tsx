import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  Clock,
  CreditCard,
  Percent,
  PlugZap,
  Users,
  Wallet,
} from 'lucide-react'
import { fetchAdminDashboard, listFundRequests, listTenants } from '../api/admin'
import { fetchHealth } from '../api/auth'
import { inr, StatCard, StatusBadge } from '../components'
import type { AdminDashboard, FundRequestItem, TenantSummary } from '../types/api'

export function DashboardPage() {
  const [health, setHealth] = useState<'checking' | 'up' | 'down'>('checking')
  const [stats, setStats] = useState<AdminDashboard | null>(null)
  const [recentTenants, setRecentTenants] = useState<TenantSummary[]>([])
  const [pendingRequests, setPendingRequests] = useState<FundRequestItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchHealth()
      .then(() => alive && setHealth('up'))
      .catch(() => alive && setHealth('down'))
    fetchAdminDashboard()
      .then((d) => alive && setStats(d))
      .catch((e: Error) => alive && setError(e.message))
    listTenants()
      .then((t) => alive && setRecentTenants(t.slice(0, 5)))
      .catch(() => undefined)
    listFundRequests('PENDING')
      .then((p) => alive && setPendingRequests(p.content.slice(0, 5)))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Platform Overview</h1>
          <p>Monitor white-label tenants, transactions, wallets, and pending approvals.</p>
        </div>
        <span className={health === 'up' ? 'badge badge-ok' : 'badge badge-warn'}>
          <Activity size={13} />
          API: {health === 'checking' ? 'Checking…' : health === 'up' ? 'Online' : 'Offline'}
        </span>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="hero-purple" style={{ marginBottom: '1.25rem' }}>
        <div>
          <div style={{ fontSize: '0.82rem', opacity: 0.85, fontWeight: 500 }}>Platform Wallet Pool</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700, marginTop: '0.2rem' }}>
            {stats ? inr(stats.totalPlatformWalletBalance) : '—'}
          </div>
          <div style={{ fontSize: '0.82rem', opacity: 0.85, marginTop: '0.2rem' }}>
            Across {stats ? stats.activeTenants : '—'} active white-label tenants
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link to="/fund-requests" className="btn btn-gold">
            <CreditCard size={16} />
            Review Fund Requests ({stats?.pendingFundRequestCount ?? 0})
          </Link>
          <Link
            to="/tenants"
            className="btn"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' }}
          >
            <Building2 size={16} />
            Manage Tenants
          </Link>
        </div>
      </div>

      <div className="grid-stats">
        <StatCard
          label="Active / Total Tenants"
          value={stats ? `${stats.activeTenants} / ${stats.totalTenants}` : '—'}
          icon={<Building2 size={20} />}
          tone="purple"
        />
        <StatCard
          label="Today Volume"
          value={stats ? inr(stats.todayVolume) : '—'}
          sub={`${stats?.todayTransactionCount ?? 0} total txns`}
          icon={<Wallet size={20} />}
          tone="gold"
        />
        <StatCard
          label="Total Users"
          value={stats ? stats.totalUsers : '—'}
          icon={<Users size={20} />}
          tone="green"
        />
        <StatCard
          label="Pending Fund Requests"
          value={stats ? stats.pendingFundRequestCount : '—'}
          icon={<CreditCard size={20} />}
          tone="magenta"
        />
      </div>

      <div className="grid-stats">
        <StatCard
          label="Pending Transactions"
          value={stats ? stats.pendingTransactionCount : '—'}
          icon={<Clock size={20} />}
          tone="gold"
        />
        <StatCard
          label="Failed Transactions"
          value={stats ? stats.failedTransactionCount : '—'}
          icon={<AlertTriangle size={20} />}
          tone="red"
        />
        <div className="stat-card" style={{ gridColumn: 'span 2' }}>
          <div className="stat-card-body" style={{ width: '100%' }}>
            <span className="stat-label">Operations Shortcuts</span>
            <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
              <Link to="/users" className="btn btn-ghost btn-sm">
                <Users size={14} /> Users &amp; Top-up
              </Link>
              <Link to="/providers" className="btn btn-ghost btn-sm">
                <PlugZap size={14} /> Providers
              </Link>
              <Link to="/commission" className="btn btn-ghost btn-sm">
                <Percent size={14} /> Commission
              </Link>
              <Link to="/reports" className="btn btn-ghost btn-sm">
                <BarChart3 size={14} /> Reports &amp; CSV
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <h2>Recent Tenants</h2>
            <Link to="/tenants" className="btn btn-ghost btn-sm">
              View All <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Brand</th>
                  <th>Plan</th>
                  <th>Users</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTenants.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>
                      No tenants loaded.
                    </td>
                  </tr>
                ) : (
                  recentTenants.map((t) => (
                    <tr key={t.tenantId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 999,
                              background: t.primaryColor || 'var(--primary)',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <strong>{t.brandName}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{t.tenantId}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">{t.subscriptionPlan || 'NONE'}</span>
                      </td>
                      <td>{t.userCount}</td>
                      <td>
                        <StatusBadge status={t.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Pending Fund Requests</h2>
            <Link to="/fund-requests" className="btn btn-ghost btn-sm">
              Review All <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Mode</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>
                      No pending fund requests.
                    </td>
                  </tr>
                ) : (
                  pendingRequests.map((f) => (
                    <tr key={f.id}>
                      <td><code>{f.tenantId}</code></td>
                      <td><span className="badge badge-info">{f.paymentMode}</span></td>
                      <td><strong>{inr(f.amount)}</strong></td>
                      <td><StatusBadge status={f.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
