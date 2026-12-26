import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Building2, CalendarClock, Eye, Megaphone, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import {
  createPlatformNotice,
  deletePlatformNotice,
  listPlatformNotices,
  listTenants,
  updatePlatformNotice,
} from '../api/admin'
import { ConfirmModal, SkeletonList, useToast } from '../components'
import type { NoticeItem, NoticePayload, NoticeSeverity, NoticeStatus, TenantSummary } from '../types/api'

const SEVERITIES: Array<{ value: NoticeSeverity; label: string; color: string }> = [
  { value: 'INFO', label: 'Update', color: '#141519' },
  { value: 'SUCCESS', label: 'Good news', color: '#16A34A' },
  { value: 'WARNING', label: 'Important', color: '#D97706' },
  { value: 'CRITICAL', label: 'Urgent', color: '#EF4444' },
]

const DAY_PRESETS = [1, 3, 7, 15, 30]

const STATUS_BADGE: Record<NoticeStatus, { label: string; cls: string }> = {
  LIVE: { label: 'Live', cls: 'badge-ok' },
  SCHEDULED: { label: 'Scheduled', cls: 'badge-warn' },
  EXPIRED: { label: 'Ended', cls: 'badge-muted' },
  PAUSED: { label: 'Paused', cls: 'badge-warn' },
}

function severityOf(s: NoticeSeverity) {
  return SEVERITIES.find((x) => x.value === s) ?? SEVERITIES[0]
}

function validDaysOf(n: NoticeItem) {
  const days = Math.round((new Date(n.expiresAt).getTime() - new Date(n.startsAt).getTime()) / 86_400_000)
  return Math.min(365, Math.max(1, days || 1))
}

function toLocalInput(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fmt(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function daysLeft(expiresAt: string) {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (Number.isNaN(ms) || ms <= 0) return 'Ended'
  const hours = Math.ceil(ms / 3_600_000)
  if (hours < 24) return `Ends in ${hours}h`
  const days = Math.ceil(hours / 24)
  return `Ends in ${days} day${days === 1 ? '' : 's'}`
}

interface DraftState {
  title: string
  message: string
  severity: NoticeSeverity
  validDays: number
  targetTenantId: string
  schedule: boolean
  startsAtLocal: string
  showPopup: boolean
}

const EMPTY_DRAFT: DraftState = {
  title: '',
  message: '',
  severity: 'INFO',
  validDays: 7,
  targetTenantId: '',
  schedule: false,
  startsAtLocal: '',
  showPopup: true,
}

export function NoticesPage() {
  const { showToast } = useToast()
  const [notices, setNotices] = useState<NoticeItem[]>([])
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<NoticeItem | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const page = await listPlatformNotices(0, 50)
      setNotices(page.content)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notices.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    listTenants()
      .then(setTenants)
      .catch(() => setTenants([]))
  }, [load])

  const tenantName = useMemo(() => {
    const map = new Map(tenants.map((t) => [t.tenantId, t.businessName || t.brandName || t.tenantId]))
    return (id?: string | null) => (id ? map.get(id) ?? id : 'All businesses')
  }, [tenants])

  function patch<K extends keyof DraftState>(key: K, value: DraftState[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function resetForm() {
    setDraft(EMPTY_DRAFT)
    setEditingId(null)
    setFormError(null)
  }

  function startEdit(n: NoticeItem) {
    setEditingId(n.id)
    setFormError(null)
    setDraft({
      title: n.title,
      message: n.message,
      severity: n.severity,
      validDays: validDaysOf(n),
      targetTenantId: n.tenantId ?? '',
      schedule: n.status === 'SCHEDULED',
      startsAtLocal: toLocalInput(n.startsAt),
      showPopup: n.showPopup,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function buildPayload(): NoticePayload | null {
    const title = draft.title.trim()
    const message = draft.message.trim()
    if (title.length < 3) {
      setFormError('Add a headline of at least 3 characters.')
      return null
    }
    if (!message) {
      setFormError('Write the message for business admins.')
      return null
    }
    if (!Number.isFinite(draft.validDays) || draft.validDays < 1 || draft.validDays > 365) {
      setFormError('Visibility must be between 1 and 365 days.')
      return null
    }
    let startsAt: string | undefined
    const editingEnded = editingId ? notices.find((n) => n.id === editingId)?.status === 'EXPIRED' : false
    if (!draft.schedule && editingEnded) startsAt = new Date().toISOString()
    if (draft.schedule) {
      const d = new Date(draft.startsAtLocal)
      if (!draft.startsAtLocal || Number.isNaN(d.getTime())) {
        setFormError('Pick a valid start date and time.')
        return null
      }
      startsAt = d.toISOString()
    }
    return {
      title,
      message,
      audience: 'ADMIN',
      severity: draft.severity,
      validDays: Math.round(draft.validDays),
      startsAt,
      showPopup: draft.showPopup,
      targetTenantId: draft.targetTenantId || null,
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const payload = buildPayload()
    if (!payload) return
    setSaving(true)
    try {
      if (editingId) {
        const updated = await updatePlatformNotice(editingId, payload)
        setNotices((prev) => prev.map((n) => (n.id === updated.id ? { ...updated, acknowledgedCount: n.acknowledgedCount } : n)))
        showToast('Notice updated', 'success')
      } else {
        const created = await createPlatformNotice(payload)
        setNotices((prev) => [created, ...prev])
        showToast(created.status === 'SCHEDULED' ? 'Notice scheduled' : 'Notice is live for admins', 'success')
      }
      resetForm()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the notice.')
    } finally {
      setSaving(false)
    }
  }

  async function togglePause(n: NoticeItem) {
    setBusyId(n.id)
    try {
      const updated = await updatePlatformNotice(n.id, {
        title: n.title,
        message: n.message,
        audience: 'ADMIN',
        severity: n.severity,
        validDays: validDaysOf(n),
        showPopup: n.showPopup,
        active: !n.active,
        targetTenantId: n.tenantId ?? null,
      })
      setNotices((prev) => prev.map((x) => (x.id === updated.id ? { ...updated, acknowledgedCount: x.acknowledgedCount } : x)))
      showToast(updated.active ? 'Notice resumed' : 'Notice paused', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update the notice.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    const target = pendingDelete
    setBusyId(target.id)
    try {
      await deletePlatformNotice(target.id)
      setNotices((prev) => prev.filter((n) => n.id !== target.id))
      if (editingId === target.id) resetForm()
      showToast('Notice deleted', 'success')
      setPendingDelete(null)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete the notice.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const sev = severityOf(draft.severity)
  const customDays = !DAY_PRESETS.includes(draft.validDays)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notices to Admins</h1>
          <p>
            Broadcast platform updates to business admins. They see it as a popup when they open their portal. Distributors and
            retailers never see these notices.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start', marginBottom: '1.1rem' }}>
        <section className="panel">
          <div className="panel-header">
            <h2>{editingId ? 'Edit notice' : 'New notice'}</h2>
            {editingId ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>

          {formError ? <div className="error-box">{formError}</div> : null}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="form-field">
              <label htmlFor="sa-notice-target">Send to</label>
              <select
                id="sa-notice-target"
                className="select"
                value={draft.targetTenantId}
                onChange={(e) => patch('targetTenantId', e.target.value)}
              >
                <option value="">Admins of all businesses</option>
                {tenants.map((t) => (
                  <option key={t.tenantId} value={t.tenantId}>
                    Admins of {t.businessName || t.brandName} ({t.tenantId})
                  </option>
                ))}
              </select>
              <span className="field-hint">Only business admins receive platform notices.</span>
            </div>

            <div className="form-field">
              <label htmlFor="sa-notice-title">Headline</label>
              <input
                id="sa-notice-title"
                className="input"
                maxLength={160}
                required
                value={draft.title}
                onChange={(e) => patch('title', e.target.value)}
                placeholder="e.g. Scheduled maintenance on Sunday 2–4 AM"
              />
            </div>

            <div className="form-field">
              <label htmlFor="sa-notice-message">Message</label>
              <textarea
                id="sa-notice-message"
                className="textarea"
                rows={4}
                maxLength={2000}
                required
                value={draft.message}
                onChange={(e) => patch('message', e.target.value)}
                placeholder="Full details for business admins"
              />
              <span className="field-hint">{draft.message.length}/2000</span>
            </div>

            <div className="form-field">
              <label>Type</label>
              <div className="segmented" role="radiogroup" aria-label="Notice type">
                {SEVERITIES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={draft.severity === s.value}
                    className={draft.severity === s.value ? 'active' : undefined}
                    onClick={() => patch('severity', s.value)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label>Show for how many days?</label>
              <div className="chip-row" style={{ alignItems: 'center' }}>
                {DAY_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`chip ${draft.validDays === d ? 'active' : ''}`}
                    onClick={() => patch('validDays', d)}
                  >
                    {d} {d === 1 ? 'day' : 'days'}
                  </button>
                ))}
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={365}
                  inputMode="numeric"
                  aria-label="Custom number of days"
                  placeholder="Custom"
                  value={customDays ? String(draft.validDays || '') : ''}
                  onChange={(e) => patch('validDays', Number(e.target.value))}
                  style={{ width: 110 }}
                />
              </div>
            </div>

            <label className="check-row">
              <input type="checkbox" checked={draft.schedule} onChange={(e) => patch('schedule', e.target.checked)} />
              <span>Start showing later</span>
            </label>
            {draft.schedule ? (
              <div className="form-field">
                <label htmlFor="sa-notice-start">Start date &amp; time</label>
                <input
                  id="sa-notice-start"
                  className="input"
                  type="datetime-local"
                  value={draft.startsAtLocal}
                  onChange={(e) => patch('startsAtLocal', e.target.value)}
                />
                <span className="field-hint">Up to 90 days ahead.</span>
              </div>
            ) : null}

            <label className="check-row">
              <input type="checkbox" checked={draft.showPopup} onChange={(e) => patch('showPopup', e.target.checked)} />
              <span>Pop up when an admin opens the portal (until acknowledged)</span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={saving} style={{ height: 46 }}>
              {editingId ? <Pencil size={16} /> : <Plus size={16} />}
              {saving ? 'Saving…' : editingId ? 'Save changes' : draft.schedule ? 'Schedule notice' : 'Publish to admins'}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>
              <Eye size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              Preview
            </h2>
            <span className="badge badge-info">{tenantName(draft.targetTenantId || null)}</span>
          </div>
          <div className="notice-preview-card" style={{ borderLeft: `4px solid ${sev.color}` }}>
            <span className="notice-kicker">From NexPay · {sev.label}</span>
            <h3>{draft.title.trim() || 'Your headline'}</h3>
            <p>{draft.message.trim() || 'Your message will appear here.'}</p>
            <div className="notice-admin-meta">
              <span>
                <CalendarClock size={13} /> Visible for {draft.validDays || '—'} day{draft.validDays === 1 ? '' : 's'}
              </span>
              {draft.showPopup ? <span>Pops up on open</span> : null}
            </div>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2>Published notices</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()} disabled={loading}>
            Refresh
          </button>
        </div>

        {error ? <div className="error-box">{error}</div> : null}

        {loading && notices.length === 0 ? (
          <SkeletonList count={3} />
        ) : notices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)' }}>
            <Megaphone size={26} style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>No notices yet</div>
            <div style={{ fontSize: '0.84rem' }}>Published notices show here with how many admins have seen them.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notices.map((n) => {
              const status = STATUS_BADGE[n.status] ?? STATUS_BADGE.LIVE
              const s = severityOf(n.severity)
              const busy = busyId === n.id
              return (
                <article key={n.id} className="notice-admin-card">
                  <div className="notice-admin-head">
                    <div style={{ display: 'flex', gap: '0.65rem', minWidth: 0 }}>
                      <span className="notice-severity-dot" style={{ background: s.color }} />
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block' }}>{n.title}</strong>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{n.message}</span>
                      </div>
                    </div>
                    <span className={`badge ${status.cls}`}>{status.label}</span>
                  </div>
                  <div className="notice-admin-meta">
                    <span>
                      <Building2 size={13} /> {tenantName(n.tenantId)}
                    </span>
                    <span>
                      <CalendarClock size={13} />
                      {n.status === 'SCHEDULED'
                        ? `Starts ${fmt(n.startsAt)}`
                        : n.status === 'EXPIRED'
                          ? `Ended ${fmt(n.expiresAt)}`
                          : daysLeft(n.expiresAt)}
                    </span>
                    <span>
                      <Eye size={13} /> Seen by {n.acknowledgedCount ?? 0} admin{(n.acknowledgedCount ?? 0) === 1 ? '' : 's'}
                    </span>
                    {n.createdByName ? <span>By {n.createdByName}</span> : null}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {n.status !== 'EXPIRED' ? (
                      <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void togglePause(n)}>
                        {n.active ? <Pause size={14} /> : <Play size={14} />}
                        {n.active ? 'Pause' : 'Resume'}
                      </button>
                    ) : null}
                    <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => startEdit(n)}>
                      <Pencil size={14} />
                      {n.status === 'EXPIRED' ? 'Edit & repost' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger)' }}
                      disabled={busy}
                      onClick={() => setPendingDelete(n)}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {pendingDelete ? (
        <ConfirmModal
          title="Delete this notice?"
          message={`"${pendingDelete.title}" will disappear for all targeted admins immediately.`}
          confirmLabel="Delete"
          confirmTone="danger"
          busy={busyId === pendingDelete.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setPendingDelete(null)}
        />
      ) : null}
    </div>
  )
}
