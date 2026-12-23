import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Megaphone,
  Network,
  Percent,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  TrendingUp,
  Tv,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react'
import {
  fetchAdminDashboard,
  fetchDistributorDashboard,
  fetchRetailerDashboard,
  listNotifications,
  listTransactions,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { inr, StatCard, StatusBadge } from '../components'
import type {
  AdminDashboard,
  DistributorDashboard,
  NotificationItem,
  RetailerDashboard,
  TransactionItem,
} from '../types/api'

export function DashboardPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const isDistributor = user?.role === 'DISTRIBUTOR'
  const isRetailer = user?.role === 'RETAILER' || user?.role === 'STAFF'
  const [adminData, setAdminData] = useState<AdminDashboard | null>(null)
  const [retData, setRetData] = useState<RetailerDashboard | null>(null)
  const [distData, setDistData] = useState<DistributorDashboard | null>(null)
  const [recent, setRecent] = useState<TransactionItem[]>([])
  const [announcements, setAnnouncements] = useState<NotificationItem[]>([])
  const [hideBalance, setHideBalance] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const dashPromise = isAdmin
      ? fetchAdminDashboard().then((d) => alive && setAdminData(d))
      : isDistributor
        ? fetchDistributorDashboard().then((d) => alive && setDistData(d))
        : fetchRetailerDashboard().then((d) => alive && setRetData(d))

    Promise.all([
      dashPromise,
      listTransactions({ page: 0, size: 5 }).then((p) => alive && setRecent(p.content)),
      listNotifications(0)
        .then((n) => alive && setAnnouncements(n.content.slice(0, 3)))
        .catch(() => undefined),
    ]).catch((e: Error) => alive && setError(e.message))

    return () => {
      alive = false
    }
  }, [isAdmin, isDistributor])

  const wallet = isDistributor ? distData?.wallet : retData?.wallet
  const today = isDistributor ? distData?.today : retData?.today
  const month = isDistributor ? distData?.thisMonth : retData?.thisMonth

  return (
    <div>
      {error ? <div className="error-box">{error}</div> : null}

      {isAdmin ? (
        <div className="grid-stats" style={{ marginBottom: '1.2rem' }}>
          <StatCard
            label="Tenant Today Volume"
            value={adminData ? inr(adminData.todayVolume) : '—'}
            sub={`${adminData?.todayTransactionCount ?? 0} successful txns`}
            icon={<TrendingUp size={18} />}
            tone="purple"
          />
          <StatCard
            label="Total Network Users"
            value={adminData?.totalUsers ?? '—'}
            sub="Distributors, Retailers & Staff"
            icon={<Users size={18} />}
            tone="gold"
          />
          <StatCard
            label="Tenant Wallet Liability"
            value={adminData ? inr(adminData.totalPlatformWalletBalance) : '—'}
            sub={`${adminData?.pendingFundRequestCount ?? 0} pending fund requests`}
            icon={<Wallet size={18} />}
            tone="green"
          />
          <StatCard
            label="Admin Pool Available"
            value={adminData ? inr(adminData.adminPoolAvailableBalance ?? 0) : '—'}
            sub={`Loaded ${inr(adminData?.totalProviderLoaded ?? 0)} · Used ${inr(adminData?.totalProviderUsed ?? 0)}`}
            icon={<TrendingUp size={18} />}
            tone="gold"
          />
          <StatCard
            label="Pending / Failed Today"
            value={`${adminData?.pendingTransactionCount ?? 0} / ${adminData?.failedTransactionCount ?? 0}`}
            icon={<Percent size={18} />}
            tone="magenta"
          />
        </div>
      ) : null}

      {!isAdmin ? (
      <div className="grid-dashboard-top">
        <div className="wallet-hero">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', opacity: 0.9, fontSize: '0.86rem' }}>
              <Wallet size={18} />
              <span>Available Wallet Balance</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div className="wallet-hero-amount">
                {hideBalance ? '₹ ••••••' : wallet ? inr(wallet.availableBalance) : '—'}
              </div>
              <button
                type="button"
                onClick={() => setHideBalance((v) => !v)}
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 999,
                  width: 30,
                  height: 30,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {hideBalance ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div style={{ fontSize: '0.8rem', opacity: 0.88 }}>
              Ledger: {wallet ? inr(wallet.balance) : '—'} · Hold: {wallet ? inr(wallet.holdAmount) : '—'}
            </div>
          </div>

          <div className="wallet-hero-actions">
            <Link to="/wallet" className="btn btn-gold">
              <Plus size={16} />
              Add Money
            </Link>
            <Link to="/wallet" className="btn btn-hero-outline btn-sm">
              Fund Request
            </Link>
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Today&apos;s Business
            </span>
            <div className="stat-icon gold">
              <BarChart3 size={18} />
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700, marginTop: '0.35rem' }}>
              {today ? inr(today.totalRechargeAmount) : '—'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 600, marginTop: '0.2rem' }}>
              {today?.transactionCount ?? 0} transactions today
            </div>
          </div>
        </div>
      </div>
      ) : null}

      <div className="mobile-only" style={{ marginBottom: '1rem' }}>
        {isRetailer ? (
          <div className="mobile-services-4">
            <Link to="/services?tab=MOBILE" className="mobile-service-tile">
              <div className="stat-icon purple"><Smartphone size={17} /></div>
              <span>Mobile</span>
            </Link>
            <Link to="/services?tab=DTH" className="mobile-service-tile">
              <div className="stat-icon gold"><Tv size={17} /></div>
              <span>DTH</span>
            </Link>
            <Link to="/services?tab=BBPS" className="mobile-service-tile">
              <div className="stat-icon green"><Zap size={17} /></div>
              <span>BBPS</span>
            </Link>
            <Link to="/services?tab=DMT" className="mobile-service-tile">
              <div className="stat-icon magenta"><Send size={17} /></div>
              <span>DMT</span>
            </Link>
          </div>
        ) : null}

        <div className="panel" style={{ padding: '0.9rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <strong style={{ fontSize: '0.9rem', fontFamily: 'var(--font-display)' }}>Today&apos;s Summary</strong>
            <Link to="/transactions" style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
              View All →
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Txn</div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{today?.transactionCount ?? 0}</strong>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                {isDistributor ? 'Margin' : 'Commission'}
              </div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>
                {today ? inr(today.totalCommissionEarned) : '—'}
              </strong>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Volume</div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>
                {today ? inr(today.totalRechargeAmount) : '—'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {!isAdmin ? (
      <div className={isDistributor ? 'grid-stats-5 desktop-only' : 'grid-stats desktop-only'}>
        <StatCard
          label="Total Transactions"
          value={today?.transactionCount ?? 0}
          sub="Today"
          icon={<TrendingUp size={18} />}
          tone="purple"
        />
        <StatCard
          label="This Month Volume"
          value={month ? inr(month.totalRechargeAmount) : '—'}
          icon={<Wallet size={18} />}
          tone="gold"
        />
        <StatCard
          label={isDistributor ? 'Today Margin' : 'My Commission'}
          value={today ? inr(today.totalCommissionEarned) : '—'}
          icon={<Percent size={18} />}
          tone="green"
        />
        <StatCard
          label={isDistributor ? 'Month Margin' : 'Month Commission'}
          value={month ? inr(month.totalCommissionEarned) : '—'}
          icon={<Sparkles size={18} />}
          tone="magenta"
        />
        {isDistributor ? (
          <StatCard
            label="Active Retailers"
            value={distData?.totalRetailers ?? '—'}
            icon={<Users size={18} />}
            tone="purple"
          />
        ) : null}
      </div>
      ) : null}

      <div style={{ marginBottom: '0.65rem', fontFamily: 'var(--font-display)', fontSize: '0.96rem', fontWeight: 600 }}>
        Quick Actions
      </div>
      <div className="quick-actions-grid">
        {isRetailer ? (
          <>
            <Link to="/services?tab=MOBILE" className="quick-action-card">
              <div className="stat-icon purple"><Smartphone size={18} /></div>
              <span>Mobile Recharge</span>
            </Link>
            <Link to="/services?tab=DTH" className="quick-action-card">
              <div className="stat-icon gold"><Tv size={18} /></div>
              <span>DTH Recharge</span>
            </Link>
            <Link to="/services?tab=BBPS" className="quick-action-card">
              <div className="stat-icon green"><Zap size={18} /></div>
              <span>Bill Payment</span>
            </Link>
            <Link to="/services?tab=DMT" className="quick-action-card">
              <div className="stat-icon magenta"><Send size={18} /></div>
              <span>DMT Transfer</span>
            </Link>
          </>
        ) : null}
        <Link to="/wallet" className="quick-action-card">
          <div className="stat-icon gold"><Plus size={18} /></div>
          <span>Add Money</span>
        </Link>
        {isAdmin ? (
          <>
            <Link to="/admin/network" className="quick-action-card">
              <div className="stat-icon purple"><Network size={18} /></div>
              <span>Manage Network</span>
            </Link>
            <Link to="/admin/commission" className="quick-action-card">
              <div className="stat-icon gold"><Percent size={18} /></div>
              <span>Commission Engine</span>
            </Link>
          </>
        ) : null}
        {isDistributor ? (
          <Link to="/distributor" className="quick-action-card">
            <div className="stat-icon purple"><UserPlus size={18} /></div>
            <span>Onboard Retailer</span>
          </Link>
        ) : null}
        <Link to="/transactions" className="quick-action-card">
          <div className="stat-icon purple"><FileSpreadsheet size={18} /></div>
          <span>Reports</span>
        </Link>
      </div>

      <div className="grid-dashboard-bottom">
        <section className="panel">
          <div className="panel-header">
            <h2>Recent Transactions</h2>
            <Link to="/transactions" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-wrap desktop-only">
            <table>
              <thead>
                <tr>
                  <th>Txn ID</th>
                  <th>Service</th>
                  <th>Number / Details</th>
                  <th>Amount</th>
                  <th>Commission</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>No transactions yet.</td>
                  </tr>
                ) : (
                  recent.map((tx) => (
                    <tr key={tx.id}>
                      <td><code>{tx.transactionIdDisplay}</code></td>
                      <td>{tx.transactionType}</td>
                      <td>{tx.accountNumber || tx.customerMobile || '—'}</td>
                      <td><strong>{inr(tx.requestAmount)}</strong></td>
                      <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                        {inr(tx.realizedCommissionAmount ?? tx.quotedCommissionAmount)}
                      </td>
                      <td><StatusBadge status={tx.status} /></td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                        {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-only">
            {recent.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>No transactions yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {recent.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      padding: '0.75rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.88rem' }}>{tx.transactionType}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {tx.accountNumber || tx.customerMobile || tx.transactionIdDisplay}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ display: 'block', fontSize: '0.9rem' }}>{inr(tx.requestAmount)}</strong>
                      <StatusBadge status={tx.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Announcements</h2>
            <Link to="/profile" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {announcements.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                No new announcements.
              </div>
            ) : (
              announcements.map((n, idx) => {
                const tone = idx === 0 ? 'gold' : idx === 1 ? 'magenta' : 'purple'
                return (
                  <div
                    key={n.id}
                    style={{
                      display: 'flex',
                      gap: '0.75rem',
                      alignItems: 'flex-start',
                      padding: '0.7rem',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: n.isRead ? 'var(--surface)' : '#FAF8FD',
                    }}
                  >
                    <div className={`stat-icon ${tone}`}>
                      <Megaphone size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: '0.86rem', display: 'block' }}>{n.title}</strong>
                      {n.body ? (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{n.body}</span>
                      ) : null}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>

      {isDistributor ? (
        <div
          className="panel"
          style={{
            marginTop: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            background: 'var(--surface-secondary)',
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <strong>Want to process a recharge?</strong> Open a dedicated Retailer ID under your Distributor Network and log in to that Retailer account.
          </span>
          <Link to="/distributor" className="btn btn-primary btn-sm">
            <Network size={15} />
            Open Distributor Network
          </Link>
        </div>
      ) : null}
    </div>
  )
}
