import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import {
  approveFundRequest,
  listFundRequests,
  rejectFundRequest,
} from '../api/admin'
import { inr, Modal, StatusBadge } from '../components'
import type { FundRequestItem, FundRequestStatus } from '../types/api'

export function FundRequestsPage() {
  const [items, setItems] = useState<FundRequestItem[]>([])
  const [status, setStatus] = useState<FundRequestStatus | ''>('PENDING')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject'
    item: FundRequestItem
  } | null>(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const page = await listFundRequests(status)
      setItems(page.content)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load fund requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [status])

  async function executeAction() {
    if (!confirmAction) return
    setSaving(true)
    setError(null)
    try {
      const { type, item } = confirmAction
      if (type === 'approve') {
        await approveFundRequest(item.id, notes.trim() || 'Approved by Super Admin')
        setNotice(`Approved ${inr(item.amount)} for ${item.tenantId}.`)
      } else {
        await rejectFundRequest(item.id, notes.trim() || 'Rejected by Super Admin')
        setNotice(`Rejected request ${item.id.slice(0, 8)}.`)
      }
      setConfirmAction(null)
      setNotes('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Fund Requests</h1>
          <p>Approve or reject wallet load requests from tenants, distributors, and retailers.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="toolbar">
        <select
          className="select"
          value={status}
          onChange={(e) => setStatus(e.target.value as FundRequestStatus | '')}
        >
          <option value="PENDING">PENDING</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="">All Statuses</option>
        </select>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Requester</th>
                <th>Amount</th>
                <th>Mode / UTR</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>Loading requests…</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>No fund requests found.</td>
                </tr>
              ) : (
                items.map((f) => (
                  <tr key={f.id}>
                    <td><code>{f.tenantId}</code></td>
                    <td>
                      <strong>{f.requesterOwnerType}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {f.requesterOwnerId.slice(0, 8)}…
                      </div>
                    </td>
                    <td><strong>{inr(f.amount)}</strong></td>
                    <td>
                      <span className="badge badge-info">{f.paymentMode}</span>{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>{f.bankReference || '—'}</span>
                    </td>
                    <td><StatusBadge status={f.status} /></td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(f.createdAt).toLocaleString()}
                    </td>
                    <td>
                      {f.status === 'PENDING' ? (
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setNotes('Approved by Super Admin')
                              setConfirmAction({ type: 'approve', item: f })
                            }}
                          >
                            <CheckCircle2 size={14} />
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
                            <XCircle size={14} />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)' }}>{f.reviewNotes || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {confirmAction ? (
        <Modal
          title={confirmAction.type === 'approve' ? 'Confirm Fund Approval' : 'Confirm Fund Rejection'}
          onClose={() => setConfirmAction(null)}
          maxWidth={460}
        >
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {confirmAction.type === 'approve' ? 'Approve wallet credit of ' : 'Reject fund request of '}
            <strong style={{ color: 'var(--text-primary)' }}>{inr(confirmAction.item.amount)}</strong> for tenant{' '}
            <code>{confirmAction.item.tenantId}</code>?
          </p>
          <div className="form-field">
            <label>Review Notes</label>
            <input
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks"
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmAction(null)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              className={confirmAction.type === 'approve' ? 'btn btn-primary' : 'btn btn-danger'}
              onClick={() => void executeAction()}
            >
              {saving
                ? 'Processing…'
                : confirmAction.type === 'approve'
                  ? 'Confirm Approve'
                  : 'Confirm Reject'}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
