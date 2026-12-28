import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Copy, KeyRound, Search, Send, ShieldCheck, Users, Wallet } from 'lucide-react'
import {
  adminTopupWallet,
  approveFundRequest,
  assignDistributorCommissionProfile,
  createTenantUser,
  fetchAdminPoolSummary,
  fetchTpinStatus,
  listCommissionProfiles,
  listFundRequests,
  listRetailers,
  listTenantProviders,
  listTenantUsers,
  loadProviderPoolFund,
  rejectFundRequest,
  sendOtp,
  updateRetailerStatus,
  updateUserStatus,
} from '../api/portal'
import { ChainedSecurityVerify, inr, Modal, StatCard, StatusBadge } from '../components'
import { UsernameIdField } from '../components/UsernameIdField'
import { useAuth } from '../auth/AuthContext'
import type {
  AdminPoolSummary,
  CommissionProfile,
  FundRequestItem,
  ProviderPoolItem,
  RetailerItem,
  UserSummary,
} from '../types/api'

export function AdminNetworkPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'retailers' | 'distributors' | 'funds' | 'pools'>('retailers')
  const [retailers, setRetailers] = useState<RetailerItem[]>([])
  const [distributors, setDistributors] = useState<UserSummary[]>([])
  const [fundRequests, setFundRequests] = useState<FundRequestItem[]>([])
  const [profiles, setProfiles] = useState<CommissionProfile[]>([])
  const [poolSummary, setPoolSummary] = useState<AdminPoolSummary | null>(null)
  const [providers, setProviders] = useState<ProviderPoolItem[]>([])

  const [distributorFilter, setDistributorFilter] = useState<string>('ALL')
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [showCreateDist, setShowCreateDist] = useState(false)
  const [distFullName, setDistFullName] = useState('')
  const [distUsername, setDistUsername] = useState('')
  const [distUsernameReady, setDistUsernameReady] = useState(false)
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
  const [hasTpin, setHasTpin] = useState(false)
  const [approveFrTarget, setApproveFrTarget] = useState<FundRequestItem | null>(null)
  const [distSlabTarget, setDistSlabTarget] = useState<{ dist: UserSummary; profileId: string } | null>(null)
  const [distSlabTpin, setDistSlabTpin] = useState('')
  const [distSlabOtp, setDistSlabOtp] = useState('')
  const [unlockedCreds, setUnlockedCreds] = useState<{
    shopName: string
    temporaryPassword: string
    temporaryTpin: string
  } | null>(null)
  const [saving, setSaving] = useState(false)

  const [poolLoadTarget, setPoolLoadTarget] = useState<ProviderPoolItem | null>(null)
  const [poolAmount, setPoolAmount] = useState('50000')
  const [poolBankRef, setPoolBankRef] = useState('')
  const [poolTpin, setPoolTpin] = useState('')
  const [poolOtp, setPoolOtp] = useState('')

  async function load() {
    setError(null)
    try {
      const [retPage, distPage, frPage, profList, tpinSt, poolRes, provList] = await Promise.all([
        listRetailers(),
        listTenantUsers({ role: 'DISTRIBUTOR', size: 100 }),
        listFundRequests('PENDING'),
        listCommissionProfiles(),
        fetchTpinStatus().catch(() => ({ hasTpin: false })),
        fetchAdminPoolSummary().catch(() => null),
        listTenantProviders().catch(() => []),
      ])
      setRetailers(retPage.content)
      setDistributors(distPage.content)
      setFundRequests(frPage.content)
      setProfiles(profList)
      setHasTpin(tpinSt.hasTpin)
      setPoolSummary(poolRes)
      setProviders(provList)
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

  const profileNameMap = new Map<string, string>()
  for (const p of profiles) {
    profileNameMap.set(p.id, p.name)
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
        notes: 'Approved by Business Admin',
        tpin: hasTpin && creditTpin.trim() ? creditTpin.trim() : undefined,
        otp: creditOtp.trim(),
      })
      setNotice(`Approved fund request for ${inr(approveFrTarget.amount)}.`)
      setApproveFrTarget(null)
      setCreditTpin('')
      setCreditOtp('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fund request approval failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleAssignDistributorSlab(e: FormEvent) {
    e.preventDefault()
    if (!distSlabTarget) return
    setSaving(true)
    setError(null)
    try {
      await assignDistributorCommissionProfile(distSlabTarget.dist.id, {
        commissionProfileId: distSlabTarget.profileId || null,
        tpin: hasTpin && distSlabTpin.trim() ? distSlabTpin.trim() : undefined,
        otp: distSlabOtp.trim(),
      })
      setNotice(`Commission slab updated for Distributor ${distSlabTarget.dist.fullName}.`)
      setDistSlabTarget(null)
      setDistSlabTpin('')
      setDistSlabOtp('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update distributor commission slab')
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

  async function handleLoadApiPoolFund(e: FormEvent) {
    e.preventDefault()
    if (!poolLoadTarget) return
    setSaving(true)
    setError(null)
    try {
      await loadProviderPoolFund(poolLoadTarget.id, {
        amount: Number(poolAmount),
        bankReference: poolBankRef.trim() || undefined,
        tpin: hasTpin && poolTpin.trim() ? poolTpin.trim() : undefined,
        otp: poolOtp.trim(),
      })
      setNotice(`Recorded ${inr(Number(poolAmount))} into ${poolLoadTarget.displayName} & Admin Pool.`)
      setPoolLoadTarget(null)
      setPoolBankRef('')
      setPoolTpin('')
      setPoolOtp('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load API pool fund')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Network &amp; Funds</h1>
          <p>Onboard Distributors, review network Retailers, assign Commission Slabs, and approve Fund Requests.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateDist(true)}>
            <Users size={16} />
            + New Distributor
          </button>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {poolSummary ? (
        <div className="grid-stats" style={{ marginBottom: '1rem' }}>
          <StatCard
            label="Admin Pool Available to Grant"
            value={inr(poolSummary.poolWallet.availableBalance)}
            sub="Max fund Admin can allocate to Distributors"
            icon={<Wallet size={18} />}
            tone="purple"
          />
          <StatCard
            label="Total Loaded in APIs"
            value={inr(poolSummary.totalLoaded)}
            sub={`${providers.length} configured API(s)`}
            icon={<CheckCircle2 size={18} />}
            tone="green"
          />
          <StatCard
            label="Total Used by Transactions"
            value={inr(poolSummary.totalUsed)}
            sub={`Provider API Avail: ${inr(poolSummary.totalProviderAvailable)}`}
            icon={<Send size={18} />}
            tone="gold"
          />
        </div>
      ) : null}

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
          <button
            type="button"
            className={`tab ${tab === 'pools' ? 'active' : ''}`}
            onClick={() => setTab('pools')}
          >
            API Pools ({providers.length})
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
                        <span className="badge badge-info">
                          {r.commissionProfileId
                            ? profileNameMap.get(r.commissionProfileId) || 'Custom Slab'
                            : 'Distributor / Default'}
                        </span>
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
                  <th>Commission Slab</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {distributors.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>No distributors onboarded yet.</td>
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
                      <td>
                        <select
                          className="select"
                          style={{ minWidth: 155, padding: '0.35rem 0.5rem' }}
                          value={d.commissionProfileId || ''}
                          onChange={(e) => {
                            setDistSlabTarget({ dist: d, profileId: e.target.value })
                            setDistSlabTpin('')
                            setDistSlabOtp('')
                          }}
                        >
                          <option value="">Default Commission</option>
                          {profiles.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </td>
                      <td><StatusBadge status={d.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() => {
                              setTopupTarget({
                                ownerType: 'DISTRIBUTOR',
                                ownerId: d.distributorId || d.id,
                                label: d.fullName,
                              })
                              setCreditTpin('')
                              setCreditOtp('')
                            }}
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
        ) : tab === 'funds' ? (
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
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Provider / API</th>
                  <th>Type</th>
                  <th>Loaded</th>
                  <th>Used in Txns</th>
                  <th>Available Float</th>
                  <th>Health</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {providers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>
                      No API providers configured yet by Super Admin.
                    </td>
                  </tr>
                ) : (
                  providers.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.displayName}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {p.providerCode} · P{p.priority}
                        </div>
                      </td>
                      <td><span className="badge badge-info">{p.providerType}</span></td>
                      <td>{inr(p.loadedBalance ?? 0)}</td>
                      <td>{inr(p.usedBalance ?? 0)}</td>
                      <td><strong>{inr(p.availableBalance ?? 0)}</strong></td>
                      <td>
                        <StatusBadge
                          status={
                            p.circuitState === 'OPEN'
                              ? 'SUSPENDED'
                              : p.enabled
                                ? 'ACTIVE'
                                : 'DISABLED'
                          }
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setPoolLoadTarget(p)
                            setPoolAmount('50000')
                            setPoolBankRef('')
                            setPoolTpin('')
                            setPoolOtp('')
                          }}
                        >
                          <Wallet size={13} /> Record Fund Load
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showCreateDist ? (
        <Modal title="Onboard Distributor" onClose={() => setShowCreateDist(false)}>
          <form onSubmit={handleCreateDistributor}>
            <div className="form-grid">
              <div className="form-field full">
                <label>Distributor Full Name</label>
                <input className="input" required value={distFullName} onChange={(e) => setDistFullName(e.target.value)} />
              </div>
              <UsernameIdField
                label="Distributor User ID"
                tenantId={user?.tenantId}
                fullName={distFullName}
                value={distUsername}
                onChange={(full, ready) => {
                  setDistUsername(full)
                  setDistUsernameReady(ready)
                }}
              />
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
              <button type="submit" className="btn btn-primary" disabled={saving || !distUsernameReady}>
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
            <div style={{ marginTop: '0.8rem' }}>
              <ChainedSecurityVerify
                title="Credit Authorization"
                hasTpin={hasTpin}
                tpin={creditTpin}
                onTpinChange={setCreditTpin}
                otp={creditOtp}
                onOtpChange={setCreditOtp}
                onSendOtp={(pin) => sendOtp('CREDIT_GRANT', 'SMS', pin)}
              />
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
            <ChainedSecurityVerify
              title="Credit Authorization"
              hasTpin={hasTpin}
              tpin={creditTpin}
              onTpinChange={setCreditTpin}
              otp={creditOtp}
              onOtpChange={setCreditOtp}
              onSendOtp={(pin) => sendOtp('CREDIT_GRANT', 'SMS', pin)}
            />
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

      {distSlabTarget ? (
        <Modal
          title={`Assign Commission: ${distSlabTarget.dist.fullName}`}
          onClose={() => setDistSlabTarget(null)}
          maxWidth={430}
        >
          <form onSubmit={handleAssignDistributorSlab}>
            <p style={{ marginTop: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Assigning{' '}
              <strong>
                {distSlabTarget.profileId
                  ? profileNameMap.get(distSlabTarget.profileId) || 'Custom Slab'
                  : 'Default commission for your business'}
              </strong>{' '}
              to Distributor <strong>@{distSlabTarget.dist.username}</strong>.
            </p>
            <ChainedSecurityVerify
              title="Commission Change Authorization"
              hasTpin={hasTpin}
              tpin={distSlabTpin}
              onTpinChange={setDistSlabTpin}
              otp={distSlabOtp}
              onOtpChange={setDistSlabOtp}
              onSendOtp={(pin) => sendOtp('COMMISSION_UPDATE', 'SMS', pin)}
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDistSlabTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <CheckCircle2 size={15} />
                {saving ? 'Saving…' : 'Confirm Commission Slab'}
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

      {poolLoadTarget ? (
        <Modal
          title={`Record API Pool Deposit: ${poolLoadTarget.displayName}`}
          onClose={() => setPoolLoadTarget(null)}
          maxWidth={460}
        >
          <form onSubmit={handleLoadApiPoolFund}>
            <p style={{ marginTop: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Adds deposited upstream float to <strong>{poolLoadTarget.displayName}</strong> and credits your{' '}
              <strong>business allocation wallet</strong> so you can allocate balances to Distributors.
            </p>
            <div className="form-field" style={{ marginBottom: '0.8rem' }}>
              <label>Deposited Amount (₹)</label>
              <input
                className="input"
                type="number"
                required
                min={1}
                step="0.01"
                value={poolAmount}
                onChange={(e) => setPoolAmount(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ marginBottom: '0.9rem' }}>
              <label>Bank / UTR Reference (optional)</label>
              <input
                className="input"
                placeholder="NEFT / RTGS / IMPS UTR"
                value={poolBankRef}
                onChange={(e) => setPoolBankRef(e.target.value)}
              />
            </div>
            <ChainedSecurityVerify
              title="Pool Load Authorization"
              hasTpin={hasTpin}
              tpin={poolTpin}
              onTpinChange={setPoolTpin}
              otp={poolOtp}
              onOtpChange={setPoolOtp}
              onSendOtp={(pin) => sendOtp('CREDIT_GRANT', 'SMS', pin)}
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setPoolLoadTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Recording…' : 'Record & Add to Pool'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
