import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../api/client'
import { Modal, NextGenLogo } from '../components'

export function LoginPage() {
  const { isAuthenticated, login, quickLogin } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [showForgot, setShowForgot] = useState(false)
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
      await login(username.trim(), password)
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
    <div className="login-shell">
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
          <linearGradient id="sa-tl-gold" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
          <linearGradient id="sa-tl-purple" x1="0" y1="0" x2="260" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="55%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <path d="M0 0 H390 C280 50 180 140 0 185 Z" fill="url(#sa-tl-gold)" />
        <path d="M0 0 H280 C210 65 130 165 0 215 Z" fill="url(#sa-tl-purple)" />
      </svg>

      {/* Bottom flowing purple & gold waves */}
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
          <linearGradient id="sa-bot-gold" x1="600" y1="0" x2="1440" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FB923C" />
          </linearGradient>
          <linearGradient id="sa-bot-purple" x1="0" y1="80" x2="1440" y2="260" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5B21B6" />
            <stop offset="50%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <path d="M0 160 C260 60 440 210 740 165 C1020 125 1180 10 1440 35 V260 H0 Z" fill="url(#sa-bot-gold)" />
        <path d="M0 115 C300 230 620 200 940 140 C1180 95 1330 135 1440 165 V260 H0 Z" fill="url(#sa-bot-purple)" />
      </svg>

      <div style={{ textAlign: 'center', position: 'relative', zIndex: 2, marginBottom: '1.25rem' }}>
        <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '0.45rem' }}>
          <NextGenLogo size={52} />
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: '1.75rem',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
          }}
        >
          NextGen Pay
        </h1>
        <div style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
          Super Admin Console
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
          Tenants · Providers · Commission · Settlements
        </div>
      </div>

      <form className="login-card" onSubmit={onSubmit}>
        {error ? <div className="error-box">{error}</div> : null}

        <div className="form-field" style={{ marginBottom: '0.9rem' }}>
          <label htmlFor="username">Username</label>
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
              style={{ width: '100%', paddingLeft: '2.45rem', height: 44 }}
              autoComplete="username"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
            />
          </div>
        </div>

        <div className="form-field" style={{ marginBottom: '0.85rem' }}>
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
              style={{ width: '100%', paddingLeft: '2.45rem', paddingRight: '2.5rem', height: 44 }}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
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
            marginBottom: '1.15rem',
            fontSize: '0.8rem',
          }}
        >
          <label
            style={{
              display: 'inline-flex',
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
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={() => setShowForgot(true)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--primary)',
              fontWeight: 600,
            }}
          >
            Forgot Password?
          </button>
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          disabled={loading}
          style={{ width: '100%', height: 44, borderRadius: 10, fontSize: '0.94rem' }}
        >
          {loading ? 'Signing in…' : 'Sign In'}
        </button>

        <button
          className="btn btn-ghost"
          type="button"
          onClick={quickLogin}
          disabled={loading}
          style={{ width: '100%', height: 42, marginTop: '0.65rem', borderRadius: 10 }}
        >
          <ShieldCheck size={16} />
          Quick Login (Demo Super Admin)
        </button>
      </form>

      {showForgot ? (
        <Modal title="Reset Super Admin Password" onClose={() => setShowForgot(false)} maxWidth={400}>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.86rem', lineHeight: 1.5 }}>
            For security, Super Admin credentials cannot be reset via email from the login screen. Contact your
            platform operations lead or rotate the admin password via the backend CLI / database seed.
          </p>
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowForgot(false)}>
              Got it
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
