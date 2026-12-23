import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Edit3, Percent, Plus, Trash2 } from 'lucide-react'
import {
  createCommissionProfile,
  deleteCommissionProfile,
  listCommissionProfiles,
  listTenants,
  sendSecurityOtp,
  updateCommissionProfile,
} from '../api/admin'
import {
  ActionMenu,
  ChainedSecurityVerify,
  inr,
  Modal,
  SkeletonList,
  useToast,
} from '../components'
import type { CommissionProfile, TenantSummary } from '../types/api'

interface SlabDraft {
  service: string
  description: string
  minAmount: string
  maxAmount: string
  retailerPercent: string
  distributorPercent: string
}

const DEFAULT_SLAB: SlabDraft = {
  service: 'ALL',
  description: 'Default All Services',
  minAmount: '0',
  maxAmount: '10000',
  retailerPercent: '2.5',
  distributorPercent: '0.5',
}

export function CommissionPage() {
  const { showToast } = useToast()
  const [tenants, setTenants] = useState<TenantSummary[]>([])
  const [selectedTenant, setSelectedTenant] = useState('')
  const [profiles, setProfiles] = useState<CommissionProfile[]>([])
  const [activePreview, setActivePreview] = useState<CommissionProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [editing, setEditing] = useState<CommissionProfile | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [rules, setRules] = useState<SlabDraft[]>([DEFAULT_SLAB])
  const [isDefault, setIsDefault] = useState(false)
  const [commTpin, setCommTpin] = useState('')
  const [commOtp, setCommOtp] = useState('')
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<CommissionProfile | null>(null)

  useEffect(() => {
    let alive = true
    listTenants()
      .then((tList) => {
        if (!alive) return
        setTenants(tList)
        const defaultTenant =
          tList.find((t) => t.tenantId !== 'nextgen-super-admin')?.tenantId ||
          tList[0]?.tenantId ||
          'demo-tenant'
        setSelectedTenant(defaultTenant)
      })
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  const loadProfiles = useCallback(async (tenantId: string) => {
    if (!tenantId) return
    setLoading(true)
    setError(null)
    try {
      const pList = await listCommissionProfiles(tenantId)
      setProfiles(pList)
      setActivePreview(pList.find((p) => p.isDefault) || pList[0] || null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load commission profiles')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedTenant) void loadProfiles(selectedTenant)
  }, [selectedTenant, loadProfiles])

  function openNew() {
    setEditing(null)
    setName('')
    setDescription('')
    setRules([DEFAULT_SLAB])
    setIsDefault(false)
    setCommTpin('')
    setCommOtp('')
    setShowModal(true)
  }

  function openEdit(p: CommissionProfile) {
    setEditing(p)
    setName(p.name)
    setDescription(p.description || '')
    setRules(
      p.rules && p.rules.length > 0
        ? p.rules.map((r) => ({
            service: r.services && r.services.length > 0 ? r.services[0] : 'ALL',
            description: r.description || 'Slab',
            minAmount: String(r.minAmount ?? 0),
            maxAmount: String(r.maxAmount ?? 10000),
            retailerPercent: String(r.retailerPercent ?? 2.0),
            distributorPercent: String(r.distributorPercent ?? 0.5),
          }))
        : [DEFAULT_SLAB],
    )
    setIsDefault(Boolean(p.isDefault))
    setCommTpin('')
    setCommOtp('')
    setShowModal(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const formattedRules = rules.map((r) => ({
      services: r.service === 'ALL' ? [] : [r.service],
      description:
        r.description ||
        `${r.service}: ${r.retailerPercent}% retailer + ${r.distributorPercent}% distributor`,
      minAmount: Number(r.minAmount) || 0,
      maxAmount: Number(r.maxAmount) || 0,
      retailerPercent: Number(r.retailerPercent) || 0,
      distributorPercent: Number(r.distributorPercent) || 0,
    }))
    try {
      const sec = {
        tpin: commTpin.trim() || undefined,
        otp: commOtp.trim(),
      }
      if (editing) {
        await updateCommissionProfile(editing.id, {
          name,
          description,
          profileType: 'RETAILER',
          rules: formattedRules,
          isDefault,
          ...sec,
        })
        showToast(`Updated "${name}"`, 'success')
      } else {
        await createCommissionProfile({
          tenantId: selectedTenant,
          name,
          description,
          profileType: 'RETAILER',
          rules: formattedRules,
          isDefault,
          ...sec,
        })
        showToast(`Created "${name}"`, 'success')
      }
      setShowModal(false)
      setCommTpin('')
      setCommOtp('')
      await loadProfiles(selectedTenant)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteTarget) return
    setSaving(true)
    try {
      await deleteCommissionProfile(deleteTarget.id, commTpin.trim() || undefined, commOtp.trim())
      showToast(`Deleted "${deleteTarget.name}"`, 'info')
      setDeleteTarget(null)
      setCommTpin('')
      setCommOtp('')
      await loadProfiles(selectedTenant)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Delete failed', 'error')
    } finally {
      setSaving(false)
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

      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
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

        <button type="button" className="btn btn-primary btn-sm mobile-only" onClick={openNew}>
          <Plus size={14} /> Create Profile
        </button>
      </div>

      <section className="panel" style={{ marginBottom: '1.15rem' }}>
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>#</th>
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
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>Loading…</td>
                </tr>
              ) : profiles.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>
                    No commission profiles found.
                  </td>
                </tr>
              ) : (
                profiles.map((p, idx) => {
                  const first = p.rules?.[0] || {}
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setActivePreview(p)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ color: 'var(--text-secondary)' }}>{idx + 1}</td>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          {p.description || '—'}
                        </div>
                      </td>
                      <td><span className="badge badge-info">{p.profileType}</span></td>
                      <td><strong>{(first.retailerPercent ?? 0).toFixed(2)}%</strong></td>
                      <td><strong>{(first.distributorPercent ?? 0).toFixed(2)}%</strong></td>
                      <td>
                        {p.isDefault ? (
                          <span className="badge badge-warn">Default</span>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)' }}>No</span>
                        )}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <ActionMenu
                          items={[
                            { label: 'Edit Profile', icon: <Edit3 size={14} />, onClick: () => openEdit(p) },
                            ...(!p.isDefault
                              ? [
                                  {
                                    label: 'Delete Profile',
                                    icon: <Trash2 size={14} />,
                                    danger: true,
                                    onClick: () => setDeleteTarget(p),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mobile-only">
          {loading ? (
            <SkeletonList count={3} />
          ) : profiles.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              No commission profiles found.
            </div>
          ) : (
            <div className="admin-mobile-list">
              {profiles.map((p) => {
                const first = p.rules?.[0] || {}
                return (
                  <div key={p.id} className="mobile-card">
                    <div className="mobile-card-row">
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{p.name}</strong>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          {p.profileType} · {p.rules?.length || 0} slab(s)
                        </div>
                        <div style={{ fontSize: '0.78rem', marginTop: 2 }}>
                          Retailer: <strong>{(first.retailerPercent ?? 0).toFixed(2)}%</strong> · Distributor:{' '}
                          <strong>{(first.distributorPercent ?? 0).toFixed(2)}%</strong>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        {p.isDefault ? <span className="badge badge-warn">Default</span> : null}
                        <ActionMenu
                          items={[
                            { label: 'Edit Profile', icon: <Edit3 size={14} />, onClick: () => openEdit(p) },
                            ...(!p.isDefault
                              ? [
                                  {
                                    label: 'Delete Profile',
                                    icon: <Trash2 size={14} />,
                                    danger: true,
                                    onClick: () => setDeleteTarget(p),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Commission Slab Preview (Desktop) */}
      {activePreview ? (
        <section className="panel desktop-only">
          <div className="panel-header">
            <h2>Commission Slab ({activePreview.name})</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(activePreview)}>
              <Edit3 size={13} /> Edit Slabs
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Transaction Range</th>
                  <th>Retailer %</th>
                  <th>Distributor %</th>
                </tr>
              </thead>
              <tbody>
                {(activePreview.rules || []).map((r, i) => (
                  <tr key={i}>
                    <td>
                      <span className="badge badge-info">
                        {r.services && r.services.length > 0 ? r.services.join(', ') : 'All Services'}
                      </span>
                    </td>
                    <td>
                      {r.minAmount != null || r.maxAmount != null
                        ? `${inr(r.minAmount ?? 0)} – ${inr(r.maxAmount ?? 0)}`
                        : r.description || 'All amounts'}
                    </td>
                    <td><strong>{(r.retailerPercent ?? 0).toFixed(2)}%</strong></td>
                    <td><strong>{(r.distributorPercent ?? 0).toFixed(2)}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {showModal ? (
        <Modal
          title={editing ? 'Edit Commission Profile' : 'New Commission Profile'}
          onClose={() => setShowModal(false)}
          maxWidth={680}
        >
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-field">
                <label>Profile Name</label>
                <input
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Description</label>
                <input
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label>Commission Slabs ({rules.length})</label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setRules((prev) => [
                        ...prev,
                        {
                          service: 'RECHARGE_MOBILE',
                          description: 'Mobile Slab',
                          minAmount: '0',
                          maxAmount: '10000',
                          retailerPercent: '2.5',
                          distributorPercent: '0.5',
                        },
                      ])
                    }
                  >
                    + Add Slab
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {rules.map((r, idx) => (
                    <div key={idx} className="slab-row">
                      <select
                        className="select"
                        value={r.service}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, service: e.target.value } : item)),
                          )
                        }
                      >
                        <option value="ALL">All Services</option>
                        <option value="RECHARGE_MOBILE">Mobile Recharge</option>
                        <option value="RECHARGE_DTH">DTH Recharge</option>
                        <option value="BBPS_ELECTRICITY">BBPS Electricity</option>
                        <option value="BBPS_WATER">BBPS Water</option>
                        <option value="BBPS_GAS">BBPS Gas</option>
                        <option value="DMT_DOMESTIC">DMT Transfer</option>
                      </select>
                      <input
                        className="input"
                        placeholder="Label"
                        value={r.description}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item)),
                          )
                        }
                      />
                      <input
                        className="input"
                        type="number"
                        min={0}
                        placeholder="Min ₹"
                        value={r.minAmount}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, minAmount: e.target.value } : item)),
                          )
                        }
                      />
                      <input
                        className="input"
                        type="number"
                        min={0}
                        placeholder="Max ₹"
                        value={r.maxAmount}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, maxAmount: e.target.value } : item)),
                          )
                        }
                      />
                      <input
                        className="input"
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Ret %"
                        value={r.retailerPercent}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, retailerPercent: e.target.value } : item)),
                          )
                        }
                      />
                      <input
                        className="input"
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Dist %"
                        value={r.distributorPercent}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, distributorPercent: e.target.value } : item)),
                          )
                        }
                      />
                      {rules.length > 1 ? (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Remove slab"
                        >
                          <Trash2 size={13} />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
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
              <div className="form-field full">
                <ChainedSecurityVerify
                  title="Commission Update Verification"
                  tpin={commTpin}
                  onTpinChange={setCommTpin}
                  otp={commOtp}
                  onOtpChange={setCommOtp}
                  onSendOtp={(pin) => sendSecurityOtp('COMMISSION_UPDATE', 'SMS', pin)}
                />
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

      {deleteTarget ? (
        <Modal title="Delete Commission Profile?" onClose={() => setDeleteTarget(null)} maxWidth={440}>
          <form onSubmit={confirmDelete}>
            <div className="confirm-summary" style={{ marginBottom: '0.8rem' }}>
              <div className="confirm-row"><span>Profile Name</span><strong>{deleteTarget.name}</strong></div>
              <div className="confirm-row"><span>Tenant</span><strong>{deleteTarget.tenantId}</strong></div>
            </div>
            <ChainedSecurityVerify
              title="Delete Authorization"
              tpin={commTpin}
              onTpinChange={setCommTpin}
              otp={commOtp}
              onOtpChange={setCommOtp}
              onSendOtp={(pin) => sendSecurityOtp('COMMISSION_UPDATE', 'SMS', pin)}
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-danger" disabled={saving}>
                {saving ? 'Deleting…' : 'Delete Profile'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
