import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  fetchDistributorDashboard,
  fetchRetailerDashboard,
  listTransactions,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import type {
  DistributorDashboard,
  RetailerDashboard,
  TransactionItem,
} from '../types/api'

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0)
}

export function DashboardPage() {
  const { user } = useAuth()
  const isDistributor = user?.role === 'DISTRIBUTOR'
  const [retData, setRetData] = useState<RetailerDashboard | null>(null)
  const [distData, setDistData] = useState<DistributorDashboard | null>(null)
  const [recent, setRecent] = useState<TransactionItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const dashPromise = isDistributor
      ? fetchDistributorDashboard().then((d) => alive && setDistData(d))
      : fetchRetailerDashboard().then((d) => alive && setRetData(d))

    Promise.all([
      dashPromise,
      listTransactions({ page: 0, size: 5 }).then((p) => alive && setRecent(p.content)),
    ]).catch((e: Error) => alive && setError(e.message))

    return () => {
      alive = false
    }
  }, [isDistributor])

  const wallet = isDistributor ? distData?.wallet : retData?.wallet
  const today = isDistributor ? distData?.today : retData?.today
  const month = isDistributor ? distData?.thisMonth : retData?.thisMonth

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.fullName || user?.username}</h1>
          <p>{isDistributor ? 'Distributor network overview & margins' : 'Live wallet, daily earnings & quick services'}</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="hero-wallet">
        <div>
          <div className="muted" style={{ fontSize: '0.85rem' }}>Available Wallet Balance</div>
          <div className="balance">{wallet ? inr(wallet.availableBalance) : '—'}</div>
          <div className="muted" style={{ fontSize: '0.82rem' }}>
            Ledger: {wallet ? inr(wallet.balance) : '—'} · Hold: {wallet ? inr(wallet.holdAmount) : '—'}
          </div>
        </div>
        <div className="actions-row">
          <Link to="/services" className="btn btn-primary">New Recharge / Bill</Link>
          <Link to="/wallet" className="btn btn-ghost">Add Money / Passbook</Link>
          {isDistributor ? (
            <Link to="/distributor" className="btn btn-ghost">Manage Retailers</Link>
          ) : null}
        </div>
      </div>

      <div className="grid-stats">
        <div className="stat">
          <div className="label">Today Volume ({today?.transactionCount ?? 0} txns)</div>
          <div className="value">{today ? inr(today.totalRechargeAmount) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">{isDistributor ? 'Today Margin' : 'Today Commission'}</div>
          <div className="value">{today ? inr(today.totalCommissionEarned) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">This Month Volume</div>
          <div className="value">{month ? inr(month.totalRechargeAmount) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">{isDistributor ? 'Active Retailers' : 'This Month Commission'}</div>
          <div className="value">
            {isDistributor ? (distData?.totalRetailers ?? '—') : month ? inr(month.totalCommissionEarned) : '—'}
          </div>
        </div>
      </div>

      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h2 style={{ margin: 0 }}>Recent Transactions</h2>
          <Link to="/transactions" className="btn btn-ghost btn-sm">View all</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Account / Mobile</th>
                <th>Request</th>
                <th>Commission</th>
                <th>Deducted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr><td colSpan={7} className="muted">No transactions yet.</td></tr>
              ) : (
                recent.map((tx) => (
                  <tr key={tx.id}>
                    <td><code>{tx.transactionIdDisplay}</code></td>
                    <td>{tx.transactionType}</td>
                    <td>{tx.accountNumber || tx.customerMobile || '—'}</td>
                    <td>{inr(tx.requestAmount)}</td>
                    <td>{inr(tx.realizedCommissionAmount ?? tx.quotedCommissionAmount)}</td>
                    <td>{inr(tx.finalDeductedAmount ?? tx.quotedDeductedAmount)}</td>
                    <td>
                      <span
                        className={
                          tx.status === 'SUCCESS'
                            ? 'badge badge-ok'
                            : tx.status === 'FAILED'
                              ? 'badge badge-danger'
                              : 'badge badge-warn'
                        }
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
