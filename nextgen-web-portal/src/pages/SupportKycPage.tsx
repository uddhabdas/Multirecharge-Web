import { useEffect, useState, type FormEvent } from 'react'
import {
  approveKycDocument,
  createSupportTicket,
  listKycQueue,
  listMyKycDocuments,
  listSupportTickets,
  rejectKycDocument,
  uploadKycDocument,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { Modal } from '../components'
import type {
  KycDocType,
  KycDocumentItem,
  SupportTicketItem,
  TicketCategory,
} from '../types/api'

const DOC_TYPES: { value: KycDocType; label: string }[] = [
  { value: 'PAN', label: 'PAN Card' },
  { value: 'AADHAAR_FRONT', label: 'Aadhaar Front' },
  { value: 'AADHAAR_BACK', label: 'Aadhaar Back' },
  { value: 'SHOP_PHOTO', label: 'Shop / Outlet Photo' },
  { value: 'CANCELLED_CHEQUE', label: 'Cancelled Cheque' },
  { value: 'GST_CERT', label: 'GST Certificate' },
]

export function SupportKycPage() {
  const { user } = useAuth()
  const isDistributor = user?.role === 'DISTRIBUTOR' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

  const [tab, setTab] = useState<'tickets' | 'kyc'>('tickets')
  const [tickets, setTickets] = useState<SupportTicketItem[]>([])
  const [myDocs, setMyDocs] = useState<KycDocumentItem[]>([])
  const [kycQueue, setKycQueue] = useState<KycDocumentItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState<TicketCategory>('TRANSACTION_DISPUTE')
  const [priority, setPriority] = useState('NORMAL')
  const [description, setDescription] = useState('')
  const [savingTicket, setSavingTicket] = useState(false)

  const [docType, setDocType] = useState<KycDocType>('PAN')
  const [docNumber, setDocNumber] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [rejectDocId, setRejectDocId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('Document unclear or mismatch')
  const [rejecting, setRejecting] = useState(false)

  async function load() {
    setError(null)
    try {
      const [tRes, kRes, qRes] = await Promise.all([
        listSupportTickets(),
        listMyKycDocuments(),
        isDistributor ? listKycQueue('PENDING') : Promise.resolve(null),
      ])
      setTickets(tRes.content)
      setMyDocs(kRes)
      if (qRes) setKycQueue(qRes.content)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load support & KYC data')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleCreateTicket(e: FormEvent) {
    e.preventDefault()
    setSavingTicket(true)
    setError(null)
    setNotice(null)
    try {
      const tkt = await createSupportTicket({
        subject: subject.trim(),
        description: description.trim(),
        category,
        priority,
      })
      setNotice(`Ticket ${tkt.ticketNumber} created.`)
      setSubject('')
      setDescription('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ticket creation failed')
    } finally {
      setSavingTicket(false)
    }
  }

  async function handleUploadKyc(e: FormEvent) {
    e.preventDefault()
    if (!file) {
      setError('Select an image or PDF file first')
      return
    }
    setUploading(true)
    setError(null)
    setNotice(null)
    try {
      await uploadKycDocument(file, docType, docNumber)
      setNotice(`${docType} uploaded for verification.`)
      setDocNumber('')
      setFile(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'KYC upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function handleApprove(id: string) {
    try {
      await approveKycDocument(id)
      setNotice('KYC approved.')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approval failed')
    }
  }

  function openRejectModal(id: string) {
    setRejectDocId(id)
    setRejectReason('Document unclear or mismatch')
  }

  async function handleConfirmReject(e: FormEvent) {
    e.preventDefault()
    if (!rejectDocId || !rejectReason.trim()) return
    setRejecting(true)
    try {
      await rejectKycDocument(rejectDocId, rejectReason.trim())
      setNotice('KYC rejected.')
      setRejectDocId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rejection failed')
    } finally {
      setRejecting(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Support &amp; KYC</h1>
          <p>Get help with transactions, track ticket updates, and complete outlet KYC verification.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="tabs" style={{ marginBottom: '1.15rem' }}>
        <button
          type="button"
          className={`tab ${tab === 'tickets' ? 'active' : ''}`}
          onClick={() => setTab('tickets')}
        >
          Support Tickets ({tickets.length})
        </button>
        <button
          type="button"
          className={`tab ${tab === 'kyc' ? 'active' : ''}`}
          onClick={() => setTab('kyc')}
        >
          KYC Documents ({myDocs.length})
        </button>
      </div>

      {tab === 'tickets' ? (
        <div className="grid-2">
          <form className="panel" onSubmit={handleCreateTicket}>
            <div className="panel-header">
              <h2>Raise Support Ticket</h2>
            </div>
            <div className="form-grid" style={{ marginBottom: '0.85rem' }}>
              <div className="form-field">
                <label>Category</label>
                <select className="select" value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
                  <option value="TRANSACTION_DISPUTE">Transaction Dispute</option>
                  <option value="WALLET_ISSUE">Wallet / Fund Issue</option>
                  <option value="KYC_QUERY">KYC Query</option>
                  <option value="TECHNICAL">Technical</option>
                  <option value="GENERAL">General</option>
                </select>
              </div>
              <div className="form-field">
                <label>Priority</label>
                <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="LOW">LOW</option>
                  <option value="NORMAL">NORMAL</option>
                  <option value="HIGH">HIGH</option>
                </select>
              </div>
            </div>
            <div className="form-field" style={{ marginBottom: '0.85rem' }}>
              <label>Subject</label>
              <input
                className="input"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Recharge pending over 10 mins"
              />
            </div>
            <div className="form-field" style={{ marginBottom: '1rem' }}>
              <label>Description</label>
              <textarea
                className="textarea"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include transaction ID, mobile number, and exact issue..."
              />
            </div>
            <button type="submit" className="btn btn-obsidian" disabled={savingTicket} style={{ width: '100%', borderRadius: 999 }}>
              {savingTicket ? 'Submitting…' : 'Create Ticket'}
            </button>
          </form>

          <section className="panel">
            <h2>My Tickets</h2>
            <div className="stack">
              {tickets.length === 0 ? (
                <p className="muted">No tickets raised yet.</p>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <code>{t.ticketNumber}</code>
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
                    </div>
                    <strong style={{ display: 'block', marginTop: 4 }}>{t.subject}</strong>
                    <div className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>{t.description}</div>
                    {t.resolutionNotes ? (
                      <div style={{ fontSize: '0.84rem', marginTop: 6 }}>
                        <strong>Resolution:</strong> {t.resolutionNotes}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="stack">
          <div className="grid-2">
            <form className="panel" onSubmit={handleUploadKyc}>
              <div className="panel-header">
                <h2>Upload KYC Document</h2>
              </div>
              <div className="form-field" style={{ marginBottom: '0.85rem' }}>
                <label>Document Type</label>
                <select className="select" value={docType} onChange={(e) => setDocType(e.target.value as KycDocType)}>
                  {DOC_TYPES.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-field" style={{ marginBottom: '0.85rem' }}>
                <label>Document Number (Optional)</label>
                <input
                  className="input"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  placeholder="PAN / Aadhaar last 4 / GSTIN"
                />
              </div>
              <div className="form-field" style={{ marginBottom: '1rem' }}>
                <label>File (JPG, PNG, WebP, PDF)</label>
                <input
                  className="input"
                  required
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <button type="submit" className="btn btn-obsidian" disabled={uploading} style={{ width: '100%', borderRadius: 999 }}>
                {uploading ? 'Uploading…' : 'Submit for Verification'}
              </button>
            </form>

            <section className="panel">
              <h2>My Uploaded KYC</h2>
              <div className="stack">
                {myDocs.length === 0 ? (
                  <p className="muted">No documents uploaded yet. Upload PAN + Aadhaar to verify outlet KYC.</p>
                ) : (
                  myDocs.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        padding: '0.75rem',
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong>{d.docType}</strong>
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
                      </div>
                      <div className="muted" style={{ fontSize: '0.82rem', marginTop: 4 }}>
                        {d.fileName} {d.docNumber ? `· ${d.docNumber}` : ''}
                      </div>
                      {d.rejectionReason ? (
                        <div style={{ fontSize: '0.82rem', color: 'var(--danger)', marginTop: 4 }}>
                          {d.rejectionReason}
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {isDistributor && kycQueue.length > 0 ? (
            <section className="panel">
              <h2>Pending Retailer KYC Queue</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Doc Type</th>
                      <th>Number</th>
                      <th>File</th>
                      <th>Uploaded</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kycQueue.map((d) => (
                      <tr key={d.id}>
                        <td><strong>{d.docType}</strong></td>
                        <td>{d.docNumber || '—'}</td>
                        <td>{d.fileName}</td>
                        <td className="muted">{new Date(d.createdAt).toLocaleString()}</td>
                        <td>
                          <div className="actions-row">
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleApprove(d.id)}>
                              Approve
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => openRejectModal(d.id)}>
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </div>
      )}

      {rejectDocId ? (
        <Modal title="Reject KYC Document" onClose={() => setRejectDocId(null)} maxWidth={440}>
          <form onSubmit={handleConfirmReject}>
            <div className="form-field">
              <label>Rejection Reason</label>
              <textarea
                className="textarea"
                required
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain clearly so the partner can re-upload..."
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setRejectDocId(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={rejecting}>
                {rejecting ? 'Rejecting…' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
