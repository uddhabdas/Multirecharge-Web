import { useEffect, useState } from 'react'
import { Download, FileText, Percent, Search, ShieldAlert, TrendingUp, Wallet } from 'lucide-react'
import {
  downloadTransactionsCsv,
  fetchAuditLogs,
  fetchReportSummary,
  fetchReportTransactions,
  listTenants,
} from '../api/admin'
import { inr, StatCard, StatusBadge } from '../components'
import type {
  AuditLogItem,
  ReportSummary,
  TenantSummary,
  TransactionItem,
} from '../types/api'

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
          <h1>Reports &amp; Audit</h1>
          <p>Platform settlement volume, commission analytics, CSV export, and audit trails.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => void handleExport()}>
          <Download size={16} />
          Export CSV
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="grid-stats">
        <StatCard
          label={`Success Volume (${summary?.successCount ?? 0} txns)`}
          value={inr(summary?.successVolume)}
          icon={<TrendingUp size={20} />}
          tone="purple"
        />
        <StatCard
          label="Net Debited"
          value={inr(summary?.totalDeductedAmount)}
          icon={<Wallet size={20} />}
          tone="gold"
        />
        <StatCard
          label="Retailer Commission"
          value={inr(summary?.totalRetailerCommission)}
          icon={<Percent size={20} />}
          tone="green"
        />
        <StatCard
          label="Distributor Margin"
          value={inr(summary?.totalDistributorMargin)}
          icon={<Percent size={20} />}
          tone="magenta"
        />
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
        <div style={{ position: 'relative', minWidth: 230 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '0.8rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
            }}
          />
          <input
            className="input"
            placeholder="Search account / operator / ref…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.3rem' }}
          />
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          Apply
        </button>
      </div>

      <div className="tabs" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className={`tab ${tab === 'txns' ? 'active' : ''}`}
          onClick={() => setTab('txns')}
        >
          <FileText size={14} />
          Transactions ({txns.length})
        </button>
        <button
          type="button"
          className={`tab ${tab === 'audit' ? 'active' : ''}`}
          onClick={() => setTab('audit')}
        >
          <ShieldAlert size={14} />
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
                  <tr>
                    <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                  </tr>
                ) : txns.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>No transactions found.</td>
                  </tr>
                ) : (
                  txns.map((t) => (
                    <tr key={t.id}>
                      <td><code>{t.transactionIdDisplay}</code></td>
                      <td>{t.transactionType}</td>
                      <td>{t.accountNumber || '—'}</td>
                      <td><strong>{inr(t.requestAmount)}</strong></td>
                      <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                        {inr(t.realizedCommissionAmount)}
                      </td>
                      <td>{inr(t.finalDeductedAmount)}</td>
                      <td><StatusBadge status={t.status} /></td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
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
                {audits.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No audit logs found.</td>
                  </tr>
                ) : (
                  audits.map((a) => (
                    <tr key={a.id}>
                      <td><span className="badge badge-info">{a.eventType}</span></td>
                      <td><code>{a.tenantId || '—'}</code></td>
                      <td><strong>{a.actorUsername || 'system'}</strong></td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {a.targetType ? `${a.targetType} ${a.targetId?.slice(0, 8) || ''}` : '—'}
                      </td>
                      <td>{a.summary || '—'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(a.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
