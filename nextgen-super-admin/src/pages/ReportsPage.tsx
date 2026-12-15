import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, FileText, Percent, Search, ShieldAlert, TrendingUp, Wallet } from 'lucide-react'
import {
  downloadTransactionsCsv,
  fetchAuditLogs,
  fetchReportSummary,
  fetchReportTransactions,
  listTenants,
} from '../api/admin'
import {
  inr,
  Pagination,
  shortDate,
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type {
  AuditLogItem,
  ReportSummary,
  TenantSummary,
  TransactionItem,
} from '../types/api'

export function ReportsPage() {
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()

  const [tab, setTab] = useState<'txns' | 'audit'>('txns')
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [tenantId, setTenantId] = useState('')
  const [serviceType, setServiceType] = useState('')
  const [status, setStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState(() => searchParams.get('search') || '')

  const [txnPage, setTxnPage] = useState(0)
  const [txnTotalPages, setTxnTotalPages] = useState(1)
  const [txnTotalElements, setTxnTotalElements] = useState(0)

  const [auditPage, setAuditPage] = useState(0)
  const [auditTotalPages, setAuditTotalPages] = useState(1)
  const [auditTotalElements, setAuditTotalElements] = useState(0)

  const [summary, setSummary] = useState<ReportSummary | null>(null)
  const [txns, setTxns] = useState<TransactionItem[]>([])
  const [audits, setAudits] = useState<AuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [tList, sum, txRes, audRes] = await Promise.all([
        listTenants(),
        fetchReportSummary({
          tenantId: tenantId || undefined,
          status: status || undefined,
          type: serviceType || undefined,
        }),
        fetchReportTransactions({
          tenantId: tenantId || undefined,
          status: status || undefined,
          type: serviceType || undefined,
          search: search.trim() || undefined,
          page: txnPage,
          size: 25,
        }),
        fetchAuditLogs(tenantId || undefined, auditPage),
      ])
      setTenants(tList)
      setSummary(sum)
      setTxns(txRes.content)
      setTxnTotalPages(Math.max(txRes.totalPages, 1))
      setTxnTotalElements(txRes.totalElements)
      setAudits(audRes.content)
      setAuditTotalPages(Math.max(audRes.totalPages, 1))
      setAuditTotalElements(audRes.totalElements)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reports')
    } finally {
      setLoading(false)
    }
  }, [tenantId, serviceType, status, search, txnPage, auditPage])

  useEffect(() => {
    void load()
  }, [tenantId, serviceType, status, txnPage, auditPage])

  async function handleExport() {
    try {
      await downloadTransactionsCsv({
        tenantId: tenantId || undefined,
        status: status || undefined,
        type: serviceType || undefined,
        search: search.trim() || undefined,
      })
      showToast('CSV exported successfully', 'success')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'CSV export failed', 'error')
    }
  }

  const filteredTxns = txns.filter((t) => {
    const day = t.createdAt.slice(0, 10)
    if (dateFrom && day < dateFrom) return false
    if (dateTo && day > dateTo) return false
    return true
  })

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
        <div className="stat-card">
          <div className="stat-icon purple"><FileText size={18} /></div>
          <div className="stat-card-body">
            <span className="stat-label">Total Transactions</span>
            <strong className="stat-value">{summary?.totalCount ?? 0}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon gold"><TrendingUp size={18} /></div>
          <div className="stat-card-body">
            <span className="stat-label">Success Volume</span>
            <strong className="stat-value">{inr(summary?.successVolume)}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><Percent size={18} /></div>
          <div className="stat-card-body">
            <span className="stat-label">Total Commission</span>
            <strong className="stat-value">
              {inr((summary?.totalRetailerCommission ?? 0) + (summary?.totalDistributorMargin ?? 0))}
            </strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon magenta"><Wallet size={18} /></div>
          <div className="stat-card-body">
            <span className="stat-label">Net Debited</span>
            <strong className="stat-value">{inr(summary?.totalDeductedAmount)}</strong>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '0.9rem' }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab ${tab === 'txns' ? 'active' : ''}`}
            onClick={() => setTab('txns')}
          >
            <FileText size={14} />
            Transactions
          </button>
          <button
            type="button"
            className={`tab ${tab === 'audit' ? 'active' : ''}`}
            onClick={() => setTab('audit')}
          >
            <ShieldAlert size={14} />
            Audit Logs
          </button>
        </div>
      </div>

      <div className="toolbar">
        <select
          className="select"
          value={tenantId}
          onChange={(e) => {
            setTenantId(e.target.value)
            setTxnPage(0)
            setAuditPage(0)
          }}
        >
          <option value="">All Tenants</option>
          {tenants.map((t) => (
            <option key={t.tenantId} value={t.tenantId}>{t.brandName}</option>
          ))}
        </select>

        {tab === 'txns' ? (
          <>
            <select
              className="select"
              value={serviceType}
              onChange={(e) => {
                setServiceType(e.target.value)
                setTxnPage(0)
              }}
            >
              <option value="">All Services</option>
              <option value="MOBILE_PREPAID">Mobile Recharge</option>
              <option value="DTH">DTH</option>
              <option value="BILL_PAYMENT">BBPS</option>
              <option value="DMT">DMT</option>
            </select>

            <select
              className="select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setTxnPage(0)
              }}
            >
              <option value="">All Status</option>
              <option value="SUCCESS">Success</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>

            <input
              type="date"
              className="input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
            />
            <input
              type="date"
              className="input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
            />

            <div className="search-input-wrap">
              <Search size={15} className="search-input-icon" />
              <input
                className="input"
                placeholder="Search account / operator / ref…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setTxnPage(0)
                    void load()
                  }
                }}
                style={{ width: '100%', paddingLeft: '2.25rem' }}
              />
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm desktop-only"
              onClick={() => {
                setTxnPage(0)
                void load()
              }}
            >
              Apply
            </button>
          </>
        ) : null}
      </div>

      <section className="panel">
        {tab === 'txns' ? (
          <>
            <div className="table-wrap desktop-only">
              <table>
                <thead>
                  <tr>
                    <th>Txn ID</th>
                    <th>Service</th>
                    <th>Account</th>
                    <th>Amount</th>
                    <th>Commission</th>
                    <th>Net Deduction</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                    </tr>
                  ) : filteredTxns.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>No transactions found.</td>
                    </tr>
                  ) : (
                    filteredTxns.map((t) => (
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
                        <td style={{ color: 'var(--text-secondary)' }}>{shortDate(t.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mobile-only">
              {loading ? (
                <SkeletonList count={4} />
              ) : filteredTxns.length === 0 ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                  No transactions found.
                </div>
              ) : (
                <div className="admin-mobile-list">
                  {filteredTxns.map((t) => (
                    <div key={t.id} className="mobile-card">
                      <div className="mobile-card-row">
                        <div>
                          <strong style={{ fontSize: '0.85rem' }}>{t.transactionIdDisplay}</strong>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                            {t.transactionType} · {t.accountNumber || '—'} · {shortDate(t.createdAt)}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <strong style={{ fontSize: '0.88rem', display: 'block' }}>{inr(t.requestAmount)}</strong>
                          <StatusBadge status={t.status} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Pagination
              page={txnPage}
              totalPages={txnTotalPages}
              totalElements={txnTotalElements}
              pageSize={25}
              onPageChange={setTxnPage}
            />
          </>
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Tenant</th>
                    <th>Actor</th>
                    <th>Target</th>
                    <th>Summary</th>
                    <th>Timestamp</th>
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

            <div className="mobile-only">
              {audits.length === 0 ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>No audit logs found.</div>
              ) : (
                <div className="admin-mobile-list">
                  {audits.map((a) => (
                    <div key={a.id} className="mobile-card">
                      <div className="mobile-card-row">
                        <span className="badge badge-info">{a.eventType}</span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {shortDate(a.createdAt)}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem' }}>{a.summary || '—'}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                        Actor: {a.actorUsername || 'system'} · <code>{a.tenantId || '—'}</code>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Pagination
              page={auditPage}
              totalPages={auditTotalPages}
              totalElements={auditTotalElements}
              pageSize={25}
              onPageChange={setAuditPage}
            />
          </>
        )}
      </section>

      <div className="mobile-sticky-cta">
        <button type="button" className="btn btn-ghost" onClick={() => void handleExport()}>
          <Download size={16} />
          Export CSV
        </button>
      </div>
    </div>
  )
}
