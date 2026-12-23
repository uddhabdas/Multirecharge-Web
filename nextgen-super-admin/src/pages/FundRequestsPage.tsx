import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, CreditCard, RefreshCw, XCircle } from 'lucide-react'
import {
  approveFundRequest,
  listFundRequests,
  listTenants,
  rejectFundRequest,
  sendSecurityOtp,
} from '../api/admin'
import {
  ActionMenu,
  ConfirmModal,
  inr,
  Modal,
  Pagination,
  shortDate,
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type { FundRequestItem, FundRequestStatus, TenantSummary } from '../types/api'

export function FundRequestsPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState<FundRequestItem[]>([])
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [tenantFilter, setTenantFilter] = useState('')
  const [status, setStatus] = useState<FundRequestStatus | ''>('PENDING')
  const [dateFilter, setDateFilter] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject'
    item: FundRequestItem
  } | null>(null)
  const [notes, setNotes] = useState('')
  const [creditTpin, setCreditTpin] = useState('')
  const [creditOtp, setCreditOtp] = useState('')
  const [otpHint, setOtpHint] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(
    async (targetPage = page) => {
      setLoading(true)
      setError(null)
      try {
        const [resPage, tList] = await Promise.all([
          listFundRequests(status, targetPage),
          listTenants(),
        ])
        setItems(resPage.content)
        setTotalPages(Math.max(resPage.totalPages, 1))
        setTotalElements(resPage.totalElements)
        setTenants(tList)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load fund requests')
      } finally {
        setLoading(false)
      }
    },
    [status, page],
  )

  useEffect(() => {
    void load(page)
  }, [status, page])

  async function handleSendOtp() {
    try {
      const res = await sendSecurityOtp('CREDIT_GRANT', 'SMS')
      setOtpHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget}. Valid ${Math.round(res.expiresInSeconds / 60)} min.`,
      )
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to send OTP', 'error')
    }
  }

  async function executeAction() {
    if (!confirmAction) return
    setSaving(true)
    setError(null)
    try {
      const { type, item } = confirmAction
      if (type === 'approve') {
        await approveFundRequest(item.id, {
          notes: notes.trim() || 'Approved by Super Admin',
          tpin: creditTpin.trim() || undefined,
          otp: creditOtp.trim(),
        })
        showToast(`Approved ${inr(item.amount)} for ${item.tenantId}`, 'success')
      } else {
        await rejectFundRequest(item.id, notes.trim() || 'Rejected by Super Admin')
        showToast(`Rejected request ${item.id.slice(0, 8)}`, 'info')
      }
      setConfirmAction(null)
      setNotes('')
      setCreditTpin('')
      setCreditOtp('')
      setOtpHint(null)
      await load(page)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Action failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const filtered = items.filter((f) => {
    if (tenantFilter && f.tenantId !== tenantFilter) return false
    if (dateFilter && !f.createdAt.startsWith(dateFilter)) return false
    return true
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Fund Requests</h1>
          <p>Approve or reject wallet load requests from tenants, distributors, and retailers.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => void load(page)}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="toolbar">
        <select
          className="select"
          value={tenantFilter}
          onChange={(e) => setTenantFilter(e.target.value)}
        >
          <option value="">All Tenants</option>
          {tenants.map((t) => (
            <option key={t.tenantId} value={t.tenantId}>
              {t.brandName} ({t.tenantId})
            </option>
          ))}
        </select>

        <select
          className="select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as FundRequestStatus | '')
            setPage(0)
          }}
        >
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="">All Status</option>
        </select>

        <input
          type="date"
          className="input"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />
      </div>

      <section className="panel">
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tenant</th>
                <th>Requester</th>
                <th>Amount</th>
                <th>Mode / UTR</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading requests…</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>No fund requests found.</td>
                </tr>
              ) : (
                filtered.map((f, idx) => (
                  <tr key={f.id}>
                    <td style={{ color: 'var(--text-secondary)' }}>{page * 25 + idx + 1}</td>
                    <td><code>{f.tenantId}</code></td>
                    <td>
                      <strong>{f.requesterOwnerType}</strong>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                        {f.requesterOwnerId.slice(0, 8)}…
                      </div>
                    </td>
                    <td><strong>{inr(f.amount)}</strong></td>
                    <td>
                      <span className="badge badge-info">{f.paymentMode}</span>{' '}
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        {f.bankReference || '—'}
                      </span>
                    </td>
                    <td><StatusBadge status={f.status} /></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{shortDate(f.createdAt)}</td>
                    <td>
                      {f.status === 'PENDING' ? (
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setNotes('Approved by Super Admin')
                              setConfirmAction({ type: 'approve', item: f })
                            }}
                          >
                            <CheckCircle2 size={13} />
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              setNotes('Rejected by Super Admin')
                              setConfirmAction({ type: 'reject', item: f })
                            }}
                          >
                            <XCircle size={13} />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          {f.reviewNotes || '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mobile-only">
          {loading ? (
            <SkeletonList count={4} />
          ) : filtered.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>No fund requests found.</div>
          ) : (
            <div className="admin-mobile-list">
              {filtered.map((f) => (
                <div key={f.id} className="mobile-card">
                  <div className="mobile-card-row">
                    <div className="mobile-card-left">
                      <div className="mobile-card-icon">
                        <CreditCard size={17} />
                      </div>
                      <div>
                        <strong style={{ fontSize: '0.88rem' }}>{f.tenantId}</strong>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                          {inr(f.amount)} · {f.paymentMode}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {shortDate(f.createdAt)} {f.bankReference ? `· UTR ${f.bankReference}` : ''}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <StatusBadge status={f.status} />
                      {f.status === 'PENDING' ? (
                        <ActionMenu
                          items={[
                            {
                              label: 'Approve Request',
                              icon: <CheckCircle2 size={14} />,
                              onClick: () => {
                                setNotes('Approved by Super Admin')
                                setConfirmAction({ type: 'approve', item: f })
                              },
                            },
                            {
                              label: 'Reject Request',
                              icon: <XCircle size={14} />,
                              danger: true,
                              onClick: () => {
                                setNotes('Rejected by Super Admin')
                                setConfirmAction({ type: 'reject', item: f })
                              },
                            },
                          ]}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={25}
          onPageChange={setPage}
        />
      </section>

      {confirmAction && confirmAction.type === 'approve' ? (
        <Modal title="Approve & Verify Credit Grant" onClose={() => setConfirmAction(null)} maxWidth={440}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void executeAction()
            }}
          >
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0, marginBottom: '0.85rem' }}>
              <div className="receipt-row"><span>Tenant</span><strong>{confirmAction.item.tenantId}</strong></div>
              <div className="receipt-row"><span>Requester</span><strong>{confirmAction.item.requesterOwnerType}</strong></div>
              <div className="receipt-row"><span>Amount</span><strong>{inr(confirmAction.item.amount)}</strong></div>
              <div className="receipt-row"><span>UTR / Reference</span><strong>{confirmAction.item.bankReference || '—'}</strong></div>
            </div>
            <div className="form-field" style={{ marginBottom: '0.75rem' }}>
              <label>Review Notes</label>
              <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="security-verify-box">
              <div className="security-verify-header">
                <span className="security-verify-title">Security Verification</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleSendOtp()}>
                  Send OTP
                </button>
              </div>
              <div className="form-field" style={{ marginBottom: '0.65rem' }}>
                <label>Transaction PIN (T-PIN)</label>
                <input
                  className="input"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={creditTpin}
                  onChange={(e) => setCreditTpin(e.target.value)}
                  placeholder="Enter T-PIN if enabled on your account"
                />
              </div>
              {otpHint ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>{otpHint}</div>
              ) : null}
              <div className="form-field">
                <label>Verification OTP</label>
                <input
                  className="input"
                  required
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  value={creditOtp}
                  onChange={(e) => setCreditOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmAction(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Approving…' : 'Approve & Credit'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmAction && confirmAction.type === 'reject' ? (
        <ConfirmModal
          title="Reject Fund Request?"
          message="Are you sure you want to reject this fund request?"
          rows={[
            { label: 'Tenant', value: confirmAction.item.tenantId },
            { label: 'Requester', value: confirmAction.item.requesterOwnerType },
            { label: 'Amount', value: inr(confirmAction.item.amount) },
            { label: 'Payment Mode', value: confirmAction.item.paymentMode },
            { label: 'UTR / Reference', value: confirmAction.item.bankReference || '—' },
          ]}
          notesLabel="Review Notes"
          notes={notes}
          onNotesChange={setNotes}
          confirmLabel="Reject"
          confirmTone="danger"
          busy={saving}
          onConfirm={() => void executeAction()}
          onClose={() => setConfirmAction(null)}
        />
      ) : null}
    </div>
  )
}
