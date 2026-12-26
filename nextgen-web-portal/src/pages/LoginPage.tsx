import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Building2, Eye, EyeOff, Lock, ShieldCheck, User, Zap } from 'lucide-react'
import { getActiveTenantId, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import { NextGenLogo } from '../components'

function friendlyLoginError(err: unknown): string {
  const raw = err instanceof ApiError || err instanceof Error ? err.message : ''
  const msg = raw.toLowerCase()
  if (!raw) return 'We couldn’t sign you in. Please try again.'
  if (msg.includes('locked') || msg.includes('attempt')) {
    return 'Your account is temporarily locked for safety. Please contact your distributor or admin to unlock it.'
  }
  if (msg.includes('suspend') || msg.includes('inactive') || msg.includes('disabled')) {
    return 'This account is not active right now. Please contact your distributor or admin.'
  }
  if (msg.includes('tenant') || msg.includes('partner')) {
    return 'That partner code doesn’t look right. Please check it and try again.'
  }
  if (msg.includes('credential') || msg.includes('password') || msg.includes('unauthor')) {
    return 'User ID or password is incorrect.'
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'No internet connection. Check your network and try again.'
  }
  return raw
}

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const { branding, loadBranding } = useBranding()
  const [tenantId, setTenantId] = useState(getActiveTenantId())
  const [showTenantInput, setShowTenantInput] = useState(!getActiveTenantId())
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!tenantId.trim()) {
      setShowTenantInput(true)
      setError('Enter your partner code to continue.')
      return
    }
    setLoading(true)
    try {
      await loadBranding(tenantId.trim())
      await login(username.trim(), password, tenantId.trim())
    } catch (err) {
      setError(friendlyLoginError(err))
    } finally {
      setLoading(false)
    }
  }

  const isWarn = Boolean(error && /locked|active|contact/i.test(error))

  return (
    <div className="login-shell">
      <button
        type="button"
        className="partner-pill"
        onClick={() => setShowTenantInput((v) => !v)}
        title="Change partner code"
      >
        {branding.brandName}
      </button>

      <div className="login-brand">
        <div style={{ display: 'inline-flex', borderRadius: 18, boxShadow: '0 14px 28px rgba(20, 21, 25, 0.18)' }}>
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.brandName}
              style={{ width: 60, height: 60, borderRadius: 18, objectFit: 'cover' }}
            />
          ) : (
            <NextGenLogo size={60} />
          )}
        </div>
        <h1>{branding.brandName}</h1>
        <div style={{ fontSize: '0.9rem', fontWeight: 600, opacity: 0.78, marginTop: '0.15rem' }}>{branding.businessName}</div>
        <div className="login-tagline">Mobile Recharge · Bill Pay · Money Transfer</div>
      </div>

      <form className="login-card" onSubmit={onSubmit}>
        <div style={{ marginBottom: '1.15rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Welcome back</h2>
          <p className="muted-text" style={{ margin: '0.25rem 0 0', fontSize: '0.84rem' }}>
            Sign in with your user ID or registered mobile number
          </p>
        </div>

        {error ? (
          <div className={isWarn ? 'helper-inline-warn' : 'error-box'} style={{ marginBottom: '0.9rem' }} role="alert">
            {error}
          </div>
        ) : null}

        {showTenantInput ? (
          <div className="form-field" style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="tenantId">Partner code</label>
            <div className="input-icon-wrap">
              <Building2 size={16} />
              <input
                id="tenantId"
                className="input"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Shared by your distributor"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                onBlur={() => tenantId.trim() && void loadBranding(tenantId.trim())}
                required
              />
            </div>
          </div>
        ) : null}

        <div className="form-field" style={{ marginBottom: '0.95rem' }}>
          <label htmlFor="username">User ID / Mobile number</label>
          <div className="input-icon-wrap">
            <User size={16} />
            <input
              id="username"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Enter user ID or mobile"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-field" style={{ marginBottom: '0.6rem' }}>
          <label htmlFor="password">Password</label>
          <div className="input-icon-wrap">
            <Lock size={16} />
            <input
              id="password"
              className="input"
              style={{ paddingRight: '2.75rem' }}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="icon-btn-sm"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{ position: 'absolute', right: '0.45rem', top: '50%', transform: 'translateY(-50%)' }}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.1rem' }}>
          <button type="button" className="btn-link" onClick={() => setShowHelp((v) => !v)}>
            Forgot password?
          </button>
        </div>
        {showHelp ? (
          <div className="info-box" style={{ marginBottom: '1rem' }}>
            <ShieldCheck size={16} style={{ flexShrink: 0 }} />
            <span>
              For your safety, passwords are reset by your distributor or admin. They’ll share a temporary password and
              you’ll set a new one when you sign in.
            </span>
          </div>
        ) : null}

        <button className="btn btn-obsidian btn-lg btn-block" type="submit" disabled={loading} style={{ borderRadius: 999 }}>
          {loading ? 'Signing in…' : 'Continue'}
          {!loading ? <ArrowRight size={18} /> : null}
        </button>

        {!showTenantInput && tenantId ? (
          <div style={{ textAlign: 'center', marginTop: '0.9rem' }}>
            <button type="button" className="btn-link" onClick={() => setShowTenantInput(true)}>
              Not your business? Change partner code
            </button>
          </div>
        ) : null}
      </form>

      <div className="login-trust">
        <span>
          <ShieldCheck size={14} /> 100% Safe &amp; Secured
        </span>
        <span>
          <Zap size={14} /> Instant recharges
        </span>
        <span>
          <BadgeCheck size={14} /> by NexTech
        </span>
      </div>
    </div>
  )
}
