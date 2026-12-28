import { useEffect, useState } from 'react'
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react'
import type { UsernameAvailability } from '../types/api'

interface Props {
  label?: string
  tenantId?: string
  tenantCode?: string
  fullName?: string
  value: string
  onChange: (fullUsername: string, ready: boolean) => void
  checkAvailability: (params: {
    prefix: string
    tenantId?: string
    fullName?: string
  }) => Promise<UsernameAvailability>
}

export function UsernameIdField({
  label = 'User ID',
  tenantId,
  tenantCode,
  fullName,
  value,
  onChange,
  checkAvailability,
}: Props) {
  const code = tenantCode && /^\d{4}$/.test(tenantCode) ? tenantCode : ''
  const initialPrefix = code && value.endsWith(code) ? value.slice(0, -4) : value
  const [prefix, setPrefix] = useState(initialPrefix)
  const [checking, setChecking] = useState(false)
  const [status, setStatus] = useState<UsernameAvailability | null>(null)

  useEffect(() => {
    if (!value) {
      setPrefix('')
      setStatus(null)
    } else if (code && value.endsWith(code)) {
      setPrefix(value.slice(0, -4))
    }
  }, [value, code])

  useEffect(() => {
    const clean = prefix.trim().toLowerCase()
    if (clean.length < 3 || (tenantId !== undefined && !tenantId)) {
      setStatus(null)
      onChange(code ? `${clean}${code}` : clean, false)
      return
    }

    let cancelled = false
    setChecking(true)
    const timer = setTimeout(() => {
      void checkAvailability({ prefix: clean, tenantId, fullName })
        .then((res) => {
          if (cancelled) return
          setStatus(res)
          onChange(res.candidateUsername, Boolean(res.valid && res.available))
        })
        .catch(() => {
          if (cancelled) return
          setStatus(null)
          onChange(code ? `${clean}${code}` : clean, true)
        })
        .finally(() => {
          if (!cancelled) setChecking(false)
        })
    }, 260)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [prefix, tenantId, code, fullName])

  function handlePrefixInput(raw: string) {
    const cleaned = raw.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30)
    setPrefix(cleaned)
    onChange(code ? `${cleaned}${code}` : cleaned, false)
  }

  function applySuggestion(suggestedFull: string) {
    const nextPrefix =
      code && suggestedFull.endsWith(code) ? suggestedFull.slice(0, -4) : suggestedFull
    setPrefix(nextPrefix)
  }

  return (
    <div className="form-field">
      <label>{label}</label>
      <div style={{ display: 'flex', alignItems: 'stretch' }}>
        <input
          className="input"
          required
          minLength={3}
          maxLength={30}
          placeholder="e.g. uddhab"
          value={prefix}
          onChange={(e) => handlePrefixInput(e.target.value)}
          style={
            code
              ? { borderTopRightRadius: 0, borderBottomRightRadius: 0, flex: 1, minWidth: 0 }
              : { flex: 1, minWidth: 0 }
          }
        />
        {code ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0 0.75rem',
              background: 'var(--surface-secondary, #F4F1EA)',
              border: '1px solid var(--border, #DCD5C6)',
              borderLeft: 'none',
              borderTopRightRadius: 10,
              borderBottomRightRadius: 10,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontWeight: 700,
              fontSize: '0.88rem',
              color: 'var(--text-primary)',
            }}
            title="4-digit business tenant code"
          >
            {code}
          </span>
        ) : null}
      </div>

      {prefix.length > 0 && prefix.length < 3 ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
          Enter at least 3 letters/numbers (e.g. <code>uddhab{code || '9080'}</code>)
        </span>
      ) : null}

      {checking && prefix.length >= 3 ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
          Checking availability…
        </span>
      ) : null}

      {!checking && status ? (
        <div style={{ marginTop: 5, display: 'grid', gap: 6 }}>
          {status.valid && status.available ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.77rem', color: '#15803D', fontWeight: 600 }}>
              <CheckCircle2 size={14} />
              <span>
                Available: <code>{status.candidateUsername}</code>
              </span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.77rem', color: '#B91C1C', fontWeight: 600 }}>
              <XCircle size={14} />
              <span>{status.validationMessage || `${status.candidateUsername} is already taken`}</span>
            </div>
          )}

          {status.suggestions && status.suggestions.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Sparkles size={12} /> Try:
              </span>
              {status.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => applySuggestion(s)}
                  style={{
                    border: '1px solid var(--border-strong, #DCD5C6)',
                    background: 'var(--surface-secondary, #F4F1EA)',
                    borderRadius: 999,
                    padding: '0.2rem 0.6rem',
                    fontSize: '0.75rem',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
