import { useEffect, useState, type FormEvent } from 'react'
import {
  checkTransactionStatus,
  createSupportTicket,
  downloadCsvReport,
  listTransactions,
} from '../api/portal'
import type { TransactionItem } from '../types/api'

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0)
}

export function TransactionsPage() {
  const [items, setItems] = useState<TransactionItem[]>([])
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [selected, setSelected] = useState<TransactionItem | null>(null)
  const [disputeTx, setDisputeTx] = useState<TransactionItem | null>(null)
  const [disputeReason, setDisputeReason] = useState('')
  const [submittingDispute, setSubmittingDispute] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const page = await listTransactions({
        status: status || undefined,
        type: type || undefined,
        search: search || undefined,
      })
      setItems(page.content)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [status, type])

  async function handleCheckStatus(tx: TransactionItem) {
    setError(null)
    try {
      const updated = await checkTransactionStatus(tx.id)
      setItems((prev) => prev.map((it) => (it.id === tx.id ? updated : it)))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Status check failed')
    }
  }

  async function handleSubmitDispute(e: FormEvent) {
    e.preventDefault()
    if (!disputeTx) return
    setSubmittingDispute(true)
    setError(null)
    try {
      const tkt = await createSupportTicket({
        subject: `Dispute: ${disputeTx.transactionIdDisplay} (₹${disputeTx.requestAmount})`,
        description: disputeReason.trim(),
        category: 'TRANSACTION_DISPUTE',
        priority: 'HIGH',
        transactionId: disputeTx.id,
      })
      setNotice(`Dispute ticket ${tkt.ticketNumber} created. Track it in Support & KYC.`)
      setDisputeTx(null)
      setDisputeReason('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create dispute')
    } finally {
      setSubmittingDispute(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p>Search history, refresh pending transactions, print receipts, and export CSV.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void downloadCsvReport({ status: status || undefined, type: type || undefined, search: search || undefined })}
        >
          Export CSV
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="toolbar">
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
        </select>
        <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All Services</option>
          <option value="RECHARGE_MOBILE">RECHARGE_MOBILE</option>
          <option value="RECHARGE_DTH">RECHARGE_DTH</option>
          <option value="BBPS_ELECTRICITY">BBPS_ELECTRICITY</option>
          <option value="DMT_DOMESTIC">DMT_DOMESTIC</option>
        </select>
        <input
          className="input"
          placeholder="Search mobile / account / ref…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          Search
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Service / Op</th>
                <th>Account</th>
                <th>Request</th>
                <th>Commission</th>
                <th>Deducted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="muted">Loading…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8} className="muted">No transactions found.</td></tr>
              ) : (
                items.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <code>{tx.transactionIdDisplay}</code>
                      <div className="muted" style={{ fontSize: '0.75rem' }}>
                        {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      {tx.transactionType}
                      <div className="muted" style={{ fontSize: '0.75rem' }}>{tx.operatorId || '—'}</div>
                    </td>
                    <td>{tx.accountNumber || '—'}</td>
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
                    <td>
                      <div className="actions-row">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(tx)}>
                          Receipt
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setDisputeTx(tx)
                            setDisputeReason('')
                          }}
                        >
                          Dispute
                        </button>
                        {tx.status === 'PENDING' ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => void handleCheckStatus(tx)}
                          >
                            Refresh
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Receipt #{selected.transactionIdDisplay}</h2>
              <span className="badge badge-info">{selected.status}</span>
            </div>
            <div className="kv-row"><span>Service</span><strong>{selected.transactionType}</strong></div>
            <div className="kv-row"><span>Operator</span><strong>{selected.operatorId || '—'}</strong></div>
            <div className="kv-row"><span>Account</span><strong>{selected.accountNumber}</strong></div>
            <div className="kv-row"><span>Request Amount</span><strong>{inr(selected.requestAmount)}</strong></div>
            <div className="kv-row"><span>Commission</span><strong>{inr(selected.realizedCommissionAmount ?? selected.quotedCommissionAmount)}</strong></div>
            <div className="kv-row"><span>Net Deducted</span><strong>{inr(selected.finalDeductedAmount ?? selected.quotedDeductedAmount)}</strong></div>
            <div className="kv-row"><span>Provider Ref</span><strong>{selected.providerTransactionId || '—'}</strong></div>
            <div className="kv-row"><span>Timestamp</span><strong>{new Date(selected.createdAt).toLocaleString()}</strong></div>
            <div className="modal-actions no-print">
              <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Print</button>
              <button type="button" className="btn btn-primary" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      ) : null}

      {disputeTx ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleSubmitDispute}>
            <div className="modal-header">
              <h2>Raise Dispute #{disputeTx.transactionIdDisplay}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDisputeTx(null)}>Close</button>
            </div>
            <div className="kv-row"><span>Account</span><strong>{disputeTx.accountNumber || '—'}</strong></div>
            <div className="kv-row"><span>Amount</span><strong>{inr(disputeTx.requestAmount)}</strong></div>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Describe the issue</label>
              <textarea
                required
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="e.g. Amount deducted from wallet but customer mobile not recharged"
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDisputeTx(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submittingDispute}>
                {submittingDispute ? 'Submitting…' : 'Submit Dispute'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
