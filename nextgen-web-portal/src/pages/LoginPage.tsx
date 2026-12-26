import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, Building2, Eye, EyeOff, Lock, User } from 'lucide-react'
import { getActiveTenantId, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import { NextGenLogo } from '../components'

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const { branding, loadBranding } = useBranding()
  const [tenantId, setTenantId] = useState(getActiveTenantId())
  const [showTenantInput, setShowTenantInput] = useState(!getActiveTenantId())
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
        background:
          'radial-gradient(620px 320px at 50% -40px, rgba(247, 201, 72, 0.34), transparent 70%), radial-gradient(480px 260px at 90% 100%, rgba(247, 201, 72, 0.14), transparent 70%), #F6F5F0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'max(2rem, env(safe-area-inset-top)) 1.25rem max(2.5rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top-right Obsidian Partner pill */}
      <button
        type="button"
        onClick={() => setShowTenantInput((v) => !v)}
        title="Switch Partner Code"
        style={{
          position: 'absolute',
          top: 'max(1.15rem, env(safe-area-inset-top))',
          right: '1.25rem',
          zIndex: 3,
          background: '#141519',
          color: '#F7C948',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 999,
          padding: '0.42rem 1rem',
          fontSize: '0.8rem',
          fontWeight: 700,
          boxShadow: '0 8px 20px rgba(20, 21, 25, 0.16)',
        }}
      >
        {branding.brandName}
      </button>

      {/* Centered Brand Header */}
      <div style={{ textAlign: 'center', position: 'relative', zIndex: 2, marginBottom: '1.35rem' }}>
        <div
          style={{
            display: 'inline-flex',
            justifyContent: 'center',
            marginBottom: '0.6rem',
            boxShadow: '0 14px 28px rgba(20, 21, 25, 0.18)',
            borderRadius: 16,
          }}
        >
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.brandName}
              style={{ width: 58, height: 58, borderRadius: 16, objectFit: 'cover' }}
            />
          ) : (
            <NextGenLogo size={58} />
          )}
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: '1.9rem',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: '#141519',
          }}
        >
          {branding.brandName}
        </h1>
        <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#141519', opacity: 0.78, marginTop: '0.15rem' }}>
          {branding.businessName}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
          Mobile Recharge · Bill Pay · Money Transfer
        </div>
      </div>

      {/* Neo-Fintech Login Card */}
      <form
        className="login-card"
        onSubmit={onSubmit}
        style={{
          maxWidth: 400,
          padding: '1.75rem 1.6rem',
          borderRadius: 24,
          border: '1px solid #EAE6DC',
          background: '#FFFFFF',
          boxShadow: '0 18px 44px rgba(20, 21, 25, 0.08)',
        }}
      >
        <div style={{ marginBottom: '1.15rem' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.28rem', fontWeight: 800, color: '#141519' }}>
            Sign In
          </h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
            Enter your mobile number or user ID to continue
          </p>
        </div>

        {error ? (
          <div className={error.toLowerCase().includes('distributor') || error.toLowerCase().includes('locked') ? 'helper-inline-warn' : 'error-box'} style={{ marginBottom: '0.9rem' }}>
            {error}
          </div>
        ) : null}

        {showTenantInput ? (
          <div className="form-field" style={{ marginBottom: '0.9rem' }}>
            <label htmlFor="tenantId">Partner Code</label>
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
          className="btn btn-obsidian"
          type="submit"
          disabled={loading}
          style={{ width: '100%', height: 48, fontSize: '0.96rem', borderRadius: 999 }}
        >
          {loading ? 'Signing in…' : 'Continue'}
          <ArrowRight size={18} />
        </button>
      </form>

      {/* Subtle Partner Switcher & Footer */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: '1rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.4rem',
        }}
      >
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => setShowTenantInput((v) => !v)}
          style={{ borderRadius: 999 }}
        >
          Partner: {tenantId}
        </button>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
          100% Safe &amp; Secured Payments · Powered by NexTech
        </span>
      </div>
    </div>
  )
}
