import { useEffect, useState, type FormEvent } from 'react'
import { Palette, PlugZap, Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import {
  listProviderAdapters,
  listServiceConfigs,
  listTenantProviders,
  resetTenantProviderHealth,
  toggleTenantProvider,
  updateServiceConfig,
  updateTenantBranding,
  upsertTenantProvider,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import { inr, Modal, StatusBadge } from '../components'
import type { ProviderPoolItem, ServiceConfigItem } from '../types/api'

const MODULE_LABELS: Record<string, string> = {
  RECHARGE: 'Mobile & DTH Recharge',
  BBPS: 'Bill Payments',
  DMT: 'Money Transfer',
}

function moduleLabel(mod: string) {
  return MODULE_LABELS[mod] ?? mod.charAt(0) + mod.slice(1).toLowerCase().replace(/_/g, ' ')
}

export function AdminSettingsPage() {
  const { user } = useAuth()
  const { branding, loadBranding } = useBranding()

  const [brandName, setBrandName] = useState(branding.brandName)
  const [businessName, setBusinessName] = useState(branding.businessName)
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl || '')
  const [primaryColor, setPrimaryColor] = useState(branding.primaryColor)
  const [secondaryColor, setSecondaryColor] = useState(branding.secondaryColor)
  const [contactEmail, setContactEmail] = useState(branding.contactEmail || '')
  const [contactPhone, setContactPhone] = useState(branding.contactPhone || '')

  const [services, setServices] = useState<ServiceConfigItem[]>([])
  const [providers, setProviders] = useState<ProviderPoolItem[]>([])
  const [adapters, setAdapters] = useState<Array<{ providerCode: string; providerType: string }>>([])
  const [showProvModal, setShowProvModal] = useState(false)
  const [editingProvider, setEditingProvider] = useState<ProviderPoolItem | null>(null)
  const [providerCode, setProviderCode] = useState('HTTP_WEBHOOK')
  const [displayName, setDisplayName] = useState('')
  const [providerType, setProviderType] = useState('RECHARGE')
  const [priority, setPriority] = useState('10')
  const [endpointUrl, setEndpointUrl] = useState('')
  const [statusUrl, setStatusUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [savingProv, setSavingProv] = useState(false)

  const [savingBrand, setSavingBrand] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function loadServices() {
    try {
      const [list, provList, adList] = await Promise.all([
        listServiceConfigs(),
        listTenantProviders(),
        listProviderAdapters().catch(() => []),
      ])
      setServices(list)
      setProviders(provList)
      setAdapters(adList)
      if (adList.length > 0 && !editingProvider) {
        setProviderCode(adList[0].providerCode)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load service controls')
    }
  }

  useEffect(() => {
    setBrandName(branding.brandName)
    setBusinessName(branding.businessName)
    setLogoUrl(branding.logoUrl || '')
    setPrimaryColor(branding.primaryColor)
    setSecondaryColor(branding.secondaryColor)
    setContactEmail(branding.contactEmail || '')
    setContactPhone(branding.contactPhone || '')
  }, [branding])

  useEffect(() => {
    void loadServices()
  }, [])

  async function handleSaveBranding(e: FormEvent) {
    e.preventDefault()
    if (!user?.tenantId) return
    setSavingBrand(true)
    setError(null)
    setNotice(null)
    try {
      await updateTenantBranding(user.tenantId, {
        brandName,
        businessName,
        logoUrl: logoUrl.trim() || undefined,
        primaryColor,
        secondaryColor,
        contactEmail: contactEmail.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
      })
      await loadBranding(user.tenantId)
      setNotice('White-label branding updated successfully.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Branding update failed')
    } finally {
      setSavingBrand(false)
    }
  }

  async function handleToggleService(s: ServiceConfigItem) {
    try {
      await updateServiceConfig(s.serviceModule, { tenantEnabled: !s.tenantEnabled })
      setNotice(`${moduleLabel(s.serviceModule)} ${!s.tenantEnabled ? 'turned on' : 'paused'} for your network.`)
      await loadServices()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Service toggle failed')
    }
  }

  function openAddProvider() {
    setEditingProvider(null)
    setProviderCode(adapters[0]?.providerCode || 'HTTP_WEBHOOK')
    setDisplayName('')
    setProviderType('RECHARGE')
    setPriority('10')
    setEndpointUrl('')
    setStatusUrl('')
    setApiKey('')
    setShowProvModal(true)
  }

  function openEditProvider(p: ProviderPoolItem) {
    setEditingProvider(p)
    setProviderCode(p.providerCode)
    setDisplayName(p.displayName)
    setProviderType(p.providerType)
    setPriority(String(p.priority))
    setEndpointUrl('')
    setStatusUrl('')
    setApiKey('')
    setShowProvModal(true)
  }

  async function handleSaveProvider(e: FormEvent) {
    e.preventDefault()
    setSavingProv(true)
    setError(null)
    setNotice(null)
    try {
      await upsertTenantProvider({
        id: editingProvider?.id,
        providerCode,
        displayName,
        providerType,
        enabled: editingProvider ? editingProvider.enabled : true,
        priority: Number(priority) || 100,
        supportedServices: ['RECHARGE_MOBILE', 'RECHARGE_DTH', 'BBPS_ELECTRICITY', 'DMT_DOMESTIC'],
        credentials: apiKey.trim() ? { apiKey: apiKey.trim() } : undefined,
        config: {
          endpointUrl: endpointUrl.trim() || undefined,
          statusUrl: statusUrl.trim() || undefined,
          timeoutMs: 10000,
        },
      })
      setNotice(`Provider "${displayName}" saved with priority ${Number(priority) || 100}.`)
      setShowProvModal(false)
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save provider')
    } finally {
      setSavingProv(false)
    }
  }

  async function handleToggleProvider(p: ProviderPoolItem) {
    try {
      await toggleTenantProvider(p.id, !p.enabled)
      setNotice(`${p.displayName} ${!p.enabled ? 'enabled' : 'disabled'}.`)
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle provider')
    }
  }

  async function handleResetHealth(p: ProviderPoolItem) {
    try {
      await resetTenantProviderHealth(p.id)
      setNotice(`${p.displayName} circuit breaker reset.`)
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Branding &amp; Service Controls</h1>
          <p>Customize your white-label portal appearance and enable or pause service modules.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="grid-2">
        <form className="panel" onSubmit={handleSaveBranding}>
          <div className="panel-header">
            <h2>White-Label Branding</h2>
            <div className="stat-icon purple"><Palette size={17} /></div>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Brand Name</label>
              <input className="input" required value={brandName} onChange={(e) => setBrandName(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Legal / Business Name</label>
              <input className="input" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </div>
            <div className="form-field full">
              <label>Logo URL (Optional)</label>
              <input className="input" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="form-field">
              <label>Primary Color</label>
              <input className="input" type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Secondary Color</label>
              <input className="input" type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Support Email</label>
              <input className="input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Support Phone</label>
              <input className="input" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
          </div>
          <div className="modal-actions">
            <button type="submit" className="btn btn-primary" disabled={savingBrand}>
              {savingBrand ? 'Saving…' : 'Save Branding'}
            </button>
          </div>
        </form>

        <section className="panel">
          <div className="panel-header">
            <h2>Services for your network</h2>
            <div className="stat-icon gold"><ShieldCheck size={17} /></div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Availability</th>
                  <th>Your setting</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {services.length === 0 ? (
                  <tr><td colSpan={4} style={{ color: 'var(--text-secondary)' }}>No service modules configured.</td></tr>
                ) : (
                  services.map((s) => (
                    <tr key={s.serviceModule}>
                      <td><strong>{moduleLabel(s.serviceModule)}</strong></td>
                      <td>{s.platformEnabled ? 'Available' : 'Not available right now'}</td>
                      <td>{s.tenantEnabled ? 'On' : 'Paused'}</td>
                      <td>
                        <button
                          type="button"
                          className={s.tenantEnabled ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                          disabled={!s.platformEnabled}
                          onClick={() => void handleToggleService(s)}
                        >
                          {s.tenantEnabled ? 'Pause' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="panel" style={{ marginTop: '1.15rem' }}>
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div className="stat-icon purple"><PlugZap size={17} /></div>
            <div>
              <h2 style={{ margin: 0 }}>Upstream API Providers &amp; Routing Priority</h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Lower priority number runs first (e.g. Priority 1 primary, Priority 10 fallback).
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddProvider}>
            <Plus size={14} /> Add Provider
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Priority</th>
                <th>Provider</th>
                <th>Adapter / Type</th>
                <th>Available Float</th>
                <th>Health</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {providers.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>
                    No upstream API providers configured yet. Add a provider to start routing transactions.
                  </td>
                </tr>
              ) : (
                providers.map((p) => (
                  <tr key={p.id}>
                    <td><strong>P{p.priority}</strong></td>
                    <td>
                      <strong>{p.displayName}</strong>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>{p.id}</div>
                    </td>
                    <td>
                      <code>{p.providerCode}</code> · <span className="badge badge-info">{p.providerType}</span>
                    </td>
                    <td><strong>{inr(p.availableBalance ?? 0)}</strong></td>
                    <td>
                      <span className={`badge ${p.circuitState === 'OPEN' ? 'badge-danger' : 'badge-ok'}`}>
                        {p.circuitState || 'CLOSED'}
                      </span>
                      {p.circuitState && p.circuitState !== 'CLOSED' ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ marginLeft: 6 }}
                          onClick={() => void handleResetHealth(p)}
                        >
                          <RefreshCw size={12} /> Reset
                        </button>
                      ) : null}
                    </td>
                    <td><StatusBadge status={p.enabled ? 'ENABLED' : 'DISABLED'} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEditProvider(p)}
                        >
                          Priority / Edit
                        </button>
                        <button
                          type="button"
                          className={p.enabled ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                          onClick={() => void handleToggleProvider(p)}
                        >
                          {p.enabled ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showProvModal ? (
        <Modal
          title={editingProvider ? `Edit ${editingProvider.displayName}` : 'Add Upstream API Provider'}
          onClose={() => setShowProvModal(false)}
        >
          <form onSubmit={handleSaveProvider}>
            <div className="form-grid">
              <div className="form-field">
                <label>Adapter</label>
                <select
                  className="select"
                  value={providerCode}
                  onChange={(e) => setProviderCode(e.target.value)}
                >
                  {(adapters.length > 0
                    ? adapters
                    : [{ providerCode: 'HTTP_WEBHOOK', providerType: 'RECHARGE' }]
                  ).map((a) => (
                    <option key={a.providerCode} value={a.providerCode}>
                      {a.providerCode}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Service Type</label>
                <select
                  className="select"
                  value={providerType}
                  onChange={(e) => setProviderType(e.target.value)}
                >
                  <option value="RECHARGE">RECHARGE</option>
                  <option value="BBPS">BBPS</option>
                  <option value="DMT">DMT</option>
                  <option value="AEPS">AEPS</option>
                </select>
              </div>
              <div className="form-field">
                <label>Display Name</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. PaySprint Primary"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Routing Priority (1 = highest)</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  required
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Execute Endpoint URL</label>
                <input
                  className="input"
                  placeholder="https://api.aggregator.com/v1/execute"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Status Check URL</label>
                <input
                  className="input"
                  placeholder="https://api.aggregator.com/v1/status"
                  value={statusUrl}
                  onChange={(e) => setStatusUrl(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>API Key / Token {editingProvider ? '(leave blank to keep existing)' : ''}</label>
                <input
                  className="input"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowProvModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingProv}>
                {savingProv ? 'Saving…' : 'Save Provider'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
