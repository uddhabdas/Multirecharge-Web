import { useEffect, useState, type FormEvent } from 'react'
import { Edit3, Percent, Plus, Trash2 } from 'lucide-react'
import {
  createCommissionProfile,
  deleteCommissionProfile,
  fetchTpinStatus,
  listCommissionProfiles,
  sendOtp,
  updateCommissionProfile,
} from '../api/portal'
import { ChainedSecurityVerify, Modal } from '../components'
import type { CommissionProfile, CommissionRule } from '../types/api'

interface SlabDraft {
  service: string
  operators: string
  circles: string
  description: string
  minAmount: string
  maxAmount: string
  retailerPercent: string
  distributorPercent: string
  retailerFixed: string
}

const EMPTY_SLAB: SlabDraft = {
  service: 'RECHARGE_MOBILE',
  operators: 'ALL',
  circles: 'ALL',
  description: 'Mobile Recharge Slab',
  minAmount: '0',
  maxAmount: '10000',
  retailerPercent: '2.5',
  distributorPercent: '0.5',
  retailerFixed: '0',
}

export function AdminCommissionPage() {
  const [profiles, setProfiles] = useState<CommissionProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<CommissionProfile | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isDefault, setIsDefault] = useState(false)
  const [slabs, setSlabs] = useState<SlabDraft[]>([EMPTY_SLAB])
  const [hasTpin, setHasTpin] = useState(false)
  const [commTpin, setCommTpin] = useState('')
  const [commOtp, setCommOtp] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<CommissionProfile | null>(null)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [list, tpinSt] = await Promise.all([
        listCommissionProfiles(),
        fetchTpinStatus().catch(() => ({ hasTpin: false })),
      ])
      setProfiles(list)
      setHasTpin(tpinSt.hasTpin)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load commission profiles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function openNew() {
    setEditing(null)
    setName('')
    setDescription('')
    setIsDefault(false)
    setSlabs([{ ...EMPTY_SLAB }])
    setCommTpin('')
    setCommOtp('')
    setShowModal(true)
  }

  function openEdit(p: CommissionProfile) {
    setEditing(p)
    setName(p.name)
    setDescription(p.description || '')
    setIsDefault(p.isDefault)
    const mapped: SlabDraft[] = (p.rules || []).map((r) => ({
      service: r.services?.[0] || 'ALL',
      operators: (r.operators && r.operators.length > 0 ? r.operators.join(', ') : 'ALL'),
      circles: (r.circles && r.circles.length > 0 ? r.circles.join(', ') : 'ALL'),
      description: r.description || '',
      minAmount: String(r.minAmount ?? 0),
      maxAmount: String(r.maxAmount ?? 50000),
      retailerPercent: String(r.retailerPercent ?? 0),
      distributorPercent: String(r.distributorPercent ?? 0),
      retailerFixed: String(r.retailerFixed ?? 0),
    }))
    setSlabs(mapped.length > 0 ? mapped : [{ ...EMPTY_SLAB }])
    setCommTpin('')
    setCommOtp('')
    setShowModal(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const rules: CommissionRule[] = slabs.map((s) => ({
        description: s.description.trim() || `${s.service} (${s.operators})`,
        services: s.service === 'ALL' ? [] : [s.service],
        operators: s.operators
          .split(',')
          .map((o) => o.trim().toUpperCase())
          .filter(Boolean),
        circles: s.circles
          .split(',')
          .map((c) => c.trim().toUpperCase())
          .filter(Boolean),
        minAmount: Number(s.minAmount || 0),
        maxAmount: Number(s.maxAmount || 50000),
        retailerPercent: Number(s.retailerPercent || 0),
        distributorPercent: Number(s.distributorPercent || 0),
        retailerFixed: Number(s.retailerFixed || 0),
      }))
      const sec = {
        tpin: hasTpin && commTpin.trim() ? commTpin.trim() : undefined,
        otp: commOtp.trim(),
      }
      if (editing) {
        await updateCommissionProfile(editing.id, { name, description, rules, isDefault, ...sec })
        setNotice(`Updated profile "${name}".`)
      } else {
        await createCommissionProfile({ name, description, rules, isDefault, ...sec })
        setNotice(`Created commission profile "${name}".`)
      }
      setShowModal(false)
      setCommTpin('')
      setCommOtp('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save commission profile')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteTarget) return
    setSaving(true)
    setError(null)
    try {
      await deleteCommissionProfile(
        deleteTarget.id,
        hasTpin && commTpin.trim() ? commTpin.trim() : undefined,
        commOtp.trim(),
      )
      setNotice(`Deleted "${deleteTarget.name}".`)
      setDeleteTarget(null)
      setCommTpin('')
      setCommOtp('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Commission Engine</h1>
          <p>
            Configure operator &amp; service commission slabs. New Distributors start with the Default slab;
            OTP authorization is required for commission updates.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={16} />
          New Commission Profile
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {loading ? (
          <section className="panel">Loading commission profiles…</section>
        ) : profiles.length === 0 ? (
          <section className="panel">No commission profiles found.</section>
        ) : (
          profiles.map((p) => (
            <section className="panel" key={p.id}>
              <div className="panel-header">
                <div>
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Percent size={17} />
                    {p.name}
                    {p.isDefault ? <span className="badge badge-ok">Default</span> : null}
                  </h2>
                  {p.description ? (
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {p.description}
                    </p>
                  ) : null}
                </div>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>
                    <Edit3 size={14} /> Edit Slabs
                  </button>
                  {!p.isDefault ? (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setDeleteTarget(p)
                        setCommTpin('')
                        setCommOtp('')
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Operators</th>
                      <th>Circles</th>
                      <th>Amount Range</th>
                      <th>Retailer % / Fixed</th>
                      <th>Distributor Margin %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(p.rules || []).map((r, idx) => (
                      <tr key={idx}>
                        <td><strong>{r.services?.length ? r.services.join(', ') : 'ALL SERVICES'}</strong></td>
                        <td>{r.operators?.length ? r.operators.join(', ') : 'ALL'}</td>
                        <td>{r.circles?.length ? r.circles.join(', ') : 'ALL'}</td>
                        <td>₹{r.minAmount ?? 0} – ₹{r.maxAmount ?? 50000}</td>
                        <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                          {r.retailerPercent ?? 0}%{r.retailerFixed ? ` + ₹${r.retailerFixed}` : ''}
                        </td>
                        <td>{r.distributorPercent ?? 0}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))
        )}
      </div>

      {showModal ? (
        <Modal
          title={editing ? `Edit: ${editing.name}` : 'Create Commission Profile'}
          onClose={() => setShowModal(false)}
          maxWidth={760}
        >
          <form onSubmit={handleSave}>
            <div className="form-grid" style={{ marginBottom: '0.9rem' }}>
              <div className="form-field">
                <label>Profile Name</label>
                <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gold Retailer Slab" />
              </div>
              <div className="form-field">
                <label>Description</label>
                <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Operator-wise margins" />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem', fontSize: '0.88rem' }}>
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
              Use as the default commission for my whole network
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <strong>Rules (First matching slab applies)</strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSlabs((prev) => [...prev, { ...EMPTY_SLAB }])}
              >
                + Add Slab Row
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: 320, overflowY: 'auto' }}>
              {slabs.map((s, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '0.7rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  <div className="form-field">
                    <label>Service</label>
                    <select
                      className="select"
                      value={s.service}
                      onChange={(e) =>
                        setSlabs((prev) => prev.map((it, i) => (i === idx ? { ...it, service: e.target.value } : it)))
                      }
                    >
                      <option value="ALL">ALL</option>
                      <option value="RECHARGE_MOBILE">RECHARGE_MOBILE</option>
                      <option value="RECHARGE_DTH">RECHARGE_DTH</option>
                      <option value="BBPS_ELECTRICITY">BBPS_ELECTRICITY</option>
                      <option value="BBPS_WATER">BBPS_WATER</option>
                      <option value="BBPS_GAS">BBPS_GAS</option>
                      <option value="BBPS_INTERNET">BBPS_INTERNET</option>
                      <option value="DMT_DOMESTIC">DMT_DOMESTIC</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Operators</label>
                    <input
                      className="input"
                      value={s.operators}
                      onChange={(e) =>
                        setSlabs((prev) => prev.map((it, i) => (i === idx ? { ...it, operators: e.target.value } : it)))
                      }
                      placeholder="ALL or JIO,AIRTEL"
                    />
                  </div>
                  <div className="form-field">
                    <label>Circles</label>
                    <input
                      className="input"
                      value={s.circles}
                      onChange={(e) =>
                        setSlabs((prev) => prev.map((it, i) => (i === idx ? { ...it, circles: e.target.value } : it)))
                      }
                      placeholder="ALL or DELHI,MUMBAI"
                    />
                  </div>
                  <div className="form-field">
                    <label>Retailer %</label>
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={s.retailerPercent}
                      onChange={(e) =>
                        setSlabs((prev) => prev.map((it, i) => (i === idx ? { ...it, retailerPercent: e.target.value } : it)))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>Distributor %</label>
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={s.distributorPercent}
                      onChange={(e) =>
                        setSlabs((prev) => prev.map((it, i) => (i === idx ? { ...it, distributorPercent: e.target.value } : it)))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>Fixed ₹</label>
                    <input
                      className="input"
                      type="number"
                      step="0.01"
                      value={s.retailerFixed}
                      onChange={(e) =>
                        setSlabs((prev) => prev.map((it, i) => (i === idx ? { ...it, retailerFixed: e.target.value } : it)))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '1rem' }}>
              <ChainedSecurityVerify
                title="Commission Update Authorization"
                hasTpin={hasTpin}
                tpin={commTpin}
                onTpinChange={setCommTpin}
                otp={commOtp}
                onOtpChange={setCommOtp}
                onSendOtp={(pin) => sendOtp('COMMISSION_UPDATE', 'SMS', pin)}
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Commission Profile'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <Modal
          title={`Delete Profile: ${deleteTarget.name}`}
          onClose={() => setDeleteTarget(null)}
          maxWidth={430}
        >
          <form onSubmit={handleConfirmDelete}>
            <p style={{ marginTop: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Authorize deleting commission profile <strong>{deleteTarget.name}</strong>.
            </p>
            <ChainedSecurityVerify
              title="Commission Delete Authorization"
              hasTpin={hasTpin}
              tpin={commTpin}
              onTpinChange={setCommTpin}
              otp={commOtp}
              onOtpChange={setCommOtp}
              onSendOtp={(pin) => sendOtp('COMMISSION_UPDATE', 'SMS', pin)}
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-danger" disabled={saving}>
                {saving ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
