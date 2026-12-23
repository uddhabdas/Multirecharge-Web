import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Copy, KeyRound, Plus, Search, Send, ShieldCheck, UserPlus, Users, Wallet } from 'lucide-react'
import {
  adminTopupWallet,
  approveFundRequest,
  assignRetailerCommissionProfile,
  createRetailer,
  createTenantUser,
  fetchTpinStatus,
  listCommissionProfiles,
  listFundRequests,
  listRetailers,
  listTenantUsers,
  rejectFundRequest,
  sendOtp,
  updateRetailerStatus,
  updateUserStatus,
} from '../api/portal'
import { inr, Modal, StatusBadge } from '../components'
import type {
  CommissionProfile,
  FundRequestItem,
  RetailerItem,
  UserSummary,
} from '../types/api'

export function AdminNetworkPage() {
  const [tab, setTab] = useState<'retailers' | 'distributors' | 'funds'>('retailers')
  const [retailers, setRetailers] = useState<RetailerItem[]>([])
  const [distributors, setDistributors] = useState<UserSummary[]>([])
  const [fundRequests, setFundRequests] = useState<FundRequestItem[]>([])
  const [profiles, setProfiles] = useState<CommissionProfile[]>([])

  const [distributorFilter, setDistributorFilter] = useState<string>('ALL')
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [showCreateRetailer, setShowCreateRetailer] = useState(false)
  const [shopName, setShopName] = useState('')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mobile, setMobile] = useState('')
  const [city, setCity] = useState('')
  const [assignedDistributorId, setAssignedDistributorId] = useState('')
  const [assignedProfileId, setAssignedProfileId] = useState('')

  const [showCreateDist, setShowCreateDist] = useState(false)
  const [distFullName, setDistFullName] = useState('')
  const [distUsername, setDistUsername] = useState('')
  const [distPassword, setDistPassword] = useState('')
  const [distMobile, setDistMobile] = useState('')
  const [distEmail, setDistEmail] = useState('')

  const [topupTarget, setTopupTarget] = useState<{
    ownerType: 'RETAILER' | 'DISTRIBUTOR'
    ownerId: string
    label: string
  } | null>(null)
  const [topupAmount, setTopupAmount] = useState('5000')
  const [topupRef, setTopupRef] = useState('')
  const [creditTpin, setCreditTpin] = useState('')
  const [creditOtp, setCreditOtp] = useState('')
  const [creditOtpHint, setCreditOtpHint] = useState<string | null>(null)
  const [hasTpin, setHasTpin] = useState(false)
  const [approveFrTarget, setApproveFrTarget] = useState<FundRequestItem | null>(null)
  const [unlockedCreds, setUnlockedCreds] = useState<{
    shopName: string
    temporaryPassword: string
    temporaryTpin: string
  } | null>(null)
  const [saving, setSaving] = useState(false)

  async function load() {
    setError(null)
    try {
      const [retPage, distPage, frPage, profList, tpinSt] = await Promise.all([
        listRetailers(),
        listTenantUsers({ role: 'DISTRIBUTOR', size: 100 }),
        listFundRequests('PENDING'),
        listCommissionProfiles(),
        fetchTpinStatus().catch(() => ({ hasTpin: false })),
      ])
      setRetailers(retPage.content)
      setDistributors(distPage.content)
      setFundRequests(frPage.content)
      setProfiles(profList)
      setHasTpin(tpinSt.hasTpin)
      if (!assignedDistributorId && distPage.content[0]) {
        setAssignedDistributorId(distPage.content[0].distributorId || distPage.content[0].id)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load network data')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const distNameMap = new Map<string, string>()
  for (const d of distributors) {
    distNameMap.set(d.id, d.fullName || d.username)
    if (d.distributorId) distNameMap.set(d.distributorId, d.fullName || d.username)
  }

  const filteredRetailers = retailers.filter((r) => {
    if (distributorFilter !== 'ALL' && r.distributorId !== distributorFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      r.shopName.toLowerCase().includes(q) ||
      (r.shopCity || '').toLowerCase().includes(q) ||
      (r.contactMobile || '').toLowerCase().includes(q)
    )
  })

  async function handleCreateRetailer(e: FormEvent) {
    e.preventDefault()
    if (!assignedDistributorId) {
      setError('Select a Distributor first (create an in-house Distributor under Admin if needed).')
      return
    }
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
        distributorId: assignedDistributorId,
        commissionProfileId: assignedProfileId || undefined,
      })
      setNotice(`Retailer "${shopName}" onboarded under Distributor.`)
      setShowCreateRetailer(false)
      setShopName('')
      setFullName('')
      setUsername('')
      setPassword('')
      setMobile('')
      setCity('')
      setAssignedDistributorId('')
      setAssignedProfileId('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create retailer')
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateDistributor(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createTenantUser({
        fullName: distFullName,
        username: distUsername,
        password: distPassword,
        mobile: distMobile || undefined,
        email: distEmail || undefined,
        role: 'DISTRIBUTOR',
      })
      setNotice(`Distributor "${distFullName}" created with active wallet.`)
      setShowCreateDist(false)
      setDistFullName('')
      setDistUsername('')
      setDistPassword('')
      setDistMobile('')
      setDistEmail('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create distributor')
    } finally {
      setSaving(false)
    }
  }

  async function handleSendCreditOtp() {
    setError(null)
    try {
      const res = await sendOtp('CREDIT_GRANT', 'SMS')
      setCreditOtpHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget}. Valid ${Math.round(res.expiresInSeconds / 60)} min.`,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send OTP')
    }
  }

  async function handleTopup(e: FormEvent) {
    e.preventDefault()
    if (!topupTarget) return
    setSaving(true)
    setError(null)
    try {
      await adminTopupWallet({
        ownerType: topupTarget.ownerType,
        ownerId: topupTarget.ownerId,
        amount: Number(topupAmount),
        referenceNumber: topupRef.trim() || undefined,
        narration: `Admin wallet load to ${topupTarget.label}`,
        tpin: hasTpin && creditTpin.trim() ? creditTpin.trim() : undefined,
        otp: creditOtp.trim(),
      })
      setNotice(`Credited ${inr(Number(topupAmount))} to ${topupTarget.label}.`)
      setTopupTarget(null)
      setTopupRef('')
      setCreditTpin('')
      setCreditOtp('')
      setCreditOtpHint(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Wallet top-up failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleApproveFundRequestSubmit(e: FormEvent) {
    e.preventDefault()
    if (!approveFrTarget) return
    setSaving(true)
    setError(null)
    try {
      await approveFundRequest(approveFrTarget.id, {
        notes: 'Approved by Tenant Admin',
        tpin: hasTpin && creditTpin.trim() ? creditTpin.trim() : undefined,
        otp: creditOtp.trim(),
      })
      setNotice(`Approved fund request for ${inr(approveFrTarget.amount)}.`)
      setApproveFrTarget(null)
      setCreditTpin('')
      setCreditOtp('')
      setCreditOtpHint(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fund request approval failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleRetailerStatus(r: RetailerItem) {
    setError(null)
    try {
      const updated = await updateRetailerStatus(r.id, r.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')
      if (updated.temporaryPassword || updated.temporaryTpin) {
        setUnlockedCreds({
          shopName: r.shopName,
          temporaryPassword: updated.temporaryPassword || '—',
          temporaryTpin: updated.temporaryTpin || '—',
        })
      }
      setNotice(`${r.shopName} marked ${r.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'}.`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Status update failed')
    }
  }

  async function handleAssignProfile(retailerId: string, profileId: string) {
    try {
      await assignRetailerCommissionProfile(retailerId, profileId || null)
      setNotice('Commission profile assigned.')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to assign commission profile')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tenant Network &amp; Funds</h1>
          <p>Manage Distributors, Direct Admin Retailers, Distributor Retailers, and Fund Requests.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={() => setShowCreateDist(true)}>
            <Users size={16} />
            + New Distributor
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateRetailer(true)}>
            <UserPlus size={16} />
            + New Retailer
          </button>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div className="tabs">
          <button
            type="button"
            className={`tab ${tab === 'retailers' ? 'active' : ''}`}
            onClick={() => setTab('retailers')}
          >
            Retailers ({retailers.length})
          </button>
          <button
            type="button"
            className={`tab ${tab === 'distributors' ? 'active' : ''}`}
            onClick={() => setTab('distributors')}
          >
            Distributors ({distributors.length})
          </button>
          <button
            type="button"
            className={`tab ${tab === 'funds' ? 'active' : ''}`}
            onClick={() => setTab('funds')}
          >
            Fund Requests
            {fundRequests.length > 0 ? <span className="badge badge-magenta">{fundRequests.length}</span> : null}
          </button>
        </div>

        {tab === 'retailers' ? (
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <select
              className="select"
              value={distributorFilter}
              onChange={(e) => setDistributorFilter(e.target.value)}
            >
              <option value="ALL">All Distributors</option>
              {distributors.map((d) => (
                <option key={d.id} value={d.distributorId || d.id}>
                  {d.fullName} (@{d.username})
                </option>
              ))}
            </select>
            <div style={{ position: 'relative', minWidth: 220 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '0.8rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)',
                }}
              />
              <input
                className="input"
                placeholder="Search shop / mobile…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.3rem' }}
              />
            </div>
          </div>
        ) : null}
      </div>

      <section className="panel">
        {tab === 'retailers' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Shop</th>
                  <th>Reporting To</th>
                  <th>Commission Slab</th>
                  <th>Available Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRetailers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No retailers found.</td>
                  </tr>
                ) : (
                  filteredRetailers.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.shopName}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          {r.shopCity || '—'} · {r.contactMobile || '—'}
                        </div>
                      </td>
                      <td>
                        {r.distributorId ? (
                          <span className="badge badge-info">
                            {distNameMap.get(r.distributorId) || 'Distributor'}
                          </span>
                        ) : (
                          <span className="badge badge-gold">Direct (Admin)</span>
                        )}
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ minWidth: 150, padding: '0.35rem 0.5rem' }}
                          value={r.commissionProfileId || ''}
                          onChange={(e) => void handleAssignProfile(r.id, e.target.value)}
                        >
                          <option value="">Tenant Default</option>
                          {profiles.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </td>
                      <td><strong>{inr(r.availableBalance)}</strong></td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() =>
                              setTopupTarget({ ownerType: 'RETAILER', ownerId: r.id, label: r.shopName })
                            }
                          >
                            <Wallet size={13} />
                            Top Up
                          </button>
                          <button
                            type="button"
                            className={r.status === 'ACTIVE' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                            onClick={() => void handleRetailerStatus(r)}
                          >
                            {r.status === 'ACTIVE' ? 'Suspend' : r.status === 'LOCKED' ? 'Unlock' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : tab === 'distributors' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name / Username</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {distributors.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>No distributors onboarded yet.</td>
                  </tr>
                ) : (
                  distributors.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <strong>{d.fullName}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>@{d.username}</div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {d.mobile || '—'} · {d.email || '—'}
                      </td>
                      <td><StatusBadge status={d.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() =>
                              setTopupTarget({
                                ownerType: 'DISTRIBUTOR',
                                ownerId: d.distributorId || d.id,
                                label: d.fullName,
                              })
                            }
                          >
                            <Send size={13} />
                            Load Wallet
                          </button>
                          <button
                            type="button"
                            className={d.status === 'ACTIVE' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                            onClick={() =>
                              void updateUserStatus(d.id, d.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE').then(load)
                            }
                          >
                            {d.status === 'ACTIVE' ? 'Lock' : 'Activate'}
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
                  <th>Requester</th>
                  <th>Amount</th>
                  <th>Mode / UTR</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fundRequests.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>No pending requests.</td>
                  </tr>
                ) : (
                  fundRequests.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <span className="badge badge-info">{f.requesterOwnerType}</span>
                      </td>
                      <td><strong>{inr(f.amount)}</strong></td>
                      <td>{f.paymentMode} · {f.bankReference || '—'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{f.remarks || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setApproveFrTarget(f)
                              setCreditTpin('')
                              setCreditOtp('')
                              setCreditOtpHint(null)
                            }}
                          >
                            Approve &amp; Credit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => void rejectFundRequest(f.id).then(load)}
                          >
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

      {showCreateRetailer ? (
        <Modal title="Onboard Retailer" onClose={() => setShowCreateRetailer(false)}>
          <form onSubmit={handleCreateRetailer}>
            <div className="form-grid">
              <div className="form-field full">
                <label>Assign Distributor <span style={{ color: 'var(--danger)' }}>*</span></label>
                {distributors.length === 0 ? (
                  <div className="helper-inline-warn" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span>Create an in-house Distributor account first to organize retailers cleanly.</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setShowCreateRetailer(false)
                        setShowCreateDist(true)
                      }}
                    >
                      + Create Distributor
                    </button>
                  </div>
                ) : (
                  <select
                    className="select"
                    required
                    value={assignedDistributorId}
                    onChange={(e) => setAssignedDistributorId(e.target.value)}
                  >
                    <option value="" disabled>Choose a Distributor…</option>
                    {distributors.map((d) => (
                      <option key={d.id} value={d.distributorId || d.id}>
                        {d.fullName} (@{d.username})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="form-field full">
                <label>Shop Name</label>
                <input className="input" required value={shopName} onChange={(e) => setShopName(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Owner Name</label>
                <input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Mobile (10 digits)</label>
                <input
                  className="input"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
              <div className="form-field">
                <label>Username</label>
                <input className="input" required minLength={3} value={username} onChange={(e) => setUsername(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Initial Password (min 8)</label>
                <input className="input" required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="form-field">
                <label>City</label>
                <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Commission Profile</label>
                <select
                  className="select"
                  value={assignedProfileId}
                  onChange={(e) => setAssignedProfileId(e.target.value)}
                >
                  <option value="">Use Tenant Default</option>
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreateRetailer(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Plus size={15} /> Create Retailer
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {showCreateDist ? (
        <Modal title="Onboard Distributor" onClose={() => setShowCreateDist(false)}>
          <form onSubmit={handleCreateDistributor}>
            <div className="form-grid">
              <div className="form-field full">
                <label>Distributor Full Name</label>
                <input className="input" required value={distFullName} onChange={(e) => setDistFullName(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Username</label>
                <input className="input" required minLength={3} value={distUsername} onChange={(e) => setDistUsername(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Initial Password (min 8)</label>
                <input className="input" required type="password" minLength={8} value={distPassword} onChange={(e) => setDistPassword(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Mobile</label>
                <input className="input" value={distMobile} onChange={(e) => setDistMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} />
              </div>
              <div className="form-field">
                <label>Email</label>
                <input className="input" type="email" value={distEmail} onChange={(e) => setDistEmail(e.target.value)} />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreateDist(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <ShieldCheck size={15} /> Create Distributor
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {topupTarget ? (
        <Modal title={`Top Up: ${topupTarget.label}`} onClose={() => setTopupTarget(null)} maxWidth={430}>
          <form onSubmit={handleTopup}>
            <div className="form-field" style={{ marginBottom: '0.8rem' }}>
              <label>Amount (₹)</label>
              <input
                className="input"
                type="number"
                required
                min={1}
                step="0.01"
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ marginBottom: '0.8rem' }}>
              <label>UTR / Bank Reference (Optional)</label>
              <input className="input" value={topupRef} onChange={(e) => setTopupRef(e.target.value)} placeholder="NEFT / IMPS ref" />
            </div>
            <div className="security-verify-box" style={{ marginTop: '0.8rem' }}>
              <div className="security-verify-header">
                <span className="security-verify-title">
                  <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
                  Security Authorization
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleSendCreditOtp()}>
                  Send OTP
                </button>
              </div>
              {hasTpin ? (
                <div className="form-field" style={{ marginBottom: '0.65rem' }}>
                  <label>Transaction PIN (T-PIN)</label>
                  <input
                    className="input"
                    required
                    type="password"
                    inputMode="numeric"
                    minLength={4}
                    maxLength={6}
                    value={creditTpin}
                    onChange={(e) => setCreditTpin(e.target.value)}
                    placeholder="Enter 4–6 digit T-PIN"
                  />
                </div>
              ) : null}
              {creditOtpHint ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  {creditOtpHint}
                </div>
              ) : null}
              <div className="form-field">
                <label>Verification OTP</label>
                <input
                  className="input"
                  required
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  value={creditOtp}
                  onChange={(e) => setCreditOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTopupTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-gold" disabled={saving}>Credit Wallet</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {approveFrTarget ? (
        <Modal title={`Approve Fund Request: ${inr(approveFrTarget.amount)}`} onClose={() => setApproveFrTarget(null)} maxWidth={430}>
          <form onSubmit={handleApproveFundRequestSubmit}>
            <p style={{ marginTop: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Enter your Credit Grant OTP{hasTpin ? ' & T-PIN' : ''} to release balance to this requester.
            </p>
            <div className="security-verify-box" style={{ marginTop: '0.8rem' }}>
              <div className="security-verify-header">
                <span className="security-verify-title">
                  <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
                  Security Authorization
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleSendCreditOtp()}>
                  Send OTP
                </button>
              </div>
              {hasTpin ? (
                <div className="form-field" style={{ marginBottom: '0.65rem' }}>
                  <label>Transaction PIN (T-PIN)</label>
                  <input
                    className="input"
                    required
                    type="password"
                    inputMode="numeric"
                    minLength={4}
                    maxLength={6}
                    value={creditTpin}
                    onChange={(e) => setCreditTpin(e.target.value)}
                    placeholder="Enter 4–6 digit T-PIN"
                  />
                </div>
              ) : null}
              {creditOtpHint ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  {creditOtpHint}
                </div>
              ) : null}
              <div className="form-field">
                <label>Verification OTP</label>
                <input
                  className="input"
                  required
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  value={creditOtp}
                  onChange={(e) => setCreditOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setApproveFrTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <CheckCircle2 size={15} />
                {saving ? 'Approving…' : 'Approve & Credit'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {unlockedCreds ? (
        <Modal
          title={`Temporary Credentials: ${unlockedCreds.shopName}`}
          onClose={() => setUnlockedCreds(null)}
          maxWidth={440}
        >
          <p style={{ marginTop: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Share these one-time temporary credentials with the retailer. They will be forced to change both Password and T-PIN after signing in.
          </p>
          <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
            <div className="receipt-row">
              <span><KeyRound size={13} style={{ marginRight: 4 }} /> Temporary Password</span>
              <code>{unlockedCreds.temporaryPassword}</code>
            </div>
            <div className="receipt-row">
              <span>Temporary T-PIN</span>
              <code>{unlockedCreds.temporaryTpin}</code>
            </div>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(
                  `Shop: ${unlockedCreds.shopName}\nTemp Password: ${unlockedCreds.temporaryPassword}\nTemp T-PIN: ${unlockedCreds.temporaryTpin}`,
                )
              }}
            >
              <Copy size={14} />
              Copy Both
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setUnlockedCreds(null)}>
              Done
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
