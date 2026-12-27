import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import {
  listServiceConfigs,
  listTenants,
  updateServiceConfig,
} from '../api/admin'
import {
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type {
  ServiceConfigItem,
  TenantSummary,
} from '../types/api'

export function ProvidersPage() {
  const { showToast } = useToast()
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [selectedTenant, setSelectedTenant] = useState('')
  const [services, setServices] = useState<ServiceConfigItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    listTenants()
      .then((tList) => {
        if (!alive) return
        const clients = tList.filter((t) => t.tenantId !== 'nextgen-super-admin')
        setTenants(clients)
        setSelectedTenant(clients[0]?.tenantId || '')
        if (clients.length === 0) setLoading(false)
      })
      .catch((e: Error) => {
        if (alive) {
          setError(e.message)
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [])

  const loadTenantServices = useCallback(async (tenantId: string) => {
    if (!tenantId) return
    setLoading(true)
    setError(null)
    try {
      const svcList = await listServiceConfigs(tenantId)
      setServices(svcList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load service controls')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedTenant) void loadTenantServices(selectedTenant)
  }, [selectedTenant, loadTenantServices])

  async function handleTogglePlatformService(s: ServiceConfigItem) {
    try {
      await updateServiceConfig(s.serviceModule, {
        tenantId: s.tenantId,
        platformEnabled: !s.platformEnabled,
      })
      showToast(
        `${s.serviceModule} ${!s.platformEnabled ? 'unlocked on platform' : 'locked by Super Admin'} for ${s.tenantId}`,
        'success',
      )
      await loadTenantServices(selectedTenant)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update platform service access', 'error')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Platform Service Access</h1>
          <p>
            Enable or lock service modules (Recharge, BBPS, DMT, AEPS) per tenant. Each Tenant Admin
            configures their own upstream API providers, credentials, routing priorities, and API float.
          </p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="toolbar">
        <select
          className="select"
          value={selectedTenant}
          onChange={(e) => setSelectedTenant(e.target.value)}
        >
          {tenants.length === 0 ? (
            <option value="">No tenants onboarded yet</option>
          ) : (
            tenants.map((t) => (
              <option key={t.tenantId} value={t.tenantId}>
                {t.brandName} ({t.tenantId})
              </option>
            ))
          )}
        </select>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2>Service Module Access Matrix</h2>
          <span className="badge badge-info">
            <ShieldCheck size={13} /> Platform Entitlements
          </span>
        </div>

        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>Service Module</th>
                <th>Platform Access (Super Admin)</th>
                <th>Tenant Admin Switch</th>
                <th>Effective Status</th>
                <th>Default Provider</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>
                    No service modules found for this tenant.
                  </td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.serviceModule}>
                    <td><strong>{s.serviceModule}</strong></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                          type="button"
                          role="switch"
                          aria-label={`Platform lock ${s.serviceModule}`}
                          aria-checked={s.platformEnabled}
                          className={`switch ${s.platformEnabled ? 'on' : ''}`}
                          onClick={() => void handleTogglePlatformService(s)}
                        >
                          <span className="switch-thumb" />
                        </button>
                        <span className={`badge ${s.platformEnabled ? 'badge-ok' : 'badge-danger'}`}>
                          {s.platformEnabled ? 'Allowed' : 'Locked'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={s.tenantEnabled ? 'ENABLED' : 'DISABLED'} />
                    </td>
                    <td>
                      <StatusBadge status={s.platformEnabled && s.tenantEnabled ? 'ACTIVE' : 'SUSPENDED'} />
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{s.defaultProviderId || 'Auto'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mobile-only">
          {loading ? (
            <SkeletonList count={4} />
          ) : services.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              No service modules found.
            </div>
          ) : (
            <div className="admin-mobile-list">
              {services.map((s) => (
                <div key={s.serviceModule} className="mobile-card">
                  <div className="mobile-card-row">
                    <div>
                      <strong style={{ fontSize: '0.86rem' }}>{s.serviceModule}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                        Platform: {s.platformEnabled ? 'Allowed' : 'Locked'} · Tenant: {s.tenantEnabled ? 'On' : 'Paused'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={s.platformEnabled}
                      className={`switch ${s.platformEnabled ? 'on' : ''}`}
                      onClick={() => void handleTogglePlatformService(s)}
                    >
                      <span className="switch-thumb" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
