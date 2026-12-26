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
  ReceiptText,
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
  listTransactions,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { EmptyState, inr, serviceLabel, SkeletonList, splitInr, StatCard, StatusBadge } from '../components'
import { NoticeBoard } from '../components/NoticeCenter'
import type { AdminDashboard, DistributorDashboard, RetailerDashboard, TransactionItem } from '../types/api'

function txVisual(type: string) {
  if (type.includes('MOBILE')) return { bg: '#F4F1E6', col: '#141519', label: 'MOB' }
  if (type.includes('DTH')) return { bg: '#FEF3C7', col: '#B45309', label: 'DTH' }
  if (type.includes('BBPS')) return { bg: '#DCFCE7', col: '#15803D', label: 'BILL' }
  return { bg: '#E0F2FE', col: '#0369A1', label: 'SEND' }
}

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function DashboardPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const isDistributor = user?.role === 'DISTRIBUTOR'
  const isRetailer = user?.role === 'RETAILER' || user?.role === 'STAFF'
  const [adminData, setAdminData] = useState<AdminDashboard | null>(null)
  const [retData, setRetData] = useState<RetailerDashboard | null>(null)
  const [distData, setDistData] = useState<DistributorDashboard | null>(null)
  const [recent, setRecent] = useState<TransactionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [hideBalance, setHideBalance] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    const dashPromise = isAdmin
      ? fetchAdminDashboard().then((d) => alive && setAdminData(d))
      : isDistributor
        ? fetchDistributorDashboard().then((d) => alive && setDistData(d))
        : fetchRetailerDashboard().then((d) => alive && setRetData(d))

    Promise.all([dashPromise, listTransactions({ page: 0, size: 5 }).then((p) => alive && setRecent(p.content))])
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [isAdmin, isDistributor])

  const wallet = isDistributor ? distData?.wallet : retData?.wallet
  const today = isDistributor ? distData?.today : retData?.today
  const month = isDistributor ? distData?.thisMonth : retData?.thisMonth
  const balSplit = splitInr(wallet?.availableBalance)
  const statsLoading = loading && !adminData && !retData && !distData

  return (
    <div>
      {error ? <div className="error-box">{error}</div> : null}

      {isAdmin ? (
        <div className="grid-stats-5" style={{ marginBottom: '1.2rem' }}>
          <StatCard
            label="Business volume today"
            value={adminData ? inr(adminData.todayVolume) : '—'}
            sub={`${adminData?.todayTransactionCount ?? 0} successful payments`}
            icon={<TrendingUp size={18} />}
            tone="ink"
            loading={statsLoading}
          />
          <StatCard
            label="Partners in network"
            value={adminData?.totalUsers ?? '—'}
            sub="Distributors, retailers & staff"
            icon={<Users size={18} />}
            tone="gold"
            loading={statsLoading}
          />
          <StatCard
            label="Partner wallet balances"
            value={adminData ? inr(adminData.totalPlatformWalletBalance) : '—'}
            sub={`${adminData?.pendingFundRequestCount ?? 0} top-up requests waiting`}
            icon={<Wallet size={18} />}
            tone="green"
            loading={statsLoading}
          />
          <StatCard
            label="Available to allocate"
            value={adminData ? inr(adminData.adminPoolAvailableBalance ?? 0) : '—'}
            sub={`Loaded ${inr(adminData?.totalProviderLoaded ?? 0)} · Used ${inr(adminData?.totalProviderUsed ?? 0)}`}
            icon={<Sparkles size={18} />}
            tone="gold"
            loading={statsLoading}
          />
          <StatCard
            label="Pending / failed today"
            value={`${adminData?.pendingTransactionCount ?? 0} / ${adminData?.failedTransactionCount ?? 0}`}
            icon={<Percent size={18} />}
            tone="red"
            loading={statsLoading}
          />
        </div>
      ) : null}

      {!isAdmin ? (
        <div className="grid-dashboard-top">
          <div>
            <div className="neo-hero-card">
              <div className="neo-hero-top">
                <span className="neo-hero-label">
                  <Wallet size={15} />
                  Available balance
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
                ) : statsLoading ? (
                  <span className="skeleton" style={{ width: 180, height: 38, display: 'inline-block' }} />
                ) : (
                  '—'
                )}
              </div>

              <div className="neo-growth-pill">
                <TrendingUp size={13} />
                <span>
                  +{today ? inr(today.totalCommissionEarned) : '₹0.00'} earned today
                </span>
              </div>

              <div className="neo-hero-meta">
                <span>Total: {hideBalance ? '••••' : wallet ? inr(wallet.balance) : '—'}</span>
                <span>On hold: {hideBalance ? '••••' : wallet ? inr(wallet.holdAmount) : '—'}</span>
                <Link to="/wallet" className="neo-hero-link">
                  Passbook <ArrowRight size={12} />
                </Link>
              </div>
            </div>

            <div className="neo-action-row">
              <Link to="/wallet" className="neo-action-item">
                <div className="neo-action-circle primary-dark">
                  <Plus size={20} />
                </div>
                <span>Add Money</span>
              </Link>
              <Link to={isRetailer ? '/services?tab=MOBILE' : '/distributor'} className="neo-action-item">
                <div className="neo-action-circle">
                  {isRetailer ? <Smartphone size={19} /> : <Network size={19} />}
                </div>
                <span>{isRetailer ? 'Recharge' : 'Network'}</span>
              </Link>
              <Link to={isRetailer ? '/services?tab=BBPS' : '/transactions'} className="neo-action-item">
                <div className="neo-action-circle">
                  {isRetailer ? <Zap size={19} /> : <FileSpreadsheet size={19} />}
                </div>
                <span>{isRetailer ? 'Pay Bill' : 'Reports'}</span>
              </Link>
              <Link to={isRetailer ? '/services?tab=DMT' : '/wallet'} className="neo-action-item">
                <div className="neo-action-circle">
                  {isRetailer ? <Send size={18} /> : <Wallet size={18} />}
                </div>
                <span>{isRetailer ? 'Transfer' : 'Funds'}</span>
              </Link>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="neo-split-cards" style={{ marginBottom: 0 }}>
              <div className="neo-card-obsidian">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', opacity: 0.75, fontWeight: 600 }}>Today&apos;s business</span>
                  <BarChart3 size={16} color="#F7C948" />
                </div>
                <div>
                  <div className="neo-card-figure">{today ? inr(today.totalRechargeAmount) : '—'}</div>
                  <div className="neo-mini-tag dark" style={{ marginTop: 6 }}>
                    {today?.transactionCount ?? 0} payments today
                  </div>
                </div>
              </div>

              <div className="neo-card-cream">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {isDistributor ? 'Your margin' : 'Your earnings'}
                  </span>
                  <Percent size={16} color="#15803D" />
                </div>
                <div>
                  <div className="neo-card-figure" style={{ color: '#15803D' }}>
                    +{today ? inr(today.totalCommissionEarned) : '—'}
                  </div>
                  <div className="neo-mini-tag green" style={{ marginTop: 6 }}>
                    This month: {month ? inr(month.totalCommissionEarned) : '—'}
                  </div>
                </div>
              </div>
            </div>

            {isRetailer ? (
              <div className="neo-services-strip" style={{ marginBottom: 0 }}>
                <Link to="/services?tab=MOBILE" className="neo-service-pill">
                  <div className="stat-icon ink">
                    <Smartphone size={17} />
                  </div>
                  <span>Mobile</span>
                </Link>
                <Link to="/services?tab=DTH" className="neo-service-pill">
                  <div className="stat-icon gold">
                    <Tv size={17} />
                  </div>
                  <span>DTH</span>
                </Link>
                <Link to="/services?tab=BBPS" className="neo-service-pill">
                  <div className="stat-icon green">
                    <Zap size={17} />
                  </div>
                  <span>Bill Pay</span>
                </Link>
                <Link to="/services?tab=DMT" className="neo-service-pill">
                  <div className="stat-icon ink">
                    <Send size={17} />
                  </div>
                  <span>Transfer</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {!isAdmin ? (
        <div className={isDistributor ? 'grid-stats-5 desktop-only' : 'grid-stats desktop-only'}>
          <StatCard
            label="Payments today"
            value={today?.transactionCount ?? 0}
            icon={<TrendingUp size={18} />}
            tone="ink"
            loading={statsLoading}
          />
          <StatCard
            label="This month’s business"
            value={month ? inr(month.totalRechargeAmount) : '—'}
            icon={<Wallet size={18} />}
            tone="gold"
            loading={statsLoading}
          />
          <StatCard
            label={isDistributor ? 'Margin today' : 'Earned today'}
            value={today ? inr(today.totalCommissionEarned) : '—'}
            icon={<Percent size={18} />}
            tone="green"
            loading={statsLoading}
          />
          <StatCard
            label={isDistributor ? 'Margin this month' : 'Earned this month'}
            value={month ? inr(month.totalCommissionEarned) : '—'}
            icon={<Sparkles size={18} />}
            tone="gold"
            loading={statsLoading}
          />
          {isDistributor ? (
            <StatCard
              label="Active retailers"
              value={distData?.totalRetailers ?? '—'}
              icon={<Users size={18} />}
              tone="ink"
              loading={statsLoading}
            />
          ) : null}
        </div>
      ) : null}

      <div className="section-title">Quick actions</div>
      <div className="quick-actions-grid">
        {isRetailer ? (
          <>
            <Link to="/services?tab=MOBILE" className="quick-action-card">
              <div className="stat-icon ink">
                <Smartphone size={18} />
              </div>
              <span>Mobile Recharge</span>
            </Link>
            <Link to="/services?tab=DTH" className="quick-action-card">
              <div className="stat-icon gold">
                <Tv size={18} />
              </div>
              <span>DTH Recharge</span>
            </Link>
            <Link to="/services?tab=BBPS" className="quick-action-card">
              <div className="stat-icon green">
                <Zap size={18} />
              </div>
              <span>Bill Payment</span>
            </Link>
            <Link to="/services?tab=DMT" className="quick-action-card">
              <div className="stat-icon ink">
                <Send size={18} />
              </div>
              <span>Money Transfer</span>
            </Link>
          </>
        ) : null}
        <Link to="/wallet" className="quick-action-card">
          <div className="stat-icon gold">
            <Plus size={18} />
          </div>
          <span>Add Money</span>
        </Link>
        {isAdmin ? (
          <>
            <Link to="/admin/network" className="quick-action-card">
              <div className="stat-icon ink">
                <Network size={18} />
              </div>
              <span>Manage Network</span>
            </Link>
            <Link to="/admin/commission" className="quick-action-card">
              <div className="stat-icon gold">
                <Percent size={18} />
              </div>
              <span>Commission Slabs</span>
            </Link>
            <Link to="/admin/notices" className="quick-action-card">
              <div className="stat-icon ink">
                <Megaphone size={18} />
              </div>
              <span>Post a Notice</span>
            </Link>
          </>
        ) : null}
        {isDistributor ? (
          <Link to="/distributor" className="quick-action-card">
            <div className="stat-icon ink">
              <UserPlus size={18} />
            </div>
            <span>Add Retailer</span>
          </Link>
        ) : null}
        <Link to="/transactions" className="quick-action-card">
          <div className="stat-icon ink">
            <FileSpreadsheet size={18} />
          </div>
          <span>Reports</span>
        </Link>
      </div>

      <div className="grid-dashboard-bottom">
        <section className="panel">
          <div className="panel-header">
            <h2>Recent transactions</h2>
            <Link to="/transactions" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {loading && recent.length === 0 ? (
            <SkeletonList count={4} height={56} />
          ) : recent.length === 0 ? (
            <EmptyState
              compact
              icon={<ReceiptText size={18} />}
              title="No transactions yet"
              description={isRetailer ? 'Your first recharge or bill payment will show up here.' : 'Payments from your network will show up here.'}
              action={
                isRetailer ? (
                  <Link to="/services?tab=MOBILE" className="btn btn-obsidian btn-sm">
                    Start a recharge
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="table-wrap desktop-only">
                <table>
                  <thead>
                    <tr>
                      <th>Receipt no.</th>
                      <th>Service</th>
                      <th>Number / Account</th>
                      <th>Amount</th>
                      <th>Earned</th>
                      <th>Status</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((tx) => (
                      <tr key={tx.id}>
                        <td>
                          <code>{tx.transactionIdDisplay}</code>
                        </td>
                        <td>{serviceLabel(tx.transactionType)}</td>
                        <td>{tx.accountNumber || tx.customerMobile || '—'}</td>
                        <td>
                          <strong>{inr(tx.requestAmount)}</strong>
                        </td>
                        <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                          {inr(tx.realizedCommissionAmount ?? tx.quotedCommissionAmount)}
                        </td>
                        <td>
                          <StatusBadge status={tx.status} />
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{timeOf(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mobile-only">
                <div className="neo-tx-list">
                  {recent.map((tx) => {
                    const v = txVisual(tx.transactionType)
                    const comm = tx.realizedCommissionAmount ?? tx.quotedCommissionAmount ?? 0
                    return (
                      <Link to="/transactions" key={tx.id} className="neo-tx-item">
                        <div className="neo-tx-left">
                          <div className="neo-tx-avatar" style={{ background: v.bg, color: v.col }}>
                            {v.label}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="neo-tx-title">
                              {tx.accountNumber || tx.customerMobile || tx.transactionIdDisplay}
                            </div>
                            <div className="neo-tx-sub">
                              <StatusBadge status={tx.status} />
                              <span>
                                {serviceLabel(tx.transactionType)} · {timeOf(tx.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div className="neo-tx-amount">-{inr(tx.requestAmount)}</div>
                          {Number(comm) > 0 ? <div className="neo-tx-comm">+{inr(comm)} earned</div> : null}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </section>

        <NoticeBoard limit={4} />
      </div>

      {isDistributor ? (
        <div className="panel info-panel" style={{ marginTop: '1rem' }}>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Want to serve customers directly?</strong> Add a retailer to your
            network and sign in with that account to do recharges and bill payments.
          </span>
          <Link to="/distributor" className="btn btn-obsidian btn-sm">
            <Network size={15} />
            Open my network
          </Link>
        </div>
      ) : null}
    </div>
  )
}
