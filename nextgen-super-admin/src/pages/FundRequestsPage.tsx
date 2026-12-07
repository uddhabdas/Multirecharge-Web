import { useEffect, useState } from 'react'
import {
  approveFundRequest,
  listFundRequests,
  rejectFundRequest,
} from '../api/admin'
import type { FundRequestItem, FundRequestStatus } from '../types/api'

function inr(v: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v)
}

export function FundRequestsPage() {
  const [items, setItems] = useState<FundRequestItem[]>([])
  const [status, setStatus] = useState<FundRequestStatus | ''>('PENDING')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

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

  async function handleApprove(item: FundRequestItem) {
    setError(null)
    try {
      await approveFundRequest(item.id)
      setNotice(`Approved ${inr(item.amount)} for ${item.tenantId}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approval failed')
    }
  }

  async function handleReject(item: FundRequestItem) {
    setError(null)
    try {
      await rejectFundRequest(item.id)
      setNotice(`Rejected request ${item.id.slice(0, 8)}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rejection failed')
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
                <tr><td colSpan={7} className="muted">Loading requests…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} className="muted">No fund requests found.</td></tr>
              ) : (
                items.map((f) => (
                  <tr key={f.id}>
                    <td><code>{f.tenantId}</code></td>
                    <td>
                      <strong>{f.requesterOwnerType}</strong>
                      <div className="muted" style={{ fontSize: '0.76rem' }}>{f.requesterOwnerId.slice(0, 8)}…</div>
                    </td>
                    <td><strong>{inr(f.amount)}</strong></td>
                    <td>
                      <span className="badge badge-info">{f.paymentMode}</span>{' '}
                      <span className="muted">{f.bankReference || '—'}</span>
                    </td>
                    <td>
                      <span
                        className={
                          f.status === 'APPROVED'
                            ? 'badge badge-ok'
                            : f.status === 'REJECTED'
                              ? 'badge badge-danger'
                              : 'badge badge-warn'
                        }
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="muted">{new Date(f.createdAt).toLocaleString()}</td>
                    <td>
                      {f.status === 'PENDING' ? (
                        <div className="actions-row">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => void handleApprove(f)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => void handleReject(f)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="muted">{f.reviewNotes || '—'}</span>
                      )}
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
