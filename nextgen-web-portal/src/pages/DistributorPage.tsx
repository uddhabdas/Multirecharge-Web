import { useEffect, useState, type FormEvent } from 'react'
import {
  approveFundRequest,
  createRetailer,
  fetchTpinStatus,
  listFundRequests,
  listRetailers,
  rejectFundRequest,
  transferToRetailer,
  updateRetailerStatus,
} from '../api/portal'
import type { FundRequestItem, RetailerItem } from '../types/api'

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0)
}

export function DistributorPage() {
  const [retailers, setRetailers] = useState<RetailerItem[]>([])
  const [fundRequests, setFundRequests] = useState<FundRequestItem[]>([])
  const [tab, setTab] = useState<'retailers' | 'requests'>('retailers')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [shopName, setShopName] = useState('')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mobile, setMobile] = useState('')
  const [city, setCity] = useState('')

  const [transferTarget, setTransferTarget] = useState<RetailerItem | null>(null)
  const [transferAmount, setTransferAmount] = useState('1000')
  const [transferTpin, setTransferTpin] = useState('')
  const [hasTpin, setHasTpin] = useState(false)
  const [saving, setSaving] = useState(false)

  async function load() {
    setError(null)
    try {
      const [rPage, frPage, tpinSt] = await Promise.all([
        listRetailers(),
        listFundRequests('PENDING'),
        fetchTpinStatus().catch(() => ({ hasTpin: false })),
      ])
      setRetailers(rPage.content)
      setFundRequests(frPage.content)
      setHasTpin(tpinSt.hasTpin)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load distributor data')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleCreateRetailer(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createRetailer({
        shopName,
        fullName,
        username,
        password,
        contactMobile: mobile,
        shopCity: city || undefined,
      })
      setNotice(`Retailer "${shopName}" onboarded.`)
      setShowCreate(false)
      setShopName('')
      setFullName('')
      setUsername('')
      setPassword('')
      setMobile('')
      setCity('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create retailer')
    } finally {
      setSaving(false)
    }
  }

  async function handleTransfer(e: FormEvent) {
    e.preventDefault()
    if (!transferTarget) return
    setSaving(true)
    setError(null)
    try {
      await transferToRetailer({
        toOwnerId: transferTarget.id,
        amount: Number(transferAmount),
        narration: `Distributor balance transfer to ${transferTarget.shopName}`,
        tpin: hasTpin && transferTpin.trim() ? transferTpin.trim() : undefined,
      })
      setNotice(`Transferred ${inr(Number(transferAmount))} to ${transferTarget.shopName}.`)
      setTransferTarget(null)
      setTransferTpin('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Wallet transfer failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleRetailer(r: RetailerItem) {
    try {
      await updateRetailerStatus(r.id, r.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  async function handleApprove(id: string) {
    setError(null)
    try {
      await approveFundRequest(id)
      setNotice('Fund request approved and wallet transferred.')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approval failed')
    }
  }

  async function handleReject(id: string) {
    setError(null)
    try {
      await rejectFundRequest(id)
      setNotice('Fund request rejected.')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reject failed')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Distributor Network</h1>
          <p>Onboard retailers, transfer wallet funds, and approve retailer top-up requests.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Onboard Retailer
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'retailers' ? 'active' : ''}`}
          onClick={() => setTab('retailers')}
        >
          My Retailers ({retailers.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          Pending Fund Requests ({fundRequests.length})
        </button>
      </div>

      <section className="panel">
        {tab === 'retailers' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Shop</th>
                  <th>City / Mobile</th>
                  <th>Available Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {retailers.length === 0 ? (
                  <tr><td colSpan={5} className="muted">No retailers onboarded yet.</td></tr>
                ) : (
                  retailers.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.shopName}</strong></td>
                      <td className="muted">
                        {r.shopCity || '—'} · {r.contactMobile || '—'}
                      </td>
                      <td><strong>{inr(r.availableBalance)}</strong></td>
                      <td>
                        <span className={r.status === 'ACTIVE' ? 'badge badge-ok' : 'badge badge-danger'}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <div className="actions-row">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setTransferTarget(r)}
                          >
                            Send Balance
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => void handleToggleRetailer(r)}
                          >
                            {r.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Amount</th>
                  <th>Mode / UTR</th>
                  <th>Remarks</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fundRequests.length === 0 ? (
                  <tr><td colSpan={5} className="muted">No pending requests.</td></tr>
                ) : (
                  fundRequests.map((f) => (
                    <tr key={f.id}>
                      <td><strong>{inr(f.amount)}</strong></td>
                      <td>{f.paymentMode} · {f.bankReference || '—'}</td>
                      <td className="muted">{f.remarks || '—'}</td>
                      <td className="muted">{new Date(f.createdAt).toLocaleString()}</td>
                      <td>
                        <div className="actions-row">
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleApprove(f.id)}>
                            Approve
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleReject(f.id)}>
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showCreate ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleCreateRetailer}>
            <div className="modal-header">
              <h2>Onboard Retailer</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <div className="form-grid">
              <div className="field full">
                <label>Shop Name</label>
                <input required value={shopName} onChange={(e) => setShopName(e.target.value)} />
              </div>
              <div className="field">
                <label>Owner Full Name</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="field">
                <label>Mobile</label>
                <input required value={mobile} onChange={(e) => setMobile(e.target.value)} />
              </div>
              <div className="field">
                <label>Login Username</label>
                <input required minLength={3} value={username} onChange={(e) => setUsername(e.target.value)} />
              </div>
              <div className="field">
                <label>Initial Password (min 8)</label>
                <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="field full">
                <label>City</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Create Retailer</button>
            </div>
          </form>
        </div>
      ) : null}

      {transferTarget ? (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleTransfer} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2>Transfer to {transferTarget.shopName}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTransferTarget(null)}>Close</button>
            </div>
            <div className="field">
              <label>Amount (₹)</label>
              <input
                required
                type="number"
                min={1}
                step="0.01"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
              />
            </div>
            {hasTpin ? (
              <div className="field">
                <label>Transaction PIN (T-PIN)</label>
                <input
                  required
                  type="password"
                  inputMode="numeric"
                  minLength={4}
                  maxLength={6}
                  value={transferTpin}
                  onChange={(e) => setTransferTpin(e.target.value)}
                  placeholder="4-6 digit T-PIN"
                />
              </div>
            ) : null}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTransferTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>Send Balance</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
