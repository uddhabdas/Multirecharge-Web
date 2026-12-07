import { useEffect, useState, type FormEvent } from 'react'
import {
  listAdapters,
  listProviders,
  listServiceConfigs,
  listTenants,
  toggleProvider,
  updateServiceConfig,
  upsertProvider,
} from '../api/admin'
import type {
  AdapterInfo,
  ProviderConfigItem,
  ServiceConfigItem,
  TenantSummary,
} from '../types/api'

export function ProvidersPage() {
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [selectedTenant, setSelectedTenant] = useState('demo-tenant')
  const [adapters, setAdapters] = useState<AdapterInfo[]>([])
  const [providers, setProviders] = useState<ProviderConfigItem[]>([])
  const [services, setServices] = useState<ServiceConfigItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [showModal, setShowModal] = useState(false)
  const [providerCode, setProviderCode] = useState('HTTP_WEBHOOK')
  const [displayName, setDisplayName] = useState('')
  const [providerType, setProviderType] = useState('RECHARGE')
  const [priority, setPriority] = useState('10')
  const [endpointUrl, setEndpointUrl] = useState('')
  const [statusUrl, setStatusUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)

  async function load(tenantId = selectedTenant) {
    setLoading(true)
    setError(null)
    try {
      const [tList, adList, provList, svcList] = await Promise.all([
        listTenants(),
        listAdapters(),
        listProviders(tenantId),
        listServiceConfigs(tenantId),
      ])
      setTenants(tList)
      setAdapters(adList)
      setProviders(provList)
      setServices(svcList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load provider settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(selectedTenant)
  }, [selectedTenant])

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
      setNotice(`Provider "${displayName}" configured for ${selectedTenant}.`)
      setShowModal(false)
      setDisplayName('')
      setEndpointUrl('')
      setStatusUrl('')
      setApiKey('')
      await load(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save provider')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleProvider(p: ProviderConfigItem) {
    try {
      await toggleProvider(p.id, p.tenantId, !p.enabled)
      await load(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Toggle failed')
    }
  }

  async function handleToggleService(s: ServiceConfigItem) {
    try {
      await updateServiceConfig(s.serviceModule, {
        tenantId: s.tenantId,
        tenantEnabled: !s.tenantEnabled,
      })
      setNotice(`${s.serviceModule} ${!s.tenantEnabled ? 'enabled' : 'disabled'} for ${s.tenantId}.`)
      await load(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update service')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Providers & Services</h1>
          <p>Manage recharge/BBPS/DMT upstream adapters, API keys, and service toggles per tenant.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add provider
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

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
        {adapters.map((a) => (
          <span key={a.providerCode} className="badge badge-info">
            Adapter: {a.providerCode}
          </span>
        ))}
      </div>

      <div className="stack">
        <section className="panel">
          <h2>Configured Providers</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Display Name</th>
                  <th>Adapter Code</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Credentials</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="muted">Loading…</td></tr>
                ) : providers.length === 0 ? (
                  <tr><td colSpan={7} className="muted">No providers configured for this tenant.</td></tr>
                ) : (
                  providers.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.displayName}</strong>
                        <div className="muted" style={{ fontSize: '0.76rem' }}>{p.id}</div>
                      </td>
                      <td><code>{p.providerCode}</code></td>
                      <td>{p.providerType}</td>
                      <td>{p.priority}</td>
                      <td>
                        <span className={p.hasCredentials ? 'badge badge-ok' : 'badge badge-warn'}>
                          {p.hasCredentials ? 'Encrypted' : 'None'}
                        </span>
                      </td>
                      <td>
                        <span className={p.enabled ? 'badge badge-ok' : 'badge badge-muted'}>
                          {p.enabled ? 'ENABLED' : 'DISABLED'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void handleToggleProvider(p)}
                        >
                          {p.enabled ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>Service Module Controls</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service Module</th>
                  <th>Platform Enabled</th>
                  <th>Tenant Enabled</th>
                  <th>Default Provider</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s.serviceModule}>
                    <td><strong>{s.serviceModule}</strong></td>
                    <td>{s.platformEnabled ? 'Yes' : 'No'}</td>
                    <td>
                      <span className={s.tenantEnabled ? 'badge badge-ok' : 'badge badge-danger'}>
                        {s.tenantEnabled ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td className="muted">{s.defaultProviderId || 'Auto'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void handleToggleService(s)}
                      >
                        {s.tenantEnabled ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showModal ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleSaveProvider}>
            <div className="modal-header">
              <h2>Add Provider ({selectedTenant})</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>Close</button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Adapter Code</label>
                <select value={providerCode} onChange={(e) => setProviderCode(e.target.value)}>
                  {adapters.map((a) => (
                    <option key={a.providerCode} value={a.providerCode}>{a.providerCode}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Provider Type</label>
                <select value={providerType} onChange={(e) => setProviderType(e.target.value)}>
                  <option value="RECHARGE">RECHARGE</option>
                  <option value="BBPS">BBPS</option>
                  <option value="DMT">DMT</option>
                  <option value="AEPS">AEPS</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </div>
              <div className="field">
                <label>Display Name</label>
                <input
                  required
                  placeholder="e.g. PaySprint Live"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Priority (lower = preferred)</label>
                <input
                  type="number"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              </div>
              <div className="field full">
                <label>Upstream Initiate Endpoint URL (for HTTP_WEBHOOK)</label>
                <input
                  placeholder="https://api.aggregator.com/v1/recharge"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                />
              </div>
              <div className="field full">
                <label>Status Check URL (optional)</label>
                <input
                  placeholder="https://api.aggregator.com/v1/status/{transactionId}"
                  value={statusUrl}
                  onChange={(e) => setStatusUrl(e.target.value)}
                />
              </div>
              <div className="field full">
                <label>API Key (stored AES-GCM encrypted)</label>
                <input
                  type="password"
                  placeholder="Secret API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Save Provider</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
