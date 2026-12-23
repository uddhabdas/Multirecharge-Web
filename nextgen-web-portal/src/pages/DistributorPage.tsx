import { useEffect, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  XCircle,
} from 'lucide-react'
import {
  approveFundRequest,
  createRetailer,
  fetchTpinStatus,
  listFundRequests,
  listRetailers,
  rejectFundRequest,
  sendOtp,
  transferToRetailer,
  updateRetailerStatus,
} from '../api/portal'
import { inr, Modal, StatCard, StatusBadge } from '../components'
import type { FundRequestItem, RetailerItem } from '../types/api'

export function DistributorPage() {
  const [retailers, setRetailers] = useState<RetailerItem[]>([])
  const [fundRequests, setFundRequests] = useState<FundRequestItem[]>([])
  const [tab, setTab] = useState<'retailers' | 'requests'>('retailers')
  const [search, setSearch] = useState('')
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
  const [transferOtp, setTransferOtp] = useState('')
  const [approveTarget, setApproveTarget] = useState<FundRequestItem | null>(null)
  const [approveTpin, setApproveTpin] = useState('')
  const [approveOtp, setApproveOtp] = useState('')
  const [creditOtpHint, setCreditOtpHint] = useState<string | null>(null)
  const [unlockedCreds, setUnlockedCreds] = useState<{
    shopName: string
    temporaryPassword: string
    temporaryTpin: string
  } | null>(null)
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
        otp: transferOtp.trim(),
      })
      setNotice(`Transferred ${inr(Number(transferAmount))} to ${transferTarget.shopName}.`)
      setTransferTarget(null)
      setTransferTpin('')
      setTransferOtp('')
      setCreditOtpHint(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Wallet transfer failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleRetailer(r: RetailerItem) {
    setError(null)
    try {
      const updated = await updateRetailerStatus(r.id, r.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')
      if (updated.temporaryPassword || updated.temporaryTpin) {
        setUnlockedCreds({
          shopName: r.shopName,
          temporaryPassword: updated.temporaryPassword || '—',
          temporaryTpin: updated.temporaryTpin || '—',
        })
        setNotice(`Account unlocked for ${r.shopName}. Share temporary credentials securely.`)
      }
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  async function handleApproveSubmit(e: FormEvent) {
    e.preventDefault()
    if (!approveTarget) return
    setSaving(true)
    setError(null)
    try {
      await approveFundRequest(approveTarget.id, {
        notes: 'Approved by Distributor',
        tpin: hasTpin && approveTpin.trim() ? approveTpin.trim() : undefined,
        otp: approveOtp.trim(),
      })
      setNotice(`Fund request (${inr(approveTarget.amount)}) approved and credited.`)
      setApproveTarget(null)
      setApproveTpin('')
      setApproveOtp('')
      setCreditOtpHint(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approval failed')
    } finally {
      setSaving(false)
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

  const activeCount = retailers.filter((r) => r.status === 'ACTIVE').length
  const inactiveCount = retailers.length - activeCount

  const filteredRetailers = retailers.filter((r) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      r.shopName.toLowerCase().includes(q) ||
      (r.shopCity || '').toLowerCase().includes(q) ||
      (r.contactMobile || '').toLowerCase().includes(q)
    )
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Distributor Network</h1>
          <p>Onboard retailers, transfer wallet funds, and approve retailer top-up requests.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setShowCreate(true)}>
          <UserPlus size={16} />
          Onboard Retailer
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="grid-stats" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <StatCard label="Total Retailers" value={retailers.length} icon={<Users size={18} />} tone="purple" />
        <StatCard label="Active Retailers" value={activeCount} icon={<UserCheck size={18} />} tone="green" />
        <StatCard label="Inactive Retailers" value={inactiveCount} icon={<UserX size={18} />} tone="gold" />
      </div>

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
            My Retailers ({retailers.length})
          </button>
          <button
            type="button"
            className={`tab ${tab === 'requests' ? 'active' : ''}`}
            onClick={() => setTab('requests')}
          >
            Fund Requests
            {fundRequests.length > 0 ? (
              <span className="badge badge-magenta">{fundRequests.length}</span>
            ) : null}
          </button>
        </div>

        {tab === 'retailers' ? (
          <div style={{ position: 'relative', minWidth: 240 }}>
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
              placeholder="Search by shop, city or mobile…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.3rem' }}
            />
          </div>
        ) : null}
      </div>

      <section className="panel">
        {tab === 'retailers' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Retailer</th>
                  <th>City / Mobile</th>
                  <th>Available Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRetailers.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>
                      No retailers onboarded yet.
                    </td>
                  </tr>
                ) : (
                  filteredRetailers.map((r) => {
                    const initials = r.shopName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()
                    return (
                      <tr key={r.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div
                              className="topbar-avatar"
                              style={{ width: 32, height: 32, fontSize: '0.75rem' }}
                            >
                              {initials}
                            </div>
                            <strong>{r.shopName}</strong>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {r.shopCity || '—'} · {r.contactMobile || '—'}
                        </td>
                        <td><strong>{inr(r.availableBalance)}</strong></td>
                        <td><StatusBadge status={r.status} /></td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-gold btn-sm"
                              onClick={() => setTransferTarget(r)}
                            >
                              <Send size={13} />
                              Send Balance
                            </button>
                            <button
                              type="button"
                              className={r.status === 'ACTIVE' ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                              onClick={() => void handleToggleRetailer(r)}
                            >
                              {r.status === 'ACTIVE'
                                ? 'Suspend'
                                : r.status === 'LOCKED'
                                  ? 'Unlock Account'
                                  : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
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
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>No pending requests.</td>
                  </tr>
                ) : (
                  fundRequests.map((f) => (
                    <tr key={f.id}>
                      <td><strong>{inr(f.amount)}</strong></td>
                      <td>
                        <span className="badge badge-info">{f.paymentMode}</span>{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>{f.bankReference || '—'}</span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{f.remarks || '—'}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                        {new Date(f.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setApproveTarget(f)
                              setApproveTpin('')
                              setApproveOtp('')
                              setCreditOtpHint(null)
                            }}
                          >
                            <CheckCircle2 size={13} />
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => void handleReject(f.id)}
                          >
                            <XCircle size={13} />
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
        <Modal title="Onboard Retailer" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreateRetailer}>
            <div className="form-grid">
              <div className="form-field">
                <label>Shop Name</label>
                <input
                  className="input"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Owner Full Name</label>
                <input
                  className="input"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Mobile</label>
                <input
                  className="input"
                  required
                  type="tel"
                  inputMode="numeric"
                  minLength={10}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  placeholder="10-digit mobile"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
              <div className="form-field">
                <label>Login Username</label>
                <input
                  className="input"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Initial Password (min 8)</label>
                <input
                  className="input"
                  required
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>City</label>
                <input
                  className="input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <UserPlus size={15} />
                {saving ? 'Creating…' : 'Create Retailer'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {transferTarget ? (
        <Modal
          title={`Transfer to ${transferTarget.shopName}`}
          onClose={() => setTransferTarget(null)}
          maxWidth={430}
        >
          <form onSubmit={handleTransfer}>
            <div className="form-field">
              <label>Amount (₹)</label>
              <input
                className="input"
                type="number"
                min={1}
                step="0.01"
                required
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
              />
            </div>
            <div className="security-verify-box" style={{ marginTop: '0.8rem' }}>
              <div className="security-verify-header">
                <span className="security-verify-title">
                  <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
                  Transfer Authorization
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
                    value={transferTpin}
                    onChange={(e) => setTransferTpin(e.target.value)}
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
                  value={transferOtp}
                  onChange={(e) => setTransferOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setTransferTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={saving}>
                <Send size={15} />
                {saving ? 'Sending…' : 'Send Balance'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {approveTarget ? (
        <Modal
          title={`Approve Request: ${inr(approveTarget.amount)}`}
          onClose={() => setApproveTarget(null)}
          maxWidth={430}
        >
          <form onSubmit={handleApproveSubmit}>
            <div className="security-verify-box">
              <div className="security-verify-header">
                <span className="security-verify-title">
                  <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
                  Credit Authorization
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
                    value={approveTpin}
                    onChange={(e) => setApproveTpin(e.target.value)}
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
                  value={approveOtp}
                  onChange={(e) => setApproveOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setApproveTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <CheckCircle2 size={15} />
                {saving ? 'Approving…' : 'Approve & Transfer'}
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
            Share these one-time temporary credentials with the retailer over phone verification. The retailer
            will be forced to change both Password and T-PIN immediately after signing in.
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
