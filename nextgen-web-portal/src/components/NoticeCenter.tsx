import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AlertTriangle, BellRing, CheckCircle2, Info, Megaphone, ShieldAlert } from 'lucide-react'
import { acknowledgeNotice, fetchActiveNotices } from '../api/portal'
import type { NoticeItem, NoticeSeverity } from '../types/api'

interface NoticeContextValue {
  notices: NoticeItem[]
  loading: boolean
  refresh: () => Promise<void>
  acknowledge: (id: string) => Promise<void>
  openNotice: (id: string) => void
}

const NoticeContext = createContext<NoticeContextValue | null>(null)

const SEVERITY_META: Record<NoticeSeverity, { label: string; cls: string; icon: ReactNode }> = {
  INFO: { label: 'Update', cls: 'notice-info', icon: <Info size={18} /> },
  SUCCESS: { label: 'Good news', cls: 'notice-success', icon: <CheckCircle2 size={18} /> },
  WARNING: { label: 'Important', cls: 'notice-warning', icon: <AlertTriangle size={18} /> },
  CRITICAL: { label: 'Urgent', cls: 'notice-critical', icon: <ShieldAlert size={18} /> },
}

export function severityMeta(severity: NoticeSeverity) {
  return SEVERITY_META[severity] ?? SEVERITY_META.INFO
}

export function daysLeftLabel(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (Number.isNaN(ms) || ms <= 0) return 'Ended'
  const hours = Math.ceil(ms / 3_600_000)
  if (hours < 24) return `Ends in ${hours}h`
  const days = Math.ceil(hours / 24)
  return `Ends in ${days} day${days === 1 ? '' : 's'}`
}

/**
 * Loads live notices for the signed-in user and pops up every unacknowledged one
 * (when the publisher asked for a popup) as soon as the app/web portal opens.
 */
export function NoticeProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [notices, setNotices] = useState<NoticeItem[]>([])
  const [loading, setLoading] = useState(false)
  const [queue, setQueue] = useState<string[]>([])
  const [manualId, setManualId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(async () => {
    if (!enabled) return
    setLoading(true)
    try {
      const list = await fetchActiveNotices()
      setNotices(list)
      setQueue(list.filter((n) => n.showPopup && !n.acknowledged).map((n) => n.id))
    } catch {
      setNotices([])
    } finally {
      setLoading(false)
    }
  }, [enabled])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!enabled) return
    function onVisible() {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [enabled, refresh])

  const acknowledge = useCallback(async (id: string) => {
    try {
      await acknowledgeNotice(id)
    } catch {
      // The popup is dismissed locally; it will come back next launch if the server did not record it.
    }
    setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, acknowledged: true } : n)))
    setQueue((prev) => prev.filter((q) => q !== id))
  }, [])

  const openNotice = useCallback((id: string) => setManualId(id), [])

  const activeId = manualId ?? queue[0] ?? null
  const active = useMemo(() => notices.find((n) => n.id === activeId) ?? null, [notices, activeId])
  const queuePos = manualId ? 0 : queue.length

  async function handleClose() {
    if (!active) return
    if (manualId) {
      setManualId(null)
      if (!active.acknowledged) void acknowledge(active.id)
      return
    }
    setSaving(true)
    await acknowledge(active.id)
    setSaving(false)
  }

  const value = useMemo(
    () => ({ notices, loading, refresh, acknowledge, openNotice }),
    [notices, loading, refresh, acknowledge, openNotice],
  )

  return (
    <NoticeContext.Provider value={value}>
      {children}
      {active ? (
        <div className="modal-backdrop notice-backdrop">
          <div className={`notice-sheet ${severityMeta(active.severity).cls}`} role="alertdialog" aria-modal="true" aria-labelledby="notice-title">
            <div className="modal-handle" aria-hidden="true" />
            <div className="notice-sheet-head">
              <span className="notice-sheet-icon">{severityMeta(active.severity).icon}</span>
              <div style={{ minWidth: 0 }}>
                <span className="notice-kicker">
                  {active.scope === 'PLATFORM' ? 'From NexPay' : severityMeta(active.severity).label}
                </span>
                <h3 id="notice-title">{active.title}</h3>
              </div>
            </div>
            <p className="notice-sheet-body">{active.message}</p>
            <div className="notice-sheet-meta">
              <span>{active.createdByName ? `Posted by ${active.createdByName}` : 'Official notice'}</span>
              <span>{daysLeftLabel(active.expiresAt)}</span>
            </div>
            <div className="notice-sheet-actions">
              {queuePos > 1 ? <span className="muted-text">{queuePos - 1} more notice{queuePos - 1 === 1 ? '' : 's'}</span> : <span />}
              <button type="button" className="btn btn-obsidian" disabled={saving} onClick={() => void handleClose()}>
                {saving ? 'Saving…' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </NoticeContext.Provider>
  )
}

export function useNotices(): NoticeContextValue {
  const ctx = useContext(NoticeContext)
  return (
    ctx ?? {
      notices: [],
      loading: false,
      refresh: async () => undefined,
      acknowledge: async () => undefined,
      openNotice: () => undefined,
    }
  )
}

export function NoticeBoard({ limit = 4 }: { limit?: number }) {
  const { notices, loading, openNotice } = useNotices()

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>
          <Megaphone size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />
          Notice board
        </h2>
        {notices.length > 0 ? <span className="badge badge-gold">{notices.length} live</span> : null}
      </div>
      {loading && notices.length === 0 ? (
        <div className="stack">
          <span className="skeleton" style={{ height: 58 }} />
          <span className="skeleton" style={{ height: 58 }} />
        </div>
      ) : notices.length === 0 ? (
        <div className="empty-state compact">
          <div className="empty-state-icon">
            <BellRing size={18} />
          </div>
          <strong>You’re all caught up</strong>
          <p>Important updates from your admin will show up here.</p>
        </div>
      ) : (
        <div className="notice-list">
          {notices.slice(0, limit).map((n) => {
            const meta = severityMeta(n.severity)
            return (
              <button key={n.id} type="button" className={`notice-row ${meta.cls}`} onClick={() => openNotice(n.id)}>
                <span className="notice-row-icon">{meta.icon}</span>
                <span className="notice-row-text">
                  <strong>
                    {n.title}
                    {!n.acknowledged ? <span className="notice-new-dot" aria-label="New" /> : null}
                  </strong>
                  <span>{n.message}</span>
                </span>
                <span className="notice-row-meta">{daysLeftLabel(n.expiresAt)}</span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
