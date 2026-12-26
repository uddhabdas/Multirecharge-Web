import { useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react'
import { CheckCircle2, ShieldCheck, X } from 'lucide-react'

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

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  autoFocus = false,
  required = false,
}: {
  value: string
  onChange: (val: string) => void
  length?: number
  disabled?: boolean
  autoFocus?: boolean
  required?: boolean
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

    // Handle SMS autofill or multi-character input pasted into a single box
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
    <div className="otp-boxes" role="group" aria-label={`${length}-digit OTP`} style={{ position: 'relative' }}>
      {required ? (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={digits.every(Boolean) ? value : ''}
          onChange={() => {}}
          onInvalid={(e) => (e.target as HTMLInputElement).setCustomValidity(`Enter all ${length} digits of OTP`)}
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
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={idx === 0 ? length : 1}
          disabled={disabled}
          autoFocus={autoFocus && idx === 0}
          aria-label={`OTP digit ${idx + 1}`}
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
      setStepError('Enter your 4–6 digit T-PIN first.')
      return
    }
    setSending(true)
    try {
      const res = await onSendOtp(hasTpin ? tpin.trim() : undefined)
      setOtpSent(true)
      setHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget} · Valid for ${Math.round(res.expiresInSeconds / 60)} min`,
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
              {sending ? 'Sending…' : otpSent ? 'Resend OTP' : 'Get OTP'}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: '0.65rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Request verification OTP to continue.
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={sending}
            onClick={() => void handleRequestOtp()}
          >
            {sending ? 'Sending…' : otpSent ? 'Resend OTP' : 'Get OTP'}
          </button>
        </div>
      )}

      {stepError ? <div className="error-box" style={{ marginBottom: '0.65rem' }}>{stepError}</div> : null}
      {hint ? <div className="helper-inline-ok" style={{ marginBottom: '0.65rem' }}>{hint}</div> : null}

      {otpSent ? (
        <div className="form-field">
          <label>{hasTpin ? 'Step 2: Enter 6-Digit OTP' : 'Enter 6-Digit OTP'}</label>
          <OtpInput value={otp} onChange={onOtpChange} autoFocus required />
        </div>
      ) : hasTpin ? (
        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
          Enter your T-PIN above and tap Get OTP.
        </div>
      ) : null}
    </div>
  )
}
