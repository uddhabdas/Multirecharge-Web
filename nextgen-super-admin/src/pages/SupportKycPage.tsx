import { useEffect, useState, type FormEvent } from 'react'
import {
  approveKycDocument,
  listKycQueue,
  listSupportTickets,
  rejectKycDocument,
  updateSupportTicket,
  viewKycFile,
} from '../api/admin'
import type {
  KycDocumentItem,
  KycStatus,
  SupportTicketItem,
  TicketStatus,
} from '../types/api'

export function SupportKycPage() {
  const [tab, setTab] = useState<'tickets' | 'kyc'>('tickets')
  const [ticketStatus, setTicketStatus] = useState<TicketStatus | ''>('OPEN')
  const [kycStatus, setKycStatus] = useState<KycStatus | ''>('PENDING')
  const [tenantFilter, setTenantFilter] = useState('')

  const [tickets, setTickets] = useState<SupportTicketItem[]>([])
  const [kycDocs, setKycDocs] = useState<KycDocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [activeTicket, setActiveTicket] = useState<SupportTicketItem | null>(null)
  const [nextTicketStatus, setNextTicketStatus] = useState<TicketStatus>('RESOLVED')
  const [resolutionNotes, setResolutionNotes] = useState('')

  const [rejectDoc, setRejectDoc] = useState<KycDocumentItem | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [tRes, kRes] = await Promise.all([
        listSupportTickets({ status: ticketStatus, tenantId: tenantFilter.trim() || undefined }),
        listKycQueue({ status: kycStatus, tenantId: tenantFilter.trim() || undefined }),
      ])
      setTickets(tRes.content)
      setKycDocs(kRes.content)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load queue')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [ticketStatus, kycStatus])

  async function handleSaveTicket(e: FormEvent) {
    e.preventDefault()
    if (!activeTicket) return
    setError(null)
    try {
      await updateSupportTicket(activeTicket.id, {
        status: nextTicketStatus,
        resolutionNotes: resolutionNotes.trim(),
      })
      setNotice(`Ticket ${activeTicket.ticketNumber} updated to ${nextTicketStatus}.`)
      setActiveTicket(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update ticket')
    }
  }

  async function handleApproveKyc(doc: KycDocumentItem) {
    setError(null)
    try {
      await approveKycDocument(doc.id)
      setNotice(`Approved ${doc.docType} for tenant ${doc.tenantId}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'KYC approval failed')
    }
  }

  async function handleRejectKyc(e: FormEvent) {
    e.preventDefault()
    if (!rejectDoc) return
    setError(null)
    try {
      await rejectKycDocument(rejectDoc.id, rejectReason.trim() || 'Document unclear or mismatch.')
      setNotice(`Rejected ${rejectDoc.docType} (${rejectDoc.fileName}).`)
      setRejectDoc(null)
      setRejectReason('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'KYC rejection failed')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Support &amp; KYC</h1>
          <p>Resolve retailer/distributor transaction disputes and verify uploaded KYC documents.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="toolbar">
        <button
          type="button"
          className={`btn ${tab === 'tickets' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('tickets')}
        >
          Disputes &amp; Tickets ({tickets.length})
        </button>
        <button
          type="button"
          className={`btn ${tab === 'kyc' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('kyc')}
        >
          KYC Queue ({kycDocs.length})
        </button>

        <input
          className="input"
          placeholder="Filter by tenantId…"
          value={tenantFilter}
          onChange={(e) => setTenantFilter(e.target.value)}
        />
        {tab === 'tickets' ? (
          <select
            className="select"
            value={ticketStatus}
            onChange={(e) => setTicketStatus(e.target.value as TicketStatus | '')}
          >
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
            <option value="">All Statuses</option>
          </select>
        ) : (
          <select
            className="select"
            value={kycStatus}
            onChange={(e) => setKycStatus(e.target.value as KycStatus | '')}
          >
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="">All Statuses</option>
          </select>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()}>
          Refresh
        </button>
      </div>

      <section className="panel">
        {tab === 'tickets' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Tenant</th>
                  <th>Category / Priority</th>
                  <th>Subject &amp; Details</th>
                  <th>SLA Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="muted">Loading…</td></tr>
                ) : tickets.length === 0 ? (
                  <tr><td colSpan={7} className="muted">No tickets matching filter.</td></tr>
                ) : (
                  tickets.map((t) => (
                    <tr key={t.id}>
                      <td><code>{t.ticketNumber}</code></td>
                      <td>{t.tenantId}</td>
                      <td>
                        {t.category}
                        <div className="muted" style={{ fontSize: '0.75rem' }}>{t.priority}</div>
                      </td>
                      <td>
                        <strong>{t.subject}</strong>
                        <div className="muted" style={{ fontSize: '0.82rem', maxWidth: 340 }}>
                          {t.description}
                        </div>
                        {t.resolutionNotes ? (
                          <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                            <strong>Notes:</strong> {t.resolutionNotes}
                          </div>
                        ) : null}
                      </td>
                      <td className="muted">
                        {t.slaDueAt ? new Date(t.slaDueAt).toLocaleString() : '—'}
                      </td>
                      <td>
                        <span
                          className={
                            t.status === 'RESOLVED' || t.status === 'CLOSED'
                              ? 'badge badge-ok'
                              : t.status === 'IN_PROGRESS'
                                ? 'badge badge-info'
                                : 'badge badge-warn'
                          }
                        >
                          {t.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setActiveTicket(t)
                            setNextTicketStatus(t.status === 'OPEN' ? 'IN_PROGRESS' : 'RESOLVED')
                            setResolutionNotes(t.resolutionNotes || '')
                          }}
                        >
                          Update / Resolve
                        </button>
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
                  <th>Tenant</th>
                  <th>Doc Type</th>
                  <th>Doc Number</th>
                  <th>File</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="muted">Loading…</td></tr>
                ) : kycDocs.length === 0 ? (
                  <tr><td colSpan={7} className="muted">No KYC documents matching filter.</td></tr>
                ) : (
                  kycDocs.map((d) => (
                    <tr key={d.id}>
                      <td>{d.tenantId}</td>
                      <td><strong>{d.docType}</strong></td>
                      <td>{d.docNumber || '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void viewKycFile(d.id)}
                        >
                          View ({d.fileName})
                        </button>
                      </td>
                      <td>
                        <span
                          className={
                            d.status === 'APPROVED'
                              ? 'badge badge-ok'
                              : d.status === 'REJECTED'
                                ? 'badge badge-danger'
                                : 'badge badge-warn'
                          }
                        >
                          {d.status}
                        </span>
                        {d.rejectionReason ? (
                          <div className="muted" style={{ fontSize: '0.75rem' }}>{d.rejectionReason}</div>
                        ) : null}
                      </td>
                      <td className="muted">{new Date(d.createdAt).toLocaleString()}</td>
                      <td>
                        {d.status === 'PENDING' ? (
                          <div className="actions-row">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => void handleApproveKyc(d)}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => {
                                setRejectDoc(d)
                                setRejectReason('')
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="muted">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {activeTicket ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleSaveTicket}>
            <div className="modal-header">
              <h2>Update {activeTicket.ticketNumber}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveTicket(null)}>
                Close
              </button>
            </div>
            <div className="field">
              <label>New Status</label>
              <select
                value={nextTicketStatus}
                onChange={(e) => setNextTicketStatus(e.target.value as TicketStatus)}
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
            <div className="field">
              <label>Resolution Notes</label>
              <textarea
                rows={4}
                required
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Explain action taken or refund status..."
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setActiveTicket(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">Save Update</button>
            </div>
          </form>
        </div>
      ) : null}

      {rejectDoc ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleRejectKyc}>
            <div className="modal-header">
              <h2>Reject {rejectDoc.docType}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejectDoc(null)}>
                Close
              </button>
            </div>
            <div className="field">
              <label>Rejection Reason</label>
              <input
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Document blurry or PAN mismatch"
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setRejectDoc(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger">Reject Document</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
