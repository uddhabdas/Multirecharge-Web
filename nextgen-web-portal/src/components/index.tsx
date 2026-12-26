import { useState, type ReactNode } from 'react'
import { CheckCircle2, ShieldCheck, X } from 'lucide-react'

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
        <linearGradient id="ng-portal-grad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="50%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M10 38V10H17.5L30.5 28V10H38V38H30.5L17.5 20V38H10Z"
        fill="url(#ng-portal-grad)"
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
  if (['ACTIVE', 'SUCCESS', 'APPROVED', 'CREDIT'].includes(s)) cls = 'badge-ok'
  else if (['PENDING', 'DEBIT'].includes(s)) cls = 'badge-warn'
  else if (['FAILED', 'SUSPENDED', 'REJECTED', 'LOCKED'].includes(s)) cls = 'badge-danger'
  return <span className={`badge ${cls}`}>{status}</span>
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

export function ChainedSecurityVerify({
  title = 'Security Authorization',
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

  async function handleRequestOtp() {
    setStepError(null)
    if (hasTpin && tpin.trim().length < 4) {
      setStepError('Enter your 4–6 digit T-PIN first to unlock OTP.')
      return
    }
    setSending(true)
    try {
      const res = await onSendOtp(hasTpin ? tpin.trim() : undefined)
      setOtpSent(true)
      setHint(
        res.devOtp
          ? `T-PIN verified. OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `T-PIN verified. OTP sent to ${res.maskedTarget} (valid ${Math.round(res.expiresInSeconds / 60)} min).`,
      )
    } catch (e) {
      setOtpSent(false)
      setHint(null)
      setStepError(e instanceof Error ? e.message : 'Verification failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="security-verify-box">
      <div className="security-verify-header">
        <span className="security-verify-title">
          <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
          {title}
        </span>
        {otpSent ? (
          <span className="badge badge-ok">
            <CheckCircle2 size={11} style={{ marginRight: 3 }} />
            OTP Sent
          </span>
        ) : null}
      </div>

      {hasTpin ? (
        <div className="form-field" style={{ marginBottom: '0.65rem' }}>
          <label>Step 1: Transaction PIN (T-PIN)</label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              className="input"
              required
              type="password"
              inputMode="numeric"
              minLength={4}
              maxLength={6}
              style={{ flex: 1, minWidth: 140 }}
              value={tpin}
              onChange={(e) => {
                onTpinChange(e.target.value.replace(/\D/g, '').slice(0, 6))
                if (otpSent) {
                  setOtpSent(false)
                  setHint(null)
                  onOtpChange('')
                }
              }}
              placeholder="Enter 4–6 digit T-PIN"
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={sending || tpin.trim().length < 4}
              onClick={() => void handleRequestOtp()}
            >
              {sending ? 'Verifying…' : otpSent ? 'Resend OTP' : 'Verify T-PIN & Send OTP'}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: '0.65rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Request verification OTP to authorize this change.
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={sending}
            onClick={() => void handleRequestOtp()}
          >
            {sending ? 'Sending…' : otpSent ? 'Resend OTP' : 'Send OTP'}
          </button>
        </div>
      )}

      {stepError ? <div className="error-box" style={{ marginBottom: '0.65rem' }}>{stepError}</div> : null}
      {hint ? <div className="helper-inline-ok" style={{ marginBottom: '0.65rem' }}>{hint}</div> : null}

      {otpSent ? (
        <div className="form-field">
          <label>{hasTpin ? 'Step 2: Verification OTP' : 'Verification OTP'}</label>
          <input
            className="input"
            required
            inputMode="numeric"
            minLength={6}
            maxLength={6}
            value={otp}
            onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Enter 6-digit OTP"
          />
        </div>
      ) : hasTpin ? (
        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
          OTP is sent only after your T-PIN is verified.
        </div>
      ) : null}
    </div>
  )
}
