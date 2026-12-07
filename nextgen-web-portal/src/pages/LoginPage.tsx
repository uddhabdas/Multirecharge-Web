import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { getActiveTenantId, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const { branding, loadBranding } = useBranding()
  const [tenantId, setTenantId] = useState(getActiveTenantId())
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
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
    <div className="login-page">
      <form className="login-card" onSubmit={onSubmit}>
        <div className="brand-mark" style={{ marginBottom: '0.35rem' }}>
          {branding.brandName}<span>Portal</span>
        </div>
        <h1>Partner Sign in</h1>
        <p className="lede">Retailer &amp; Distributor portal for {branding.businessName}.</p>

        {error ? <div className="error-box">{error}</div> : null}

        <div className="field">
          <label htmlFor="tenantId">Tenant / Brand ID</label>
          <input
            id="tenantId"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            onBlur={() => tenantId.trim() && void loadBranding(tenantId.trim())}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
