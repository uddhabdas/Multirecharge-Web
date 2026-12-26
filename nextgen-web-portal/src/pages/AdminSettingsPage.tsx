import { useEffect, useState, type FormEvent } from 'react'
import { Palette, ShieldCheck } from 'lucide-react'
import { listServiceConfigs, updateServiceConfig, updateTenantBranding } from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import type { ServiceConfigItem } from '../types/api'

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
  const [savingBrand, setSavingBrand] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function loadServices() {
    try {
      const list = await listServiceConfigs()
      setServices(list)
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
    </div>
  )
}
