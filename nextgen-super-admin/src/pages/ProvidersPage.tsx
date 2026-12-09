import { useEffect, useState, type FormEvent } from 'react'
import { KeyRound, PlugZap, Plus, ShieldCheck } from 'lucide-react'
import {
  listAdapters,
  listProviders,
  listServiceConfigs,
  listTenants,
  toggleProvider,
  updateServiceConfig,
  upsertProvider,
} from '../api/admin'
import { Modal, StatusBadge } from '../components'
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
          <h1>Providers &amp; Services</h1>
          <p>Manage recharge/BBPS/DMT upstream adapters, API keys, and service toggles per tenant.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          Add Provider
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
            <PlugZap size={12} />
            Adapter: {a.providerCode}
          </span>
        ))}
      </div>

      <section className="panel" style={{ marginBottom: '1.25rem' }}>
        <div className="panel-header">
          <h2>Configured Providers</h2>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {providers.length} configured
          </span>
        </div>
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
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                </tr>
              ) : providers.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>
                    No providers configured for this tenant.
                  </td>
                </tr>
              ) : (
                providers.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.displayName}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{p.id}</div>
                    </td>
                    <td><code>{p.providerCode}</code></td>
                    <td><span className="badge badge-info">{p.providerType}</span></td>
                    <td><strong>{p.priority}</strong></td>
                    <td>
                      {p.hasCredentials ? (
                        <span className="badge badge-ok">
                          <KeyRound size={12} /> Encrypted
                        </span>
                      ) : (
                        <span className="badge badge-warn">None</span>
                      )}
                    </td>
                    <td><StatusBadge status={p.enabled ? 'ENABLED' : 'DISABLED'} /></td>
                    <td>
                      <button
                        type="button"
                        className={p.enabled ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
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
        <div className="panel-header">
          <h2>Service Module Controls</h2>
          <span className="badge badge-info">
            <ShieldCheck size={13} /> Tenant Service Matrix
          </span>
        </div>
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
                      <span className={`badge ${s.platformEnabled ? 'badge-ok' : 'badge-muted'}`}>
                        {s.platformEnabled ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td><StatusBadge status={s.tenantEnabled ? 'ACTIVE' : 'DISABLED'} /></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{s.defaultProviderId || 'Auto'}</td>
                    <td>
                      <button
                        type="button"
                        className={s.tenantEnabled ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                        onClick={() => void handleToggleService(s)}
                      >
                        {s.tenantEnabled ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
                <label>Upstream Initiate Endpoint URL (for HTTP_WEBHOOK)</label>
                <input
                  className="input"
                  placeholder="https://upstream.example.com/api/recharge"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Status Check URL (optional)</label>
                <input
                  className="input"
                  placeholder="https://upstream.example.com/api/status"
                  value={statusUrl}
                  onChange={(e) => setStatusUrl(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>API Key (stored AES-GCM encrypted)</label>
                <input
                  className="input"
                  type="password"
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
