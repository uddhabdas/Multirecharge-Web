import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, FileText, MessageCircle, Printer, ReceiptText, RefreshCw, Search, Share2 } from 'lucide-react'
import {
  checkTransactionStatus,
  createSupportTicket,
  downloadCsvReport,
  listTransactions,
} from '../api/portal'
import { useBranding } from '../auth/BrandingContext'
import {
  EmptyState,
  formatDateTime,
  inr,
  Modal,
  NextGenLogo,
  serviceLabel,
  SkeletonList,
  statusLabel,
  StatusBadge,
  useToast,
} from '../components'
import type { TransactionItem } from '../types/api'

const SERVICE_FILTERS = [
  { value: 'RECHARGE_MOBILE', label: 'Mobile Recharge' },
  { value: 'RECHARGE_DTH', label: 'DTH Recharge' },
  { value: 'BBPS_ELECTRICITY', label: 'Electricity Bill' },
  { value: 'BBPS_WATER', label: 'Water Bill' },
  { value: 'BBPS_GAS', label: 'Gas Bill' },
  { value: 'BBPS_INTERNET', label: 'Broadband Bill' },
  { value: 'DMT_DOMESTIC', label: 'Money Transfer' },
]

function txVisual(type: string) {
  if (type.includes('MOBILE')) return { bg: '#F4F1E6', col: '#141519', label: 'MOB' }
  if (type.includes('DTH')) return { bg: '#FEF3C7', col: '#B45309', label: 'DTH' }
  if (type.includes('BBPS')) return { bg: '#DCFCE7', col: '#15803D', label: 'BILL' }
  return { bg: '#E0F2FE', col: '#0369A1', label: 'SEND' }
}

export function TransactionsPage() {
  const { branding } = useBranding()
  const { showToast } = useToast()
  const [searchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') || ''
  const [items, setItems] = useState<TransactionItem[]>([])
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [search, setSearch] = useState(urlSearch)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<TransactionItem | null>(null)
  const [disputeTx, setDisputeTx] = useState<TransactionItem | null>(null)
  const [disputeReason, setDisputeReason] = useState('')
  const [submittingDispute, setSubmittingDispute] = useState(false)
  const [refreshingId, setRefreshingId] = useState<string | null>(null)

  async function load(targetPage = page, searchOverride?: string) {
    setLoading(true)
    setError(null)
    const q = (searchOverride ?? search).trim()
    try {
      const res = await listTransactions({
        status: status || undefined,
        type: type || undefined,
        search: q || undefined,
        page: targetPage,
        size: 20,
      })
      setItems(res.content)
      setTotalPages(Math.max(1, res.totalPages || 1))
      setTotalElements(res.totalElements ?? res.content.length)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load transactions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setPage(0)
    void load(0)
  }, [status, type])

  useEffect(() => {
    if (urlSearch === search) return
    setSearch(urlSearch)
    setPage(0)
    void load(0, urlSearch)
  }, [urlSearch])

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    setPage(0)
    void load(0)
  }

  async function handleCheckStatus(tx: TransactionItem) {
    setRefreshingId(tx.id)
    try {
      const updated = await checkTransactionStatus(tx.id)
      setItems((prev) => prev.map((it) => (it.id === tx.id ? updated : it)))
      if (selected?.id === tx.id) setSelected(updated)
      showToast(`Status: ${statusLabel(updated.status)}`, updated.status === 'FAILED' ? 'error' : 'success')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not refresh the status.', 'error')
    } finally {
      setRefreshingId(null)
    }
  }

  async function handleSubmitDispute(e: FormEvent) {
    e.preventDefault()
    if (!disputeTx) return
    setSubmittingDispute(true)
    try {
      const tkt = await createSupportTicket({
        subject: `Dispute: ${disputeTx.transactionIdDisplay} (₹${disputeTx.requestAmount})`,
        description: disputeReason.trim(),
        category: 'TRANSACTION_DISPUTE',
        priority: 'HIGH',
        transactionId: disputeTx.id,
      })
      showToast(`Complaint ${tkt.ticketNumber} raised. Track it in Support.`, 'success')
      setDisputeTx(null)
      setDisputeReason('')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not raise the complaint.', 'error')
    } finally {
      setSubmittingDispute(false)
    }
  }

  function receiptText(tx: TransactionItem) {
    return [
      `*${branding.brandName} Payment Receipt*`,
      `${serviceLabel(tx.transactionType)}${tx.operatorId ? ` · ${tx.operatorId.replace(/_/g, ' ')}` : ''}`,
      `Number/Account: ${tx.accountNumber || '—'}`,
      `Amount: ${inr(tx.requestAmount)}`,
      `Status: ${statusLabel(tx.status)}`,
      `Receipt No: ${tx.transactionIdDisplay}`,
      tx.providerTransactionId ? `Reference: ${tx.providerTransactionId}` : '',
      `Date: ${formatDateTime(tx.createdAt)}`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  async function handleShare(tx: TransactionItem) {
    const text = receiptText(tx)
    if (navigator.share) {
      try {
        await navigator.share({ title: `${branding.brandName} Receipt`, text })
      } catch {
        // cancelled
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      showToast('Receipt copied', 'success')
    }
  }

  function goToPage(next: number) {
    setPage(next)
    void load(next)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p>Find any payment, check pending ones, and share receipts.</p>
        </div>
        <button
          type="button"
          className="btn btn-obsidian"
          onClick={() =>
            void downloadCsvReport({
              status: status || undefined,
              type: type || undefined,
              search: search.trim() || undefined,
            })
          }
        >
          <Download size={16} />
          Download report
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <form className="toolbar" onSubmit={handleSearch}>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          <option value="SUCCESS">Successful</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
        </select>
        <select className="select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Service">
          <option value="">All services</option>
          {SERVICE_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <div className="input-icon-wrap" style={{ minWidth: 230, flex: 1 }}>
          <Search size={15} />
          <input
            className="input"
            inputMode="search"
            placeholder="Mobile, account or receipt no."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
        <button type="submit" className="btn btn-ghost btn-sm">
          Search
        </button>
      </form>

      <section className="panel">
        {loading ? (
          <SkeletonList count={5} height={58} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ReceiptText size={22} />}
            title="No transactions found"
            description={search || status || type ? 'Try a different search or filter.' : 'Your payments will show up here.'}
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
                    <th>Wallet debit</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <code>{tx.transactionIdDisplay}</code>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatDateTime(tx.createdAt)}</div>
                      </td>
                      <td>
                        <strong>{serviceLabel(tx.transactionType)}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {tx.operatorId ? tx.operatorId.replace(/_/g, ' ') : '—'}
                        </div>
                      </td>
                      <td>{tx.accountNumber || '—'}</td>
                      <td>
                        <strong>{inr(tx.requestAmount)}</strong>
                      </td>
                      <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                        {inr(tx.realizedCommissionAmount ?? tx.quotedCommissionAmount)}
                      </td>
                      <td>{inr(tx.finalDeductedAmount ?? tx.quotedDeductedAmount)}</td>
                      <td>
                        <StatusBadge status={tx.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(tx)}>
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
                            Report issue
                          </button>
                          {tx.status === 'PENDING' ? (
                            <button
                              type="button"
                              className="btn btn-obsidian btn-sm"
                              disabled={refreshingId === tx.id}
                              onClick={() => void handleCheckStatus(tx)}
                            >
                              <RefreshCw size={13} className={refreshingId === tx.id ? 'spin' : undefined} />
                              Check status
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-only">
              <div className="neo-tx-list">
                {items.map((tx) => {
                  const v = txVisual(tx.transactionType)
                  const comm = tx.realizedCommissionAmount ?? tx.quotedCommissionAmount ?? 0
                  return (
                    <div key={tx.id} className="neo-tx-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.6rem' }}>
                      <button
                        type="button"
                        onClick={() => setSelected(tx)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.65rem',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          textAlign: 'left',
                          width: '100%',
                          color: 'inherit',
                        }}
                      >
                        <div className="neo-tx-left">
                          <div className="neo-tx-avatar" style={{ background: v.bg, color: v.col }}>
                            {v.label}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="neo-tx-title">{tx.accountNumber || tx.transactionIdDisplay}</div>
                            <div className="neo-tx-sub">
                              <StatusBadge status={tx.status} />
                              <span>{formatDateTime(tx.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div className="neo-tx-amount">-{inr(tx.requestAmount)}</div>
                          {Number(comm) > 0 ? <div className="neo-tx-comm">+{inr(comm)} earned</div> : null}
                        </div>
                      </button>
                      {tx.status === 'PENDING' ? (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px dashed var(--border)', paddingTop: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-obsidian btn-sm"
                            disabled={refreshingId === tx.id}
                            onClick={() => void handleCheckStatus(tx)}
                          >
                            <RefreshCw size={13} className={refreshingId === tx.id ? 'spin' : undefined} /> Check status
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.6rem',
            flexWrap: 'wrap',
            marginTop: '1rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid var(--border)',
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Showing {items.length} of {totalElements}
          </span>
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
            <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 0 || loading} onClick={() => goToPage(page - 1)}>
              Previous
            </button>
            <span className="badge badge-info">
              {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => goToPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {selected ? (
        <Modal title="Payment receipt" onClose={() => setSelected(null)} maxWidth={440}>
          <div className="receipt-hero">
            <StatusBadge status={selected.status} />
            <span className="receipt-amount">{inr(selected.requestAmount)}</span>
            <span className="muted-text" style={{ fontSize: '0.8rem' }}>
              {serviceLabel(selected.transactionType)}
              {selected.operatorId ? ` · ${selected.operatorId.replace(/_/g, ' ')}` : ''}
            </span>
          </div>

          {selected.status === 'FAILED' && selected.failureReasonMessage ? (
            <div className="error-box">{selected.failureReasonMessage}</div>
          ) : null}

          <div className="receipt-rows">
            <div className="receipt-row">
              <span>Receipt no.</span>
              <code>{selected.transactionIdDisplay}</code>
            </div>
            <div className="receipt-row">
              <span>Number / Account</span>
              <strong>{selected.accountNumber || '—'}</strong>
            </div>
            {selected.accountName ? (
              <div className="receipt-row">
                <span>Name</span>
                <strong>{selected.accountName}</strong>
              </div>
            ) : null}
            <div className="receipt-row">
              <span>You earned</span>
              <strong style={{ color: 'var(--success)' }}>
                {inr(selected.realizedCommissionAmount ?? selected.quotedCommissionAmount)}
              </strong>
            </div>
            <div className="receipt-row">
              <span>Wallet debit</span>
              <strong>{inr(selected.finalDeductedAmount ?? selected.quotedDeductedAmount)}</strong>
            </div>
            {selected.providerTransactionId ? (
              <div className="receipt-row">
                <span>Operator ref.</span>
                <span>{selected.providerTransactionId}</span>
              </div>
            ) : null}
            <div className="receipt-row">
              <span>Date &amp; time</span>
              <span>{formatDateTime(selected.createdAt)}</span>
            </div>
          </div>

          <div className="receipt-brand">
            <NextGenLogo size={20} />
            {branding.brandName} · {branding.businessName}
          </div>

          <div className="modal-actions no-print" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-whatsapp btn-sm"
              onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(receiptText(selected))}`, '_blank', 'noopener')}
            >
              <MessageCircle size={14} />
              WhatsApp
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleShare(selected)}>
              <Share2 size={14} />
              Share
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
              <Printer size={14} />
              Print
            </button>
            <button type="button" className="btn btn-obsidian btn-sm" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </Modal>
      ) : null}

      {disputeTx ? (
        <Modal title="Report an issue" onClose={() => setDisputeTx(null)} maxWidth={480}>
          <form onSubmit={handleSubmitDispute}>
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
              <div className="receipt-row">
                <span>Receipt no.</span>
                <code>{disputeTx.transactionIdDisplay}</code>
              </div>
              <div className="receipt-row">
                <span>Number / Account</span>
                <strong>{disputeTx.accountNumber || '—'}</strong>
              </div>
              <div className="receipt-row">
                <span>Amount</span>
                <strong>{inr(disputeTx.requestAmount)}</strong>
              </div>
            </div>
            <div className="form-field" style={{ marginTop: 14 }}>
              <label htmlFor="dispute-reason">What went wrong?</label>
              <textarea
                id="dispute-reason"
                className="textarea"
                required
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="e.g. Money was deducted but the customer didn’t get the recharge"
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDisputeTx(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-obsidian" disabled={submittingDispute}>
                {submittingDispute ? 'Submitting…' : 'Submit'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
