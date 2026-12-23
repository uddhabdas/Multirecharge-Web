import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { KeyRound, PlugZap, Plus, Search, ShieldCheck } from 'lucide-react'
import {
  listAdapters,
  listProviders,
  listServiceConfigs,
  listTenants,
  toggleProvider,
  updateServiceConfig,
  upsertProvider,
} from '../api/admin'
import {
  Modal,
  SkeletonList,
  StatusBadge,
  useToast,
} from '../components'
import type {
  AdapterInfo,
  ProviderConfigItem,
  ServiceConfigItem,
  TenantSummary,
} from '../types/api'

const SERVICE_FILTERS = ['ALL', 'RECHARGE', 'BBPS', 'DMT', 'AEPS'] as const

export function ProvidersPage() {
  const { showToast } = useToast()
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [selectedTenant, setSelectedTenant] = useState('')
  const [adapters, setAdapters] = useState<AdapterInfo[]>([])
  const [providers, setProviders] = useState<ProviderConfigItem[]>([])
  const [services, setServices] = useState<ServiceConfigItem[]>([])

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showModal, setShowModal] = useState(false)
  const [providerCode, setProviderCode] = useState('HTTP_WEBHOOK')
  const [displayName, setDisplayName] = useState('')
  const [providerType, setProviderType] = useState('RECHARGE')
  const [priority, setPriority] = useState('10')
  const [endpointUrl, setEndpointUrl] = useState('')
  const [statusUrl, setStatusUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.all([listTenants(), listAdapters()])
      .then(([tList, adList]) => {
        if (!alive) return
        setTenants(tList)
        setAdapters(adList)
        if (adList.length > 0) setProviderCode(adList[0].providerCode)
        const defaultTenant =
          tList.find((t) => t.tenantId !== 'nextgen-super-admin')?.tenantId ||
          tList[0]?.tenantId ||
          ''
        setSelectedTenant(defaultTenant)
      })
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  const loadTenantConfig = useCallback(async (tenantId: string) => {
    if (!tenantId) return
    setLoading(true)
    setError(null)
    try {
      const [provList, svcList] = await Promise.all([
        listProviders(tenantId),
        listServiceConfigs(tenantId),
      ])
      setProviders(provList)
      setServices(svcList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load provider settings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedTenant) void loadTenantConfig(selectedTenant)
  }, [selectedTenant, loadTenantConfig])

  async function handleSaveProvider(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await upsertProvider({
        tenantId: selectedTenant,
        providerCode,
        displayName,
        providerType,
        enabled: true,
        priority: Number(priority) || 100,
        supportedServices: ['RECHARGE_MOBILE', 'RECHARGE_DTH', 'BBPS_ELECTRICITY', 'DMT_DOMESTIC'],
        credentials: apiKey ? { apiKey } : undefined,
        config: {
          endpointUrl: endpointUrl || undefined,
          statusUrl: statusUrl || undefined,
          timeoutMs: 10000,
        },
      })
      showToast(`Provider "${displayName}" configured`, 'success')
      setShowModal(false)
      setDisplayName('')
      setEndpointUrl('')
      setStatusUrl('')
      setApiKey('')
      await loadTenantConfig(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save provider')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleProvider(p: ProviderConfigItem) {
    try {
      await toggleProvider(p.id, p.tenantId, !p.enabled)
      showToast(`${p.displayName} ${!p.enabled ? 'enabled' : 'disabled'}`, 'success')
      await loadTenantConfig(selectedTenant)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Toggle failed', 'error')
    }
  }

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
      await loadTenantConfig(selectedTenant)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update platform service lock', 'error')
    }
  }

  async function handleToggleService(s: ServiceConfigItem) {
    try {
      await updateServiceConfig(s.serviceModule, {
        tenantId: s.tenantId,
        tenantEnabled: !s.tenantEnabled,
      })
      showToast(`${s.serviceModule} tenant switch ${!s.tenantEnabled ? 'enabled' : 'disabled'}`, 'success')
      await loadTenantConfig(selectedTenant)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update service', 'error')
    }
  }

  const filteredProviders = providers.filter((p) => {
    if (typeFilter !== 'ALL' && p.providerType.toUpperCase() !== typeFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      p.displayName.toLowerCase().includes(q) ||
      p.providerCode.toLowerCase().includes(q) ||
      p.providerType.toLowerCase().includes(q)
    )
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Providers &amp; Services</h1>
          <p>Manage recharge, DTH, BBPS, DMT &amp; AEPS upstream adapters and service modules.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          Add Provider
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="toolbar">
        <select
          className="select"
          value={selectedTenant}
          onChange={(e) => setSelectedTenant(e.target.value)}
        >
          {tenants.map((t) => (
            <option key={t.tenantId} value={t.tenantId}>
              {t.brandName} ({t.tenantId})
            </option>
          ))}
        </select>

        <div className="search-input-wrap">
          <Search size={15} className="search-input-icon" />
          <input
            className="input"
            placeholder="Search provider…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm mobile-only"
          onClick={() => setShowModal(true)}
          style={{ marginLeft: 'auto' }}
        >
          <Plus size={14} /> Add Provider
        </button>
      </div>

      <div className="chip-row" style={{ marginBottom: '1rem' }}>
        {SERVICE_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={`chip ${typeFilter === f ? 'active' : ''}`}
            onClick={() => setTypeFilter(f)}
          >
            {f === 'ALL' ? 'All' : f}
          </button>
        ))}
      </div>

      <section className="panel" style={{ marginBottom: '1.15rem' }}>
        <div className="panel-header">
          <h2>Configured Providers</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {filteredProviders.length} configured
          </span>
        </div>

        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Provider</th>
                <th>Adapter</th>
                <th>Type</th>
                <th>Priority</th>
                <th>Credentials</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                </tr>
              ) : filteredProviders.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>
                    No providers configured for this tenant.
                  </td>
                </tr>
              ) : (
                filteredProviders.map((p, idx) => (
                  <tr key={p.id}>
                    <td style={{ color: 'var(--text-secondary)' }}>{idx + 1}</td>
                    <td>
                      <strong>{p.displayName}</strong>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>{p.id}</div>
                    </td>
                    <td><code>{p.providerCode}</code></td>
                    <td><span className="badge badge-info">{p.providerType}</span></td>
                    <td><strong>{p.priority}</strong></td>
                    <td>
                      {p.hasCredentials ? (
                        <span className="badge badge-ok">
                          <KeyRound size={12} /> Configured
                        </span>
                      ) : (
                        <span className="badge badge-warn">None</span>
                      )}
                    </td>
                    <td><StatusBadge status={p.enabled ? 'ENABLED' : 'DISABLED'} /></td>
                    <td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.enabled}
                        className={`switch ${p.enabled ? 'on' : ''}`}
                        onClick={() => void handleToggleProvider(p)}
                        title={p.enabled ? 'Disable provider' : 'Enable provider'}
                      >
                        <span className="switch-thumb" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mobile-only">
          {loading ? (
            <SkeletonList count={3} />
          ) : filteredProviders.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              No providers configured for this tenant.
            </div>
          ) : (
            <div className="admin-mobile-list">
              {filteredProviders.map((p) => (
                <div key={p.id} className="mobile-card">
                  <div className="mobile-card-row">
                    <div className="mobile-card-left">
                      <div className="mobile-card-icon">
                        <PlugZap size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: '0.88rem' }}>{p.displayName}</strong>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          {p.providerCode} · {p.providerType} · P{p.priority}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {p.hasCredentials ? 'Credentials configured' : 'No credentials'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <StatusBadge status={p.enabled ? 'ENABLED' : 'DISABLED'} />
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.enabled}
                        className={`switch ${p.enabled ? 'on' : ''}`}
                        onClick={() => void handleToggleProvider(p)}
                      >
                        <span className="switch-thumb" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Service Module Controls</h2>
          <span className="badge badge-info">
            <ShieldCheck size={13} /> Tenant Service Matrix
          </span>
        </div>

        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>Service Module</th>
                <th>Platform Access (Super Admin)</th>
                <th>Tenant Switch</th>
                <th>Effective Status</th>
                <th>Default Provider</th>
              </tr>
            </thead>
            <tbody>
              {services.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>
                    No service modules found.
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                          type="button"
                          role="switch"
                          aria-label={`Tenant toggle ${s.serviceModule}`}
                          aria-checked={s.tenantEnabled}
                          disabled={!s.platformEnabled}
                          className={`switch ${s.tenantEnabled && s.platformEnabled ? 'on' : ''}`}
                          onClick={() => void handleToggleService(s)}
                        >
                          <span className="switch-thumb" />
                        </button>
                        <StatusBadge status={s.tenantEnabled ? 'ENABLED' : 'DISABLED'} />
                      </div>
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
          {services.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>No service modules found.</div>
          ) : (
            <div className="admin-mobile-list">
              {services.map((s) => (
                <div key={s.serviceModule} className="mobile-card">
                  <div className="mobile-card-row">
                    <div>
                      <strong style={{ fontSize: '0.86rem' }}>{s.serviceModule}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                        Platform: {s.platformEnabled ? 'Allowed' : 'Locked by Super Admin'} · Tenant: {s.tenantEnabled ? 'On' : 'Off'}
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

      {showModal ? (
        <Modal title={`Add Provider (${selectedTenant})`} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSaveProvider}>
            <div className="form-grid">
              <div className="form-field">
                <label>Adapter Code</label>
                <select
                  className="select"
                  value={providerCode}
                  onChange={(e) => setProviderCode(e.target.value)}
                >
                  {adapters.length > 0 ? (
                    adapters.map((a) => (
                      <option key={a.providerCode} value={a.providerCode}>
                        {a.providerCode}
                      </option>
                    ))
                  ) : (
                    <option value="HTTP_WEBHOOK">HTTP_WEBHOOK</option>
                  )}
                </select>
              </div>
              <div className="form-field">
                <label>Provider Type</label>
                <select
                  className="select"
                  value={providerType}
                  onChange={(e) => setProviderType(e.target.value)}
                >
                  <option value="RECHARGE">RECHARGE</option>
                  <option value="BBPS">BBPS</option>
                  <option value="DMT">DMT</option>
                  <option value="AEPS">AEPS</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </div>
              <div className="form-field">
                <label>Display Name</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. Primary Recharge API"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Priority (lower = preferred)</label>
                <input
                  className="input"
                  type="number"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Initiate Endpoint URL</label>
                <input
                  className="input"
                  placeholder="https://upstream.example.com/api/recharge"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Status Endpoint URL (optional)</label>
                <input
                  className="input"
                  placeholder="https://upstream.example.com/api/status"
                  value={statusUrl}
                  onChange={(e) => setStatusUrl(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>API Credentials (stored AES-GCM encrypted)</label>
                <input
                  className="input"
                  type="password"
                  placeholder="Enter API key / secret"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Provider'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
