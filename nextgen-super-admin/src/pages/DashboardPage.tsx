import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchAdminDashboard } from '../api/admin'
import { fetchHealth } from '../api/auth'
import type { AdminDashboard } from '../types/api'

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(v ?? 0)
}

export function DashboardPage() {
  const [health, setHealth] = useState<'checking' | 'up' | 'down'>('checking')
  const [stats, setStats] = useState<AdminDashboard | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchHealth()
      .then(() => alive && setHealth('up'))
      .catch(() => alive && setHealth('down'))
    fetchAdminDashboard()
      .then((d) => alive && setStats(d))
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Platform overview</h1>
          <p>Monitor white-label tenants, transactions, wallets, and pending approvals.</p>
        </div>
        <span className={health === 'up' ? 'badge badge-ok' : 'badge badge-warn'}>
          API: {health === 'checking' ? 'Checking…' : health === 'up' ? 'Online' : 'Offline'}
        </span>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="grid-stats">
        <div className="stat">
          <div className="label">Active / Total Tenants</div>
          <div className="value">
            {stats ? `${stats.activeTenants} / ${stats.totalTenants}` : '—'}
          </div>
        </div>
        <div className="stat">
          <div className="label">Today Volume ({stats?.todayTransactionCount ?? 0} txns)</div>
          <div className="value">{stats ? inr(stats.todayVolume) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Platform Wallet Pool</div>
          <div className="value">{stats ? inr(stats.totalPlatformWalletBalance) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Total Users</div>
          <div className="value">{stats ? stats.totalUsers : '—'}</div>
        </div>
      </div>

      <div className="grid-stats">
        <div className="stat">
          <div className="label">Pending Transactions</div>
          <div className="value">{stats ? stats.pendingTransactionCount : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Failed Transactions</div>
          <div className="value">{stats ? stats.failedTransactionCount : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Pending Fund Requests</div>
          <div className="value">{stats ? stats.pendingFundRequestCount : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Quick Action</div>
          <div style={{ marginTop: '0.5rem' }}>
            <Link to="/fund-requests" className="btn btn-primary btn-sm">
              Review Requests
            </Link>
          </div>
        </div>
      </div>

      <div className="stack">
        <section className="panel">
          <h2>Operations Shortcuts</h2>
          <div className="actions-row">
            <Link to="/tenants" className="btn btn-ghost">Manage Tenants</Link>
            <Link to="/users" className="btn btn-ghost">Users & Wallet Top-up</Link>
            <Link to="/providers" className="btn btn-ghost">Providers & Services</Link>
            <Link to="/commission" className="btn btn-ghost">Commission Profiles</Link>
            <Link to="/reports" className="btn btn-ghost">Reports & CSV Export</Link>
          </div>
        </section>
      </div>
    </div>
  )
}
