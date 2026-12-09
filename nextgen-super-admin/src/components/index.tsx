import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ChevronLeft, ChevronRight, MoreVertical, X } from 'lucide-react'

export function NextGenLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="ng-grad-1" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="50%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="rgba(109,40,217,0.08)" />
      <path
        d="M12 36V12H18.5L29.5 27.5V12H36V36H29.5L18.5 20.5V36H12Z"
        fill="url(#ng-grad-1)"
      />
    </svg>
  )
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = 'purple',
}: {
  label: string
  value: string | number
  sub?: string
  icon?: ReactNode
  tone?: 'purple' | 'gold' | 'green' | 'magenta' | 'red'
}) {
  return (
    <div className="stat-card">
      {icon ? <div className={`stat-icon ${tone}`}>{icon}</div> : null}
      <div className="stat-card-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub ? <span className="stat-sub">{sub}</span> : null}
      </div>
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toUpperCase()
  let cls = 'badge-info'
  if (['ACTIVE', 'SUCCESS', 'APPROVED', 'ENABLED', 'RESOLVED'].includes(s)) cls = 'badge-ok'
  else if (['PENDING', 'TRIAL', 'PAST_DUE', 'OPEN'].includes(s)) cls = 'badge-warn'
  else if (['IN_REVIEW'].includes(s)) cls = 'badge-info'
  else if (
    ['FAILED', 'SUSPENDED', 'REJECTED', 'LOCKED', 'EXPIRED', 'CANCELLED', 'TERMINATED', 'DISABLED'].includes(s)
  ) {
    cls = 'badge-danger'
  }
  const label = s === 'IN_REVIEW' ? 'In Review' : status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ')
  return <span className={`badge ${cls}`}>{label}</span>
}

export function Modal({
  title,
  onClose,
  children,
  maxWidth = 560,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  maxWidth?: number
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-handle" />
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmModal({
  title,
  message,
  rows,
  notesLabel,
  notes,
  onNotesChange,
  confirmLabel = 'Confirm',
  confirmTone = 'primary',
  busy = false,
  onConfirm,
  onClose,
}: {
  title: string
  message: string
  rows?: Array<{ label: string; value: string }>
  notesLabel?: string
  notes?: string
  onNotesChange?: (v: string) => void
  confirmLabel?: string
  confirmTone?: 'primary' | 'danger' | 'gold'
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal title={title} onClose={onClose} maxWidth={440}>
      <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        {message}
      </p>
      {rows && rows.length > 0 ? (
        <div className="confirm-summary">
          {rows.map((r) => (
            <div key={r.label} className="confirm-row">
              <span>{r.label}</span>
              <strong>{r.value}</strong>
            </div>
          ))}
        </div>
      ) : null}
      {onNotesChange ? (
        <div className="form-field">
          <label>{notesLabel || 'Notes'}</label>
          <input
            className="input"
            value={notes || ''}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Optional remarks"
          />
        </div>
      ) : null}
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn btn-${confirmTone}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Processing…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  pageSize = 25,
  onPageChange,
}: {
  page: number
  totalPages: number
  totalElements: number
  pageSize?: number
  onPageChange: (nextPage: number) => void
}) {
  if (totalElements === 0) return null
  const safeTotalPages = Math.max(totalPages, 1)
  const start = page * pageSize + 1
  const end = Math.min((page + 1) * pageSize, totalElements)

  const pages: number[] = []
  const minP = Math.max(0, page - 1)
  const maxP = Math.min(safeTotalPages - 1, page + 1)
  for (let i = minP; i <= maxP; i++) pages.push(i)

  return (
    <div className="pagination-bar">
      <span>
        Showing {start}–{end} of {totalElements}
      </span>
      <div className="pagination-pages">
        <button
          type="button"
          className="page-btn"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={14} />
        </button>
        {minP > 0 ? (
          <>
            <button type="button" className="page-btn" onClick={() => onPageChange(0)}>
              1
            </button>
            {minP > 1 ? <span style={{ padding: '0 0.2rem' }}>…</span> : null}
          </>
        ) : null}
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`page-btn ${p === page ? 'active' : ''}`}
            onClick={() => onPageChange(p)}
          >
            {p + 1}
          </button>
        ))}
        {maxP < safeTotalPages - 1 ? (
          <>
            {maxP < safeTotalPages - 2 ? <span style={{ padding: '0 0.2rem' }}>…</span> : null}
            <button type="button" className="page-btn" onClick={() => onPageChange(safeTotalPages - 1)}>
              {safeTotalPages}
            </button>
          </>
        ) : null}
        <button
          type="button"
          className="page-btn"
          disabled={page >= safeTotalPages - 1}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}

export interface ActionMenuItem {
  label: string
  icon?: ReactNode
  danger?: boolean
  onClick: () => void
}

export function ActionMenu({ items }: { items: ActionMenuItem[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  if (items.length === 0) return null

  return (
    <div className="action-menu-wrap" ref={ref}>
      <button
        type="button"
        className="action-menu-trigger"
        aria-label="More actions"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
      >
        <MoreVertical size={16} />
      </button>
      {open ? (
        <div className="action-menu-dropdown">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`action-menu-item ${item.danger ? 'danger' : ''}`}
              onClick={() => {
                setOpen(false)
                item.onClick()
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="admin-mobile-list">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 64, width: '100%' }} />
      ))}
    </div>
  )
}

interface ToastItem {
  id: number
  message: string
  tone: 'info' | 'success' | 'error'
}

const ToastContext = createContext<{
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void
} | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, message, tone }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            <span>{t.message}</span>
            <button
              type="button"
              style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-secondary)' }}
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    return { showToast: () => undefined }
  }
  return ctx
}

export function inr(n?: number | null): string {
  return `₹${Number(n ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function shortDate(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}
