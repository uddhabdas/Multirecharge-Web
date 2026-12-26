import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CalendarClock, Eye, Megaphone, Pause, Pencil, Play, Plus, Trash2, Users } from 'lucide-react'
import { createNotice, deleteNotice, listManagedNotices, updateNotice } from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { EmptyState, formatDateTime, Modal, SkeletonList, useToast } from '../components'
import { daysLeftLabel, severityMeta } from '../components/NoticeCenter'
import type { NoticeAudience, NoticeItem, NoticePayload, NoticeSeverity, NoticeStatus } from '../types/api'

const AUDIENCES: Array<{ value: Exclude<NoticeAudience, 'ADMIN'>; label: string; hint: string }> = [
  { value: 'ALL', label: 'Everyone', hint: 'All distributors and retailers' },
  { value: 'DISTRIBUTOR', label: 'Distributors', hint: 'Only your distributors' },
  { value: 'RETAILER', label: 'Retailers', hint: 'Only your retailers' },
]

const SEVERITIES: NoticeSeverity[] = ['INFO', 'SUCCESS', 'WARNING', 'CRITICAL']
const DAY_PRESETS = [1, 3, 7, 15, 30]

const STATUS_BADGE: Record<NoticeStatus, { label: string; cls: string }> = {
  LIVE: { label: 'Live', cls: 'badge-ok' },
  SCHEDULED: { label: 'Scheduled', cls: 'badge-gold' },
  EXPIRED: { label: 'Ended', cls: 'badge-info' },
  PAUSED: { label: 'Paused', cls: 'badge-warn' },
}

function audienceLabel(a: NoticeAudience) {
  if (a === 'DISTRIBUTOR') return 'Distributors'
  if (a === 'RETAILER') return 'Retailers'
  if (a === 'ADMIN') return 'Admins'
  return 'Everyone'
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

interface DraftState {
  title: string
  message: string
  audience: Exclude<NoticeAudience, 'ADMIN'>
  severity: NoticeSeverity
  validDays: number
  schedule: boolean
  startsAtLocal: string
  showPopup: boolean
}

const EMPTY_DRAFT: DraftState = {
  title: '',
  message: '',
  audience: 'ALL',
  severity: 'INFO',
  validDays: 7,
  schedule: false,
  startsAtLocal: '',
  showPopup: true,
}

export function AdminNoticesPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [notices, setNotices] = useState<NoticeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<NoticeItem | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const page = await listManagedNotices(0, 50)
      setNotices(page.content)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notices.')
    } finally {
      setLoading(false)
    }
  }, [user?.role])

  useEffect(() => {
    void load()
  }, [load])

  if (user?.role !== 'ADMIN') {
    return (
      <EmptyState
        icon={<Megaphone size={22} />}
        title="Only business admins can post notices"
        description="Notices from your admin will appear on your home screen."
      />
    )
  }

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
      audience: n.audience === 'ADMIN' ? 'ALL' : n.audience,
      severity: n.severity,
      validDays: validDaysOf(n),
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
      setFormError('Add a short headline (at least 3 characters).')
      return null
    }
    if (!message) {
      setFormError('Write the message your partners should read.')
      return null
    }
    if (!Number.isFinite(draft.validDays) || draft.validDays < 1 || draft.validDays > 365) {
      setFormError('Choose how long the notice stays visible (1 to 365 days).')
      return null
    }
    let startsAt: string | undefined
    const editingEnded = editingId ? notices.find((n) => n.id === editingId)?.status === 'EXPIRED' : false
    if (!draft.schedule && editingEnded) {
      startsAt = new Date().toISOString()
    }
    if (draft.schedule) {
      const d = new Date(draft.startsAtLocal)
      if (!draft.startsAtLocal || Number.isNaN(d.getTime())) {
        setFormError('Pick the date and time the notice should start showing.')
        return null
      }
      startsAt = d.toISOString()
    }
    return {
      title,
      message,
      audience: draft.audience,
      severity: draft.severity,
      validDays: Math.round(draft.validDays),
      startsAt,
      showPopup: draft.showPopup,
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
        const updated = await updateNotice(editingId, payload)
        setNotices((prev) => prev.map((n) => (n.id === updated.id ? { ...updated, acknowledgedCount: n.acknowledgedCount } : n)))
        showToast('Notice updated', 'success')
      } else {
        const created = await createNotice(payload)
        setNotices((prev) => [created, ...prev])
        showToast(
          created.status === 'SCHEDULED' ? 'Notice scheduled' : `Notice is live for ${audienceLabel(created.audience).toLowerCase()}`,
          'success',
        )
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
      const updated = await updateNotice(n.id, {
        title: n.title,
        message: n.message,
        audience: n.audience,
        severity: n.severity,
        validDays: validDaysOf(n),
        showPopup: n.showPopup,
        active: !n.active,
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
      await deleteNotice(target.id)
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

  const preview = severityMeta(draft.severity)
  const customDays = !DAY_PRESETS.includes(draft.validDays)

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Notices</h1>
          <p>Post an update that pops up as soon as your distributors or retailers open the app.</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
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

          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Who should see it?</label>
              <div className="segmented" role="radiogroup" aria-label="Audience">
                {AUDIENCES.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    role="radio"
                    aria-checked={draft.audience === a.value}
                    className={draft.audience === a.value ? 'active' : undefined}
                    onClick={() => patch('audience', a.value)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <span className="field-hint">{AUDIENCES.find((a) => a.value === draft.audience)?.hint}</span>
            </div>

            <div className="form-field">
              <label htmlFor="notice-title">Headline</label>
              <input
                id="notice-title"
                className="input"
                maxLength={160}
                required
                value={draft.title}
                onChange={(e) => patch('title', e.target.value)}
                placeholder="e.g. Airtel recharges are back to normal"
              />
            </div>

            <div className="form-field">
              <label htmlFor="notice-message">Message</label>
              <textarea
                id="notice-message"
                className="input"
                rows={4}
                maxLength={2000}
                required
                value={draft.message}
                onChange={(e) => patch('message', e.target.value)}
                placeholder="Write the full update in simple words."
                style={{ resize: 'vertical', minHeight: 110 }}
              />
              <span className="field-hint">{draft.message.length}/2000</span>
            </div>

            <div className="form-field">
              <label>Type</label>
              <div className="chip-row">
                {SEVERITIES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip ${draft.severity === s ? 'active' : ''}`}
                    onClick={() => patch('severity', s)}
                  >
                    {severityMeta(s).label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label>Show for how many days?</label>
              <div className="chip-row">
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
                  style={{ width: 110, minHeight: 38 }}
                />
              </div>
            </div>

            <label className="check-row">
              <input type="checkbox" checked={draft.schedule} onChange={(e) => patch('schedule', e.target.checked)} />
              <span>Start showing later</span>
            </label>
            {draft.schedule ? (
              <div className="form-field">
                <label htmlFor="notice-start">Start date &amp; time</label>
                <input
                  id="notice-start"
                  className="input"
                  type="datetime-local"
                  value={draft.startsAtLocal}
                  onChange={(e) => patch('startsAtLocal', e.target.value)}
                />
                <span className="field-hint">Can be scheduled up to 90 days ahead.</span>
              </div>
            ) : null}

            <label className="check-row">
              <input type="checkbox" checked={draft.showPopup} onChange={(e) => patch('showPopup', e.target.checked)} />
              <span>Pop up when the app opens (until they tap “Got it”)</span>
            </label>

            <button type="submit" className="btn btn-obsidian btn-lg btn-block" disabled={saving}>
              {editingId ? <Pencil size={16} /> : <Plus size={16} />}
              {saving ? 'Saving…' : editingId ? 'Save changes' : draft.schedule ? 'Schedule notice' : 'Publish notice'}
            </button>
          </form>
        </section>

        <section className="panel sticky-panel">
          <div className="panel-header">
            <h2>
              <Eye size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              Preview
            </h2>
            <span className="badge badge-dark">{audienceLabel(draft.audience)}</span>
          </div>
          <div className="notice-preview">
            <div className={`notice-sheet ${preview.cls}`}>
              <div className="notice-sheet-head">
                <span className="notice-sheet-icon">{preview.icon}</span>
                <div style={{ minWidth: 0 }}>
                  <span className="notice-kicker">{preview.label}</span>
                  <h3>{draft.title.trim() || 'Your headline'}</h3>
                </div>
              </div>
              <p className="notice-sheet-body">{draft.message.trim() || 'Your message will appear here.'}</p>
              <div className="notice-sheet-meta">
                <span>Posted by {user?.fullName || user?.username || 'Admin'}</span>
                <span>
                  Visible for {draft.validDays || '—'} day{draft.validDays === 1 ? '' : 's'}
                </span>
              </div>
              <div className="notice-sheet-actions">
                <span />
                <button type="button" className="btn btn-obsidian" tabIndex={-1}>
                  Got it
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2>Posted notices</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()} disabled={loading}>
            Refresh
          </button>
        </div>

        {error ? <div className="error-box">{error}</div> : null}

        {loading && notices.length === 0 ? (
          <SkeletonList count={3} height={96} />
        ) : notices.length === 0 ? (
          <EmptyState
            icon={<Megaphone size={22} />}
            title="No notices yet"
            description="Your first notice will show up here with how many partners have seen it."
          />
        ) : (
          <div className="stack">
            {notices.map((n) => {
              const status = STATUS_BADGE[n.status] ?? STATUS_BADGE.LIVE
              const meta = severityMeta(n.severity)
              const busy = busyId === n.id
              return (
                <article key={n.id} className="notice-admin-card">
                  <div className="notice-admin-head">
                    <div style={{ display: 'flex', gap: '0.7rem', minWidth: 0 }}>
                      <span className={`notice-row-icon ${meta.cls}`}>{meta.icon}</span>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block' }}>{n.title}</strong>
                        <span className="muted-text" style={{ fontSize: '0.82rem' }}>
                          {n.message}
                        </span>
                      </div>
                    </div>
                    <span className={`badge ${status.cls}`}>{status.label}</span>
                  </div>

                  <div className="notice-admin-meta">
                    <span>
                      <Users size={13} /> {audienceLabel(n.audience)}
                    </span>
                    <span>
                      <CalendarClock size={13} />
                      {n.status === 'SCHEDULED'
                        ? `Starts ${formatDateTime(n.startsAt)}`
                        : n.status === 'EXPIRED'
                          ? `Ended ${formatDateTime(n.expiresAt)}`
                          : daysLeftLabel(n.expiresAt)}
                    </span>
                    <span>
                      <Eye size={13} /> Seen by {n.acknowledgedCount ?? 0}
                    </span>
                    {n.showPopup ? <span>Pops up on open</span> : null}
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
        <Modal title="Delete this notice?" onClose={() => setPendingDelete(null)} maxWidth={420}>
          <p className="muted-text" style={{ marginTop: 0 }}>
            “{pendingDelete.title}” will disappear for everyone right away. This can’t be undone.
          </p>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setPendingDelete(null)}>
              Keep it
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={busyId === pendingDelete.id}
              onClick={() => void confirmDelete()}
            >
              {busyId === pendingDelete.id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
