import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, RefreshCw, Search, XCircle } from 'lucide-react'
import { listDisputes, listTenants, resolveDispute, type DisputeItem } from '../api/admin'
import {
  ActionMenu,
  Modal,
  Pagination,
  shortDate,
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type { DisputeStatus, TenantSummary } from '../types/api'

export function DisputesPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState<DisputeItem[]>([])
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [tenantFilter, setTenantFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<DisputeStatus | ''>('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [target, setTarget] = useState<{ item: DisputeItem; mode: 'resolve' | 'view' } | null>(null)
  const [nextStatus, setNextStatus] = useState<DisputeStatus>('RESOLVED')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async (targetPage = page) => {
    setLoading(true)
    setError(null)
    try {
      const [res, tList] = await Promise.all([listDisputes(targetPage), listTenants()])
      setItems(Array.isArray(res?.content) ? res.content : [])
      setTotalPages(Math.max(res?.totalPages || 1, 1))
      setTotalElements(res?.totalElements || 0)
      setTenants(tList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load disputes')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void load(page)
  }, [page])

  async function handleResolve() {
    if (!target) return
    setSaving(true)
    try {
      await resolveDispute(target.item.id, nextStatus, notes.trim() || nextStatus)
      showToast(`Dispute ${target.item.id.slice(0, 8)} marked ${nextStatus}`, 'success')
      setTarget(null)
      setNotes('')
      await load(page)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update dispute', 'error')
    } finally {
      setSaving(false)
    }
  }

  const filtered = items.filter((d) => {
    if (tenantFilter && d.tenantId !== tenantFilter) return false
    if (statusFilter && d.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      d.transactionId.toLowerCase().includes(q) ||
      d.reason.toLowerCase().includes(q) ||
      d.tenantId.toLowerCase().includes(q)
    )
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dispute Tickets</h1>
          <p>Review and resolve partner complaints on pending or failed transactions.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load(page)}>
          <RefreshCw size={14} /> Refresh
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DisputeStatus | '')}
        >
          <option value="">All Status</option>
          <option value="OPEN">Open</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>

        <div className="search-input-wrap">
          <Search size={15} className="search-input-icon" />
          <input
            className="input"
            placeholder="Search by Txn ID or reason…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>
      </div>

      <section className="panel">
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tenant</th>
                <th>Txn ID</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Created On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>Loading disputes…</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>No dispute tickets found.</td>
                </tr>
              ) : (
                filtered.map((d, idx) => (
                  <tr key={d.id}>
                    <td style={{ color: 'var(--text-secondary)' }}>{page * 25 + idx + 1}</td>
                    <td><code>{d.tenantId}</code></td>
                    <td><code>{d.transactionId.slice(0, 12)}…</code></td>
                    <td>{d.reason}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{shortDate(d.createdAt)}</td>
                    <td>
                      {d.status === 'OPEN' || d.status === 'IN_REVIEW' ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setNextStatus('RESOLVED')
                            setNotes('Resolved & refunded/settled')
                            setTarget({ item: d, mode: 'resolve' })
                          }}
                        >
                          <CheckCircle2 size={13} /> Resolve
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setTarget({ item: d, mode: 'view' })}
                        >
                          <Eye size={13} /> View
                        </button>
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
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              No dispute tickets found.
            </div>
          ) : (
            <div className="admin-mobile-list">
              {filtered.map((d) => (
                <div key={d.id} className="mobile-card">
                  <div className="mobile-card-row">
                    <div className="mobile-card-left">
                      <div className="mobile-card-icon">
                        <AlertCircle size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: '0.86rem' }}>
                          {d.transactionId.slice(0, 14)}…
                        </strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-primary)' }}>
                          {d.reason}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {d.tenantId} · {shortDate(d.createdAt)}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <StatusBadge status={d.status} />
                      <ActionMenu
                        items={
                          d.status === 'OPEN' || d.status === 'IN_REVIEW'
                            ? [
                                {
                                  label: 'Resolve Dispute',
                                  icon: <CheckCircle2 size={14} />,
                                  onClick: () => {
                                    setNextStatus('RESOLVED')
                                    setNotes('Resolved & refunded/settled')
                                    setTarget({ item: d, mode: 'resolve' })
                                  },
                                },
                                {
                                  label: 'Mark In Review',
                                  icon: <Eye size={14} />,
                                  onClick: () => {
                                    setNextStatus('IN_REVIEW')
                                    setNotes('Under investigation')
                                    setTarget({ item: d, mode: 'resolve' })
                                  },
                                },
                                {
                                  label: 'Reject Dispute',
                                  icon: <XCircle size={14} />,
                                  danger: true,
                                  onClick: () => {
                                    setNextStatus('REJECTED')
                                    setNotes('Transaction verified successful')
                                    setTarget({ item: d, mode: 'resolve' })
                                  },
                                },
                              ]
                            : [
                                {
                                  label: 'View Details',
                                  icon: <Eye size={14} />,
                                  onClick: () => setTarget({ item: d, mode: 'view' }),
                                },
                              ]
                        }
                      />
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

      {target ? (
        <Modal
          title={target.mode === 'resolve' ? 'Resolve Dispute' : 'Dispute Details'}
          onClose={() => setTarget(null)}
          maxWidth={440}
        >
          <div className="confirm-summary">
            <div className="confirm-row">
              <span>Tenant</span>
              <strong>{target.item.tenantId}</strong>
            </div>
            <div className="confirm-row">
              <span>Transaction ID</span>
              <code>{target.item.transactionId}</code>
            </div>
            <div className="confirm-row">
              <span>Reason</span>
              <strong>{target.item.reason}</strong>
            </div>
            <div className="confirm-row">
              <span>Current Status</span>
              <StatusBadge status={target.item.status} />
            </div>
          </div>

          {target.mode === 'resolve' ? (
            <>
              <div className="form-field" style={{ marginBottom: '0.85rem' }}>
                <label>Resolution Status</label>
                <select
                  className="select"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as DisputeStatus)}
                >
                  <option value="IN_REVIEW">In Review</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
              <div className="form-field">
                <label>Resolution Notes</label>
                <input
                  className="input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter resolution remarks"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setTarget(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={nextStatus === 'REJECTED' ? 'btn btn-danger' : 'btn btn-primary'}
                  disabled={saving}
                  onClick={() => void handleResolve()}
                >
                  {saving ? 'Saving…' : 'Confirm'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <strong>Resolution Notes:</strong> {target.item.resolutionNotes || '—'}
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-primary" onClick={() => setTarget(null)}>
                  Close
                </button>
              </div>
            </>
          )}
        </Modal>
      ) : null}
    </div>
  )
}
