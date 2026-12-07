import { useEffect, useState } from 'react'
import {
  downloadTransactionsCsv,
  fetchAuditLogs,
  fetchReportSummary,
  fetchReportTransactions,
  listTenants,
} from '../api/admin'
import type {
  AuditLogItem,
  ReportSummary,
  TenantSummary,
  TransactionItem,
} from '../types/api'

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0)
}

export function ReportsPage() {
  const [tab, setTab] = useState<'txns' | 'audit'>('txns')
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [tenantId, setTenantId] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

  const [summary, setSummary] = useState<ReportSummary | null>(null)
  const [txns, setTxns] = useState<TransactionItem[]>([])
  const [audits, setAudits] = useState<AuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [tList, sum, txPage, audPage] = await Promise.all([
        listTenants(),
        fetchReportSummary({ tenantId: tenantId || undefined, status: status || undefined }),
        fetchReportTransactions({
          tenantId: tenantId || undefined,
          status: status || undefined,
          search: search || undefined,
        }),
        fetchAuditLogs(tenantId || undefined),
      ])
      setTenants(tList)
      setSummary(sum)
      setTxns(txPage.content)
      setAudits(audPage.content)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [tenantId, status])

  async function handleExport() {
    setError(null)
    try {
      await downloadTransactionsCsv({
        tenantId: tenantId || undefined,
        status: status || undefined,
        search: search || undefined,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'CSV export failed')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports & Audit</h1>
          <p>Platform settlement volume, commission analytics, CSV export, and audit trails.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => void handleExport()}>
          Export CSV
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="grid-stats">
        <div className="stat">
          <div className="label">Success Volume ({summary?.successCount ?? 0} txns)</div>
          <div className="value">{inr(summary?.successVolume)}</div>
        </div>
        <div className="stat">
          <div className="label">Net Debited</div>
          <div className="value">{inr(summary?.totalDeductedAmount)}</div>
        </div>
        <div className="stat">
          <div className="label">Retailer Commission</div>
          <div className="value">{inr(summary?.totalRetailerCommission)}</div>
        </div>
        <div className="stat">
          <div className="label">Distributor Margin</div>
          <div className="value">{inr(summary?.totalDistributorMargin)}</div>
        </div>
      </div>

      <div className="toolbar">
        <select className="select" value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
          <option value="">All Tenants</option>
          {tenants.map((t) => (
            <option key={t.tenantId} value={t.tenantId}>{t.brandName}</option>
          ))}
        </select>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
        </select>
        <input
          className="input"
          placeholder="Search account / operator / ref…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          Apply
        </button>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'txns' ? 'active' : ''}`}
          onClick={() => setTab('txns')}
        >
          Transactions ({txns.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'audit' ? 'active' : ''}`}
          onClick={() => setTab('audit')}
        >
          Audit Logs ({audits.length})
        </button>
      </div>

      <section className="panel">
        {tab === 'txns' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Account</th>
                  <th>Request</th>
                  <th>Commission</th>
                  <th>Deducted</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="muted">Loading…</td></tr>
                ) : txns.length === 0 ? (
                  <tr><td colSpan={8} className="muted">No transactions found.</td></tr>
                ) : (
                  txns.map((t) => (
                    <tr key={t.id}>
                      <td><code>{t.transactionIdDisplay}</code></td>
                      <td>{t.transactionType}</td>
                      <td>{t.accountNumber || '—'}</td>
                      <td>{inr(t.requestAmount)}</td>
                      <td>{inr(t.realizedCommissionAmount)}</td>
                      <td>{inr(t.finalDeductedAmount)}</td>
                      <td>
                        <span
                          className={
                            t.status === 'SUCCESS'
                              ? 'badge badge-ok'
                              : t.status === 'FAILED'
                                ? 'badge badge-danger'
                                : 'badge badge-warn'
                          }
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="muted">{new Date(t.createdAt).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Tenant</th>
                  <th>Actor</th>
                  <th>Target</th>
                  <th>Summary</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {audits.map((a) => (
                  <tr key={a.id}>
                    <td><span className="badge badge-info">{a.eventType}</span></td>
                    <td><code>{a.tenantId || '—'}</code></td>
                    <td>{a.actorUsername || 'system'}</td>
                    <td className="muted">{a.targetType || ''} {a.targetId ? a.targetId.slice(0, 8) : ''}</td>
                    <td>{a.summary || '—'}</td>
                    <td className="muted">{new Date(a.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
