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
import { inr, splitInr, StatCard, StatusBadge } from '../components'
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
  const balSplit = splitInr(wallet?.availableBalance)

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
          <div>
            {/* Neo-Fintech Radiant Gold Hero Balance Card */}
            <div className="neo-hero-card">
              <div className="neo-hero-top">
                <span className="neo-hero-label">
                  <Wallet size={15} />
                  Available Wallet Balance
                </span>
                <button
                  type="button"
                  className="neo-eye-btn"
                  onClick={() => setHideBalance((v) => !v)}
                  aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                >
                  {hideBalance ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <div className="neo-balance-split">
                {hideBalance ? (
                  '₹ ••,•••.••'
                ) : wallet ? (
                  <>
                    {balSplit.whole}
                    <span className="cents">{balSplit.decimals}</span>
                  </>
                ) : (
                  '—'
                )}
              </div>

              <div className="neo-growth-pill">
                <TrendingUp size={13} />
                <span>
                  +{today ? inr(today.totalCommissionEarned) : '₹0.00'}{' '}
                  {isDistributor ? 'margin today' : 'commission today'}
                </span>
              </div>

              <div className="neo-hero-meta">
                <span>Ledger: {wallet ? inr(wallet.balance) : '—'}</span>
                <span>Hold: {wallet ? inr(wallet.holdAmount) : '—'}</span>
                <Link
                  to="/wallet"
                  style={{
                    background: 'var(--obsidian)',
                    color: '#fff',
                    padding: '0.28rem 0.72rem',
                    borderRadius: 999,
                    fontSize: '0.74rem',
                  }}
                >
                  Passbook →
                </Link>
              </div>
            </div>

            {/* 4 Signature Fintech Circular Quick-Action Pills */}
            <div className="neo-action-row">
              <Link to="/wallet" className="neo-action-item">
                <div className="neo-action-circle primary-dark">
                  <Plus size={20} />
                </div>
                <span>Add Money</span>
              </Link>
              <Link
                to={isRetailer ? '/services?tab=MOBILE' : '/distributor'}
                className="neo-action-item"
              >
                <div className="neo-action-circle">
                  <Smartphone size={19} />
                </div>
                <span>{isRetailer ? 'Recharge' : 'Network'}</span>
              </Link>
              <Link
                to={isRetailer ? '/services?tab=BBPS' : '/transactions'}
                className="neo-action-item"
              >
                <div className="neo-action-circle">
                  <Zap size={19} />
                </div>
                <span>{isRetailer ? 'Pay Bill' : 'Reports'}</span>
              </Link>
              <Link
                to={isRetailer ? '/services?tab=DMT' : '/wallet'}
                className="neo-action-item"
              >
                <div className="neo-action-circle">
                  <Send size={18} />
                </div>
                <span>{isRetailer ? 'Transfer' : 'Funds'}</span>
              </Link>
            </div>
          </div>

          {/* Dual Obsidian + Cream Summary Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="neo-split-cards" style={{ marginBottom: 0 }}>
              <div className="neo-card-obsidian">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', opacity: 0.75, fontWeight: 600 }}>Today&apos;s Volume</span>
                  <BarChart3 size={16} color="#F7C948" />
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.35rem',
                      fontWeight: 800,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {today ? inr(today.totalRechargeAmount) : '—'}
                  </div>
                  <div className="neo-mini-tag dark" style={{ marginTop: 6 }}>
                    ⚡ {today?.transactionCount ?? 0} txns today
                  </div>
                </div>
              </div>

              <div className="neo-card-cream">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {isDistributor ? 'Today Margin' : 'Commission'}
                  </span>
                  <Percent size={16} color="#15803D" />
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.35rem',
                      fontWeight: 800,
                      color: '#15803D',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    +{today ? inr(today.totalCommissionEarned) : '—'}
                  </div>
                  <div className="neo-mini-tag green" style={{ marginTop: 6 }}>
                    Month: {month ? inr(month.totalCommissionEarned) : '—'}
                  </div>
                </div>
              </div>
            </div>

            {isRetailer ? (
              <div className="neo-services-strip" style={{ marginBottom: 0 }}>
                <Link to="/services?tab=MOBILE" className="neo-service-pill">
                  <div className="stat-icon purple"><Smartphone size={17} /></div>
                  <span>Mobile</span>
                </Link>
                <Link to="/services?tab=DTH" className="neo-service-pill">
                  <div className="stat-icon gold"><Tv size={17} /></div>
                  <span>DTH</span>
                </Link>
                <Link to="/services?tab=BBPS" className="neo-service-pill">
                  <div className="stat-icon green"><Zap size={17} /></div>
                  <span>BBPS</span>
                </Link>
                <Link to="/services?tab=DMT" className="neo-service-pill">
                  <div className="stat-icon magenta"><Send size={17} /></div>
                  <span>DMT</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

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
              <div className="neo-tx-list">
                {recent.map((tx) => {
                  const isMob = tx.transactionType.includes('MOBILE')
                  const isDth = tx.transactionType.includes('DTH')
                  const isBbps = tx.transactionType.includes('BBPS')
                  const toneBg = isMob ? '#EDE9FE' : isDth ? '#FEF3C7' : isBbps ? '#DCFCE7' : '#FCE7F3'
                  const toneCol = isMob ? '#5B21B6' : isDth ? '#B45309' : isBbps ? '#15803D' : '#BE185D'
                  const labelShort = isMob ? 'MOB' : isDth ? 'DTH' : isBbps ? 'BILL' : 'DMT'
                  const comm = tx.realizedCommissionAmount ?? tx.quotedCommissionAmount ?? 0
                  return (
                    <Link to="/transactions" key={tx.id} className="neo-tx-item">
                      <div className="neo-tx-left">
                        <div className="neo-tx-avatar" style={{ background: toneBg, color: toneCol }}>
                          {labelShort}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="neo-tx-title">
                            {tx.operatorId ? `${tx.operatorId} · ` : ''}
                            {tx.accountNumber || tx.customerMobile || tx.transactionIdDisplay}
                          </div>
                          <div className="neo-tx-sub">
                            <StatusBadge status={tx.status} />
                            <span>
                              {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div className="neo-tx-amount">-{inr(tx.requestAmount)}</div>
                        {Number(comm) > 0 ? (
                          <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#15803D' }}>
                            +{inr(comm)} comm
                          </div>
                        ) : null}
                      </div>
                    </Link>
                  )
                })}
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
