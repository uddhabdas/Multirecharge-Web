import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, Building2, Eye, EyeOff, Lock, User } from 'lucide-react'
import { getActiveTenantId, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import { NextGenLogo } from '../components'

export function LoginPage() {
  const { isAuthenticated, login, quickLogin } = useAuth()
  const { branding, loadBranding } = useBranding()
  const [tenantId, setTenantId] = useState(getActiveTenantId())
  const [showTenantInput, setShowTenantInput] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await loadBranding(tenantId.trim())
      await login(username.trim(), password, tenantId.trim())
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) {
        setError(err.message)
      } else {
        setError('Login failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="login-shell"
      style={{
        background: '#FAF9FE',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem 4rem',
      }}
    >
      {/* Top-left flowing purple & gold wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 500 260"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 'clamp(220px, 38vw, 440px)',
          height: 'auto',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <defs>
          <linearGradient id="tl-gold" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
          <linearGradient id="tl-purple" x1="0" y1="0" x2="260" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="55%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <path d="M0 0 H390 C280 50 180 140 0 185 Z" fill="url(#tl-gold)" />
        <path d="M0 0 H280 C210 65 130 165 0 215 Z" fill="url(#tl-purple)" />
      </svg>

      {/* Bottom full-width flowing purple & gold waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: 'clamp(110px, 18vh, 200px)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <defs>
          <linearGradient id="bot-gold" x1="600" y1="0" x2="1440" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FB923C" />
          </linearGradient>
          <linearGradient id="bot-purple-back" x1="0" y1="40" x2="1440" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
          <linearGradient id="bot-purple-front" x1="0" y1="80" x2="1440" y2="260" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5B21B6" />
            <stop offset="50%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <path
          d="M0 160 C260 60 440 210 740 165 C1020 125 1180 10 1440 35 V260 H0 Z"
          fill="url(#bot-gold)"
        />
        <path
          d="M0 70 C240 140 480 220 820 175 C1100 135 1270 115 1440 140 V260 H0 Z"
          fill="url(#bot-purple-back)"
          opacity="0.88"
        />
        <path
          d="M0 115 C300 230 620 200 940 140 C1180 95 1330 135 1440 165 V260 H0 Z"
          fill="url(#bot-purple-front)"
        />
      </svg>

      {/* Top-right solid purple tenant pill */}
      <button
        type="button"
        onClick={() => setShowTenantInput((v) => !v)}
        title="Click to switch Tenant / Brand ID"
        style={{
          position: 'absolute',
          top: '1.25rem',
          right: '1.5rem',
          zIndex: 3,
          background: 'var(--primary-gradient)',
          color: '#FFFFFF',
          border: 'none',
          borderRadius: 999,
          padding: '0.4rem 1.05rem',
          fontSize: '0.84rem',
          fontWeight: 700,
          boxShadow: '0 6px 16px rgba(109, 40, 217, 0.28)',
        }}
      >
        {branding.brandName}
      </button>

      {/* Centered Brand Header above the white card */}
      <div style={{ textAlign: 'center', position: 'relative', zIndex: 2, marginBottom: '1.35rem' }}>
        <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '0.45rem' }}>
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.brandName}
              style={{ width: 52, height: 52, borderRadius: 12, objectFit: 'cover' }}
            />
          ) : (
            <NextGenLogo size={52} />
          )}
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: '1.85rem',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
          }}
        >
          {branding.brandName}
        </h1>
        <div style={{ fontSize: '0.98rem', fontWeight: 500, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
          {branding.businessName}
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
          Recharge · Bill Pay · DMT · Earn
        </div>
      </div>

      {/* White Login Card */}
      <form
        className="login-card"
        onSubmit={onSubmit}
        style={{
          maxWidth: 400,
          padding: '1.75rem 1.65rem',
          borderRadius: 18,
          boxShadow: '0 14px 40px rgba(88, 28, 135, 0.08)',
        }}
      >
        <div style={{ marginBottom: '1.15rem' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.32rem', fontWeight: 700 }}>
            Partner Login
          </h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
            Sign in to your retailer/distributor account
          </p>
        </div>

        {error ? <div className="error-box">{error}</div> : null}

        {showTenantInput ? (
          <div className="form-field" style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="tenantId">Tenant / Brand ID</label>
            <div style={{ position: 'relative' }}>
              <Building2
                size={16}
                style={{
                  position: 'absolute',
                  left: '0.85rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)',
                }}
              />
              <input
                id="tenantId"
                className="input"
                style={{ paddingLeft: '2.45rem', height: 44 }}
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                onBlur={() => tenantId.trim() && void loadBranding(tenantId.trim())}
                required
              />
            </div>
          </div>
        ) : null}

        <div className="form-field" style={{ marginBottom: '0.95rem' }}>
          <label htmlFor="username">User ID / Mobile Number</label>
          <div style={{ position: 'relative' }}>
            <User
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-secondary)',
              }}
            />
            <input
              id="username"
              className="input"
              style={{ paddingLeft: '2.45rem', height: 44 }}
              autoComplete="username"
              placeholder="Enter username or mobile"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-field" style={{ marginBottom: '0.95rem' }}>
          <label htmlFor="password">Password</label>
          <div style={{ position: 'relative' }}>
            <Lock
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-secondary)',
              }}
            />
            <input
              id="password"
              className="input"
              style={{ paddingLeft: '2.45rem', paddingRight: '2.5rem', height: 44 }}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: '0.7rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                padding: 0,
              }}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.82rem',
            marginBottom: '1.15rem',
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              fontWeight: 500,
            }}
          >
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: 15, height: 15, accentColor: 'var(--primary)' }}
            />
            Remember me
          </label>
          <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Forgot Password?</span>
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          disabled={loading}
          style={{ width: '100%', height: 46, fontSize: '0.98rem', borderRadius: 12 }}
        >
          {loading ? 'Signing in…' : 'Login'}
          <ArrowRight size={18} />
        </button>
      </form>

      {/* Subtle Demo Quick-Login & Tenant Switcher below card */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: '0.95rem',
          display: 'flex',
          gap: '0.55rem',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => quickLogin('RETAILER', tenantId)}
          disabled={loading}
        >
          Demo: Retailer
        </button>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => quickLogin('DISTRIBUTOR', tenantId)}
          disabled={loading}
        >
          Demo: Distributor
        </button>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => setShowTenantInput((v) => !v)}
        >
          Tenant: {tenantId}
        </button>
      </div>
    </div>
  )
}
