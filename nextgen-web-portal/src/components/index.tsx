import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { AlertTriangle, CheckCircle2, Info, ShieldCheck, X } from 'lucide-react'

export function NextGenLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="np-logo-gold" x1="14" y1="12" x2="66" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE366" />
          <stop offset="50%" stopColor="#F7C948" />
          <stop offset="100%" stopColor="#E5920E" />
        </linearGradient>
      </defs>
      <rect width="80" height="80" rx="22" fill="#141519" />
      <path d="M18 62V18H30L47 45V18H59V62H47L30 35V62H18Z" fill="#FFFFFF" />
      <path
        d="M52 13L37 42H48L42 67L66 34H53L59 13H52Z"
        fill="url(#np-logo-gold)"
        stroke="#141519"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export type Tone = 'purple' | 'gold' | 'green' | 'magenta' | 'red' | 'ink'

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = 'ink',
  loading = false,
}: {
  label: string
  value: string | number
  sub?: string
  icon?: ReactNode
  tone?: Tone
  loading?: boolean
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-body">
        <span className="stat-label">{label}</span>
        {loading ? (
          <span className="skeleton" style={{ width: '70%', height: 24, marginTop: 4 }} />
        ) : (
          <strong className="stat-value">{value}</strong>
        )}
        {sub ? <span className="stat-sub">{sub}</span> : null}
      </div>
      {icon ? <div className={`stat-icon ${tone}`}>{icon}</div> : null}
    </div>
  )
}

const STATUS_LABELS: Record<string, string> = {
  SUCCESS: 'Success',
  FAILED: 'Failed',
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  INITIATED: 'Processing',
  REFUNDED: 'Refunded',
  REVERSED: 'Refunded',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  SUSPENDED: 'Suspended',
  LOCKED: 'Locked',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CREDIT: 'Credit',
  DEBIT: 'Debit',
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  LIVE: 'Live',
  SCHEDULED: 'Scheduled',
  EXPIRED: 'Expired',
  PAUSED: 'Paused',
}

export function statusLabel(status: string): string {
  const s = (status || '').toUpperCase()
  return STATUS_LABELS[s] ?? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ')
}

export function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase()
  let cls = 'badge-info'
  if (['ACTIVE', 'SUCCESS', 'APPROVED', 'CREDIT', 'RESOLVED', 'LIVE'].includes(s)) cls = 'badge-ok'
  else if (['PENDING', 'PROCESSING', 'INITIATED', 'DEBIT', 'OPEN', 'IN_PROGRESS', 'SCHEDULED'].includes(s)) cls = 'badge-warn'
  else if (['FAILED', 'SUSPENDED', 'REJECTED', 'LOCKED', 'INACTIVE', 'EXPIRED'].includes(s)) cls = 'badge-danger'
  return <span className={`badge ${cls}`}>{statusLabel(s)}</span>
}

const SERVICE_LABELS: Record<string, string> = {
  RECHARGE_MOBILE: 'Mobile Recharge',
  RECHARGE_DTH: 'DTH Recharge',
  BBPS_ELECTRICITY: 'Electricity Bill',
  BBPS_WATER: 'Water Bill',
  BBPS_GAS: 'Gas Bill',
  BBPS_INTERNET: 'Broadband Bill',
  DMT_DOMESTIC: 'Money Transfer',
}

export function serviceLabel(type?: string | null): string {
  if (!type) return '—'
  const key = type.toUpperCase()
  if (SERVICE_LABELS[key]) return SERVICE_LABELS[key]
  if (key.startsWith('BBPS')) return 'Bill Payment'
  if (key.startsWith('DMT')) return 'Money Transfer'
  return key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, ' ')
}

export function roleLabel(role?: string | null): string {
  switch ((role || '').toUpperCase()) {
    case 'RETAILER':
      return 'Verified Merchant'
    case 'STAFF':
      return 'Counter Staff'
    case 'DISTRIBUTOR':
      return 'Distributor Partner'
    case 'ADMIN':
      return 'Business Admin'
    default:
      return 'Partner'
  }
}

export function Modal({
  title,
  onClose,
  children,
  maxWidth = 560,
  dismissible = true,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  maxWidth?: number
  dismissible?: boolean
}) {
  useEffect(() => {
    if (!dismissible) return
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [dismissible, onClose])

  return (
    <div className="modal-backdrop" onClick={dismissible ? onClose : undefined}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-handle" aria-hidden="true" />
        <div className="modal-header">
          <h3>{title}</h3>
          {dismissible ? (
            <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  )
}

export function Skeleton({
  width = '100%',
  height = 16,
  radius,
}: {
  width?: number | string
  height?: number | string
  radius?: number
}) {
  return <span className="skeleton" style={{ width, height, borderRadius: radius }} />
}

export function SkeletonList({ count = 4, height = 64 }: { count?: number; height?: number }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} height={height} radius={16} />
      ))}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={compact ? 'empty-state compact' : 'empty-state'}>
      {icon ? <div className="empty-state-icon">{icon}</div> : null}
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  )
}

type ToastTone = 'info' | 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

const ToastContext = createContext<{ showToast: (message: string, tone?: ToastTone) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000)
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
      setTimeout(() => dismiss(id), 3800)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`} role="status">
            <span className="toast-icon">
              {t.tone === 'success' ? (
                <CheckCircle2 size={16} />
              ) : t.tone === 'error' ? (
                <AlertTriangle size={16} />
              ) : (
                <Info size={16} />
              )}
            </span>
            <span className="toast-text">{t.message}</span>
            <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">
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
  return ctx ?? { showToast: () => undefined }
}

export function inr(n?: number | null): string {
  return `₹${Number(n ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function splitInr(n?: number | null): { whole: string; decimals: string } {
  const num = Number(n ?? 0)
  const fixed = num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const dotIdx = fixed.lastIndexOf('.')
  if (dotIdx === -1) return { whole: `₹${fixed}`, decimals: '.00' }
  return { whole: `₹${fixed.slice(0, dotIdx)}`, decimals: fixed.slice(dotIdx) }
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  autoFocus = false,
  required = false,
  masked = false,
  ariaLabel,
}: {
  value: string
  onChange: (val: string) => void
  length?: number
  disabled?: boolean
  autoFocus?: boolean
  required?: boolean
  masked?: boolean
  ariaLabel?: string
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '')

  function commitDigits(nextArr: string[]) {
    onChange(nextArr.join('').replace(/\D/g, '').slice(0, length))
  }

  function handleChange(idx: number, raw: string) {
    const cleaned = raw.replace(/\D/g, '')
    if (!cleaned) {
      const next = [...digits]
      next[idx] = ''
      commitDigits(next)
      return
    }

    // SMS autofill / multi-digit paste into a single box
    if (cleaned.length > 1) {
      const next = [...digits]
      for (let i = 0; i < cleaned.length && idx + i < length; i += 1) {
        next[idx + i] = cleaned[i]
      }
      commitDigits(next)
      const targetIdx = Math.min(idx + cleaned.length, length - 1)
      inputRefs.current[targetIdx]?.focus()
      return
    }

    const next = [...digits]
    next[idx] = cleaned
    commitDigits(next)
    if (idx < length - 1) {
      inputRefs.current[idx + 1]?.focus()
    }
  }

  function handleKeyDown(idx: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (digits[idx]) {
        e.preventDefault()
        const next = [...digits]
        next[idx] = ''
        commitDigits(next)
      } else if (idx > 0) {
        e.preventDefault()
        const next = [...digits]
        next[idx - 1] = ''
        commitDigits(next)
        inputRefs.current[idx - 1]?.focus()
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault()
      inputRefs.current[idx - 1]?.focus()
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      e.preventDefault()
      inputRefs.current[idx + 1]?.focus()
    }
  }

  function handlePaste(idx: number, e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '')
    if (!pasted) return
    e.preventDefault()
    const next = [...digits]
    for (let i = 0; i < pasted.length && idx + i < length; i += 1) {
      next[idx + i] = pasted[i]
    }
    commitDigits(next)
    const targetIdx = Math.min(idx + pasted.length, length - 1)
    inputRefs.current[targetIdx]?.focus()
  }

  return (
    <div
      className={`otp-boxes ${masked ? 'masked' : ''}`}
      role="group"
      aria-label={ariaLabel || `${length}-digit code`}
      style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))`, position: 'relative' }}
    >
      {required ? (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={digits.every(Boolean) ? value : ''}
          onChange={() => {}}
          onInvalid={(e) => (e.target as HTMLInputElement).setCustomValidity(`Enter all ${length} digits`)}
          onInput={(e) => (e.target as HTMLInputElement).setCustomValidity('')}
          style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none', bottom: 0, left: '50%' }}
        />
      ) : null}
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el
          }}
          type={masked ? 'password' : 'text'}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={masked ? 'off' : idx === 0 ? 'one-time-code' : 'off'}
          maxLength={idx === 0 ? length : 1}
          disabled={disabled}
          autoFocus={autoFocus && idx === 0}
          aria-label={`Digit ${idx + 1}`}
          className={`otp-box ${digit ? 'filled' : ''}`}
          value={digit}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={(e) => handlePaste(idx, e)}
          onFocus={(e) => e.currentTarget.select()}
        />
      ))}
    </div>
  )
}

export function TpinInput({
  value,
  onChange,
  autoFocus = false,
  disabled = false,
}: {
  value: string
  onChange: (v: string) => void
  autoFocus?: boolean
  disabled?: boolean
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="tpin-field">
      <input
        className="input tpin-input"
        type={visible ? 'text' : 'password'}
        inputMode="numeric"
        autoComplete="off"
        minLength={4}
        maxLength={6}
        pattern="[0-9]{4,6}"
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        placeholder="••••"
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        aria-label="Transaction PIN"
      />
      <button
        type="button"
        className="tpin-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide PIN' : 'Show PIN'}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export function ChainedSecurityVerify({
  title = 'Confirm it’s you',
  hasTpin,
  tpin,
  onTpinChange,
  otp,
  onOtpChange,
  onSendOtp,
}: {
  title?: string
  hasTpin: boolean
  tpin: string
  onTpinChange: (v: string) => void
  otp: string
  onOtpChange: (v: string) => void
  onSendOtp: (tpinValue?: string) => Promise<{ maskedTarget: string; expiresInSeconds: number; devOtp?: string | null }>
}) {
  const [sending, setSending] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [stepError, setStepError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function handleRequestOtp() {
    setStepError(null)
    if (hasTpin && tpin.trim().length < 4) {
      setStepError('Enter your 4–6 digit Transaction PIN first.')
      return
    }
    setSending(true)
    try {
      const res = await onSendOtp(hasTpin ? tpin.trim() : undefined)
      setOtpSent(true)
      setCooldown(30)
      setHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} · Test code ${res.devOtp}`
          : `OTP sent to ${res.maskedTarget} · valid for ${Math.max(1, Math.round(res.expiresInSeconds / 60))} min`,
      )
    } catch (e) {
      setOtpSent(false)
      setHint(null)
      setStepError(e instanceof Error ? e.message : 'Could not send OTP. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="security-verify-box">
      <div className="security-verify-header">
        <span className="security-verify-title">
          <ShieldCheck size={16} />
          {title}
        </span>
        {otpSent ? (
          <span className="badge badge-ok">
            <CheckCircle2 size={11} />
            OTP sent
          </span>
        ) : null}
      </div>

      {hasTpin ? (
        <div className="form-field" style={{ marginBottom: '0.75rem' }}>
          <label>Step 1 · Transaction PIN</label>
          <div className="security-row">
            <TpinInput
              value={tpin}
              onChange={(v) => {
                onTpinChange(v)
                if (otpSent) {
                  setOtpSent(false)
                  setHint(null)
                  onOtpChange('')
                }
              }}
            />
            <button
              type="button"
              className="btn btn-obsidian btn-sm"
              disabled={sending || tpin.trim().length < 4 || cooldown > 0}
              onClick={() => void handleRequestOtp()}
            >
              {sending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : otpSent ? 'Resend OTP' : 'Get OTP'}
            </button>
          </div>
        </div>
      ) : (
        <div className="security-row" style={{ marginBottom: '0.75rem', justifyContent: 'space-between' }}>
          <span className="muted-text">We’ll send a one-time code to your registered mobile.</span>
          <button
            type="button"
            className="btn btn-obsidian btn-sm"
            disabled={sending || cooldown > 0}
            onClick={() => void handleRequestOtp()}
          >
            {sending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : otpSent ? 'Resend OTP' : 'Get OTP'}
          </button>
        </div>
      )}

      {stepError ? <div className="error-box" style={{ marginBottom: '0.65rem' }}>{stepError}</div> : null}
      {hint ? <div className="helper-inline-ok" style={{ marginBottom: '0.65rem' }}>{hint}</div> : null}

      {otpSent ? (
        <div className="form-field">
          <label>{hasTpin ? 'Step 2 · Enter 6-digit OTP' : 'Enter 6-digit OTP'}</label>
          <OtpInput value={otp} onChange={onOtpChange} autoFocus required ariaLabel="6-digit OTP" />
        </div>
      ) : hasTpin ? (
        <div className="muted-text">Enter your PIN and tap Get OTP to continue.</div>
      ) : null}
    </div>
  )
}
