import { useEffect, useState, type FormEvent } from 'react'
import { Edit3, Percent, Plus, Trash2 } from 'lucide-react'
import {
  createCommissionProfile,
  deleteCommissionProfile,
  listCommissionProfiles,
  listTenants,
  updateCommissionProfile,
} from '../api/admin'
import { Modal } from '../components'
import type { CommissionProfile, TenantSummary } from '../types/api'

export function CommissionPage() {
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [selectedTenant, setSelectedTenant] = useState('demo-tenant')
  const [profiles, setProfiles] = useState<CommissionProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [editing, setEditing] = useState<CommissionProfile | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [retailerPercent, setRetailerPercent] = useState('2.5')
  const [distributorPercent, setDistributorPercent] = useState('0.5')
  const [isDefault, setIsDefault] = useState(false)
  const [saving, setSaving] = useState(false)

  async function load(tenantId = selectedTenant) {
    setLoading(true)
    setError(null)
    try {
      const [tList, pList] = await Promise.all([
        listTenants(),
        listCommissionProfiles(tenantId),
      ])
      setTenants(tList)
      setProfiles(pList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load commission profiles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(selectedTenant)
  }, [selectedTenant])

  function openNew() {
    setEditing(null)
    setName('')
    setDescription('')
    setRetailerPercent('2.5')
    setDistributorPercent('0.5')
    setIsDefault(false)
    setShowModal(true)
  }

  function openEdit(p: CommissionProfile) {
    const first = p.rules?.[0] || {}
    setEditing(p)
    setName(p.name)
    setDescription(p.description || '')
    setRetailerPercent(String(first.retailerPercent ?? 2.0))
    setDistributorPercent(String(first.distributorPercent ?? 0.5))
    setIsDefault(Boolean(p.isDefault))
    setShowModal(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const rules = [
      {
        description: `${retailerPercent}% retailer + ${distributorPercent}% distributor`,
        retailerPercent: Number(retailerPercent) || 0,
        distributorPercent: Number(distributorPercent) || 0,
      },
    ]
    try {
      if (editing) {
        await updateCommissionProfile(editing.id, {
          name,
          description,
          profileType: 'RETAILER',
          rules,
          isDefault,
        })
        setNotice(`Updated "${name}".`)
      } else {
        await createCommissionProfile({
          tenantId: selectedTenant,
          name,
          description,
          profileType: 'RETAILER',
          rules,
          isDefault,
        })
        setNotice(`Created "${name}".`)
      }
      setShowModal(false)
      await load(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(p: CommissionProfile) {
    setError(null)
    try {
      await deleteCommissionProfile(p.id)
      setNotice(`Deleted "${p.name}".`)
      await load(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Commission Profiles</h1>
          <p>Configure retailer margin &amp; distributor override slabs per white-label tenant.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={16} />
          Create Profile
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
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Profile Name</th>
                <th>Type</th>
                <th>Retailer %</th>
                <th>Distributor %</th>
                <th>Default</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                </tr>
              ) : profiles.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No commission profiles found.</td>
                </tr>
              ) : (
                profiles.map((p) => {
                  const first = p.rules?.[0] || {}
                  return (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          {p.description || '—'}
                        </div>
                      </td>
                      <td><span className="badge badge-info">{p.profileType}</span></td>
                      <td><strong>{first.retailerPercent ?? 0}%</strong></td>
                      <td><strong>{first.distributorPercent ?? 0}%</strong></td>
                      <td>
                        {p.isDefault ? (
                          <span className="badge badge-ok">DEFAULT</span>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)' }}>No</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openEdit(p)}
                          >
                            <Edit3 size={13} />
                            Edit
                          </button>
                          {!p.isDefault ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void handleDelete(p)}
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showModal ? (
        <Modal
          title={editing ? 'Edit Commission Profile' : 'New Commission Profile'}
          onClose={() => setShowModal(false)}
          maxWidth={480}
        >
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-field full">
                <label>Profile Name</label>
                <input
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>Description</label>
                <input
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Retailer Commission (%)</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  min={0}
                  value={retailerPercent}
                  onChange={(e) => setRetailerPercent(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Distributor Margin (%)</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  min={0}
                  value={distributorPercent}
                  onChange={(e) => setDistributorPercent(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  Set as tenant default profile
                </label>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Percent size={15} />
                {saving ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
