import type { ReactNode } from 'react'
import { X } from 'lucide-react'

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
      <rect width="48" height="48" rx="12" fill="rgba(255,255,255,0.12)" />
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
      <div className="stat-card-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub ? <span className="stat-sub">{sub}</span> : null}
      </div>
      {icon ? <div className={`stat-icon ${tone}`}>{icon}</div> : null}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toUpperCase()
  let cls = 'badge-info'
  if (['ACTIVE', 'SUCCESS', 'APPROVED', 'ENABLED'].includes(s)) cls = 'badge-ok'
  else if (['PENDING', 'TRIAL', 'PAST_DUE'].includes(s)) cls = 'badge-warn'
  else if (['FAILED', 'SUSPENDED', 'REJECTED', 'LOCKED', 'EXPIRED', 'CANCELLED', 'TERMINATED', 'DISABLED'].includes(s))
    cls = 'badge-danger'
  return <span className={`badge ${cls}`}>{status}</span>
}

export function Modal({
  title,
  onClose,
  children,
  maxWidth = 580,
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

export function inr(n?: number | null): string {
  return `₹${Number(n ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
