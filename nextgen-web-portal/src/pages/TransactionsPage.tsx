import { useEffect, useState, type FormEvent } from 'react'
import { Download, FileText, Printer, RefreshCw, Search, Share2 } from 'lucide-react'
import {
  checkTransactionStatus,
  createSupportTicket,
  downloadCsvReport,
  listTransactions,
} from '../api/portal'
import { useBranding } from '../auth/BrandingContext'
import { inr, Modal, NextGenLogo, StatusBadge } from '../components'
import type { TransactionItem } from '../types/api'

export function TransactionsPage() {
  const { branding } = useBranding()
  const [items, setItems] = useState<TransactionItem[]>([])
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [selected, setSelected] = useState<TransactionItem | null>(null)
  const [disputeTx, setDisputeTx] = useState<TransactionItem | null>(null)
  const [disputeReason, setDisputeReason] = useState('')
  const [submittingDispute, setSubmittingDispute] = useState(false)

  async function load(targetPage = page) {
    setLoading(true)
    setError(null)
    try {
      const res = await listTransactions({
        status: status || undefined,
        type: type || undefined,
        search: search || undefined,
        page: targetPage,
        size: 20,
      })
      setItems(res.content)
      setTotalPages(Math.max(1, res.totalPages || 1))
      setTotalElements(res.totalElements ?? res.content.length)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setPage(0)
    void load(0)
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

  async function handleShare(tx: TransactionItem) {
    const text = `${branding.brandName} Receipt\nTxn ID: ${tx.transactionIdDisplay}\nService: ${tx.transactionType}\nAccount: ${tx.accountNumber || '—'}\nAmount: ${inr(tx.requestAmount)}\nStatus: ${tx.status}`
    if (navigator.share) {
      try {
        await navigator.share({ title: `${branding.brandName} Receipt`, text })
      } catch {
        // cancelled
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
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
          onClick={() =>
            void downloadCsvReport({
              status: status || undefined,
              type: type || undefined,
              search: search || undefined,
            })
          }
        >
          <Download size={16} />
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
            placeholder="Search mobile / account / ref…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.3rem' }}
          />
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load(0)}>
          Search
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap desktop-only">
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
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>No transactions found.</td>
                </tr>
              ) : (
                items.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <code>{tx.transactionIdDisplay}</code>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <strong>{tx.transactionType}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {tx.operatorId || '—'}
                      </div>
                    </td>
                    <td>{tx.accountNumber || '—'}</td>
                    <td><strong>{inr(tx.requestAmount)}</strong></td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                      {inr(tx.realizedCommissionAmount ?? tx.quotedCommissionAmount)}
                    </td>
                    <td>{inr(tx.finalDeductedAmount ?? tx.quotedDeductedAmount)}</td>
                    <td><StatusBadge status={tx.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setSelected(tx)}
                        >
                          <FileText size={13} />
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
                            <RefreshCw size={13} />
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

        <div className="mobile-only">
          {loading ? (
            <div style={{ color: 'var(--text-secondary)' }}>Loading…</div>
          ) : items.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)' }}>No transactions found.</div>
          ) : (
            <div className="neo-tx-list">
              {items.map((tx) => {
                const isMob = tx.transactionType.includes('MOBILE')
                const isDth = tx.transactionType.includes('DTH')
                const isBbps = tx.transactionType.includes('BBPS')
                const toneBg = isMob ? '#EDE9FE' : isDth ? '#FEF3C7' : isBbps ? '#DCFCE7' : '#FCE7F3'
                const toneCol = isMob ? '#5B21B6' : isDth ? '#B45309' : isBbps ? '#15803D' : '#BE185D'
                const labelShort = isMob ? 'MOB' : isDth ? 'DTH' : isBbps ? 'BILL' : 'DMT'
                const comm = tx.realizedCommissionAmount ?? tx.quotedCommissionAmount ?? 0
                return (
                  <div key={tx.id} className="neo-tx-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem' }}>
                      <div className="neo-tx-left">
                        <div className="neo-tx-avatar" style={{ background: toneBg, color: toneCol }}>
                          {labelShort}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="neo-tx-title">
                            {tx.operatorId ? `${tx.operatorId} · ` : ''}
                            {tx.accountNumber || tx.transactionIdDisplay}
                          </div>
                          <div className="neo-tx-sub">
                            <StatusBadge status={tx.status} />
                            <span>{new Date(tx.createdAt).toLocaleString()}</span>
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
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', borderTop: '1px dashed var(--border)', paddingTop: '0.45rem' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(tx)}>
                        <FileText size={13} /> Receipt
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
                        <button type="button" className="btn btn-obsidian btn-sm" onClick={() => void handleCheckStatus(tx)}>
                          <RefreshCw size={13} /> Refresh
                        </button>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '1rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid var(--border)',
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Showing {items.length} of {totalElements} transactions
          </span>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page <= 0}
              onClick={() => {
                const next = page - 1
                setPage(next)
                void load(next)
              }}
            >
              Previous
            </button>
            <span className="badge badge-info">
              Page {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page + 1 >= totalPages}
              onClick={() => {
                const next = page + 1
                setPage(next)
                void load(next)
              }}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {selected ? (
        <Modal title={`Receipt #${selected.transactionIdDisplay}`} onClose={() => setSelected(null)} maxWidth={460}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <NextGenLogo size={32} />
              <div>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem', display: 'block' }}>
                  {branding.brandName}
                </strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{branding.businessName}</span>
              </div>
            </div>
            <StatusBadge status={selected.status} />
          </div>

          <div className="receipt-rows">
            <div className="receipt-row">
              <span>Transaction ID</span>
              <code>{selected.transactionIdDisplay}</code>
            </div>
            <div className="receipt-row">
              <span>Service</span>
              <strong>{selected.transactionType}</strong>
            </div>
            <div className="receipt-row">
              <span>Operator</span>
              <strong>{selected.operatorId || '—'}</strong>
            </div>
            <div className="receipt-row">
              <span>Account / Mobile</span>
              <strong>{selected.accountNumber || '—'}</strong>
            </div>
            <div className="receipt-row">
              <span>Request Amount</span>
              <strong>{inr(selected.requestAmount)}</strong>
            </div>
            <div className="receipt-row">
              <span>Commission</span>
              <strong style={{ color: 'var(--success)' }}>
                {inr(selected.realizedCommissionAmount ?? selected.quotedCommissionAmount)}
              </strong>
            </div>
            <div className="receipt-row">
              <span>Net Deducted</span>
              <strong>{inr(selected.finalDeductedAmount ?? selected.quotedDeductedAmount)}</strong>
            </div>
            <div className="receipt-row">
              <span>Provider Ref</span>
              <span>{selected.providerTransactionId || '—'}</span>
            </div>
            <div className="receipt-row">
              <span>Timestamp</span>
              <span>{new Date(selected.createdAt).toLocaleString()}</span>
            </div>
          </div>

          <div className="modal-actions no-print">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleShare(selected)}>
              <Share2 size={14} />
              Share
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
              <Printer size={14} />
              Print
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </Modal>
      ) : null}

      {disputeTx ? (
        <Modal title={`Raise Dispute #${disputeTx.transactionIdDisplay}`} onClose={() => setDisputeTx(null)} maxWidth={480}>
          <form onSubmit={handleSubmitDispute}>
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
              <div className="receipt-row"><span>Account</span><strong>{disputeTx.accountNumber || '—'}</strong></div>
              <div className="receipt-row"><span>Amount</span><strong>{inr(disputeTx.requestAmount)}</strong></div>
            </div>
            <div className="form-field" style={{ marginTop: 14 }}>
              <label>Describe the issue</label>
              <textarea
                className="textarea"
                required
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="e.g. Amount deducted from wallet but customer mobile not recharged"
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDisputeTx(null)}>Cancel</button>
              <button type="submit" className="btn btn-obsidian" disabled={submittingDispute} style={{ borderRadius: 999 }}>
                {submittingDispute ? 'Submitting…' : 'Submit Dispute'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
