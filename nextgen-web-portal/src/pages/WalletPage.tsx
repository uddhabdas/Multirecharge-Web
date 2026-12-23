import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, Lock, Plus, Wallet } from 'lucide-react'
import {
  fetchLedger,
  fetchMyWallet,
  listFundRequests,
  submitFundRequest,
} from '../api/portal'
import { useBranding } from '../auth/BrandingContext'
import { inr, StatCard, StatusBadge } from '../components'
import type {
  FundRequestItem,
  LedgerEntryItem,
  WalletDto,
} from '../types/api'

const QUICK_TOPUP = ['1000', '5000', '10000', '25000']

export function WalletPage() {
  const { branding } = useBranding()
  const tenantPaused = branding.transactionsEnabled === false
  const [wallet, setWallet] = useState<WalletDto | null>(null)
  const [ledger, setLedger] = useState<LedgerEntryItem[]>([])
  const [requests, setRequests] = useState<FundRequestItem[]>([])
  const [tab, setTab] = useState<'topup' | 'ledger' | 'requests'>('topup')
  const [hideBalance, setHideBalance] = useState(false)

  const [amount, setAmount] = useState('10000')
  const [paymentMode, setPaymentMode] = useState('UPI')
  const [bankReference, setBankReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    setError(null)
    try {
      const w = await fetchMyWallet()
      setWallet(w)
      const [ledPage, frPage] = await Promise.all([
        fetchLedger(w.walletId),
        listFundRequests(),
      ])
      setLedger(Array.isArray(ledPage?.content) ? ledPage.content : [])
      setRequests(Array.isArray(frPage?.content) ? frPage.content : [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load wallet')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleFundRequest(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      await submitFundRequest({
        amount: Number(amount),
        paymentMode,
        bankReference: bankReference.trim() || undefined,
        remarks: remarks.trim() || undefined,
      })
      setNotice('Fund request submitted for approval.')
      setAmount('')
      setBankReference('')
      setRemarks('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fund request failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Wallet &amp; Passbook</h1>
          <p>Manage wallet, top-up and view ledger.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {/* Purple Wallet Hero Card */}
      <div className="wallet-hero" style={{ marginBottom: '1rem' }}>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '0.84rem', opacity: 0.9 }}>Wallet Balance</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="wallet-hero-amount">
              {hideBalance ? '₹ ••••••' : wallet ? inr(wallet.availableBalance) : '—'}
            </div>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: 'none',
                color: '#fff',
                borderRadius: 999,
                width: 28,
                height: 28,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {hideBalance ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <div style={{ fontSize: '0.8rem', opacity: 0.88 }}>
            Available for transactions · Ledger: {wallet ? inr(wallet.balance) : '—'} · Hold:{' '}
            {wallet ? inr(wallet.holdAmount) : '—'}
          </div>
        </div>
        <div className="wallet-hero-actions">
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setTab('topup')}
          >
            <Plus size={16} />
            Add Money
          </button>
        </div>
      </div>

      {/* Full-width Segmented Tab Bar directly below Wallet Card */}
      <div
        className="tabs"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          width: '100%',
          marginBottom: '1.1rem',
        }}
      >
        <button
          type="button"
          className={`tab ${tab === 'topup' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setTab('topup')}
        >
          Top-up Request
        </button>
        <button
          type="button"
          className={`tab ${tab === 'ledger' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setTab('ledger')}
        >
          Wallet Ledger ({ledger.length})
        </button>
        <button
          type="button"
          className={`tab ${tab === 'requests' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setTab('requests')}
        >
          Fund Requests ({requests.length})
        </button>
      </div>

      {tab === 'topup' ? (
        <div className="grid-2">
          <form className="panel" onSubmit={handleFundRequest}>
            <div className="form-field" style={{ marginBottom: '0.85rem' }}>
              <label>Request Amount (₹)</label>
              <input
                className="input"
                required
                type="number"
                min={1}
                step="0.01"
                placeholder="10000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="amount-chips" style={{ marginBottom: '1rem' }}>
              {QUICK_TOPUP.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`amount-chip ${amount === amt ? 'active' : ''}`}
                  onClick={() => setAmount(amt)}
                >
                  ₹{Number(amt).toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <div className="form-grid" style={{ marginBottom: '0.9rem' }}>
              <div className="form-field">
                <label>Payment Mode</label>
                <select
                  className="select"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="UPI">UPI</option>
                  <option value="IMPS">IMPS</option>
                  <option value="NEFT">NEFT</option>
                  <option value="RTGS">RTGS</option>
                  <option value="CASH">CASH</option>
                </select>
              </div>
              <div className="form-field">
                <label>UTR / Reference Number</label>
                <input
                  className="input"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  placeholder="Bank UTR or UPI ref"
                />
              </div>
            </div>

            <div className="form-field" style={{ marginBottom: '1.1rem' }}>
              <label>Remarks (Optional)</label>
              <input
                className="input"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Wallet top-up for business"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving || tenantPaused} style={{ width: '100%', height: 44 }}>
              {saving ? 'Submitting…' : tenantPaused ? 'Wallet Top-up Paused — Contact Admin' : 'Submit Fund Request'}
            </button>
          </form>

          <section className="panel">
            <div className="panel-header">
              <h2>Recent Fund Requests</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('requests')}>
                View all
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Amount</th>
                    <th>Mode / UTR</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>No fund requests yet.</td>
                    </tr>
                  ) : (
                    requests.slice(0, 5).map((r) => (
                      <tr key={r.id}>
                        <td><strong>{inr(r.amount)}</strong></td>
                        <td>
                          <span className="badge badge-info">{r.paymentMode}</span>{' '}
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                            {r.bankReference || '—'}
                          </span>
                        </td>
                        <td><StatusBadge status={r.status} /></td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : tab === 'ledger' ? (
        <div>
          <div className="grid-stats">
            <StatCard
              label="Available Balance"
              value={wallet ? inr(wallet.availableBalance) : '—'}
              icon={<Wallet size={18} />}
              tone="purple"
            />
            <StatCard
              label="Total Ledger Balance"
              value={wallet ? inr(wallet.balance) : '—'}
              icon={<ArrowDownLeft size={18} />}
              tone="green"
            />
            <StatCard
              label="Hold Amount"
              value={wallet ? inr(wallet.holdAmount) : '—'}
              icon={<Lock size={18} />}
              tone="gold"
            />
            <StatCard
              label="Wallet Type"
              value={wallet?.walletType || '—'}
              icon={<ArrowUpRight size={18} />}
              tone="magenta"
            />
          </div>

          <section className="panel">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Balance After</th>
                    <th>Gross</th>
                    <th>Commission</th>
                    <th>Narration</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>No ledger entries yet.</td>
                    </tr>
                  ) : (
                    ledger.map((e) => (
                      <tr key={e.id}>
                        <td><StatusBadge status={e.entryType} /></td>
                        <td><strong>{inr(e.amount)}</strong></td>
                        <td>{inr(e.balanceAfter)}</td>
                        <td>{e.grossAmount != null ? inr(e.grossAmount) : '—'}</td>
                        <td style={{ color: 'var(--success)' }}>
                          {e.commissionAmount != null ? inr(e.commissionAmount) : '—'}
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {e.entryNarration || e.referenceType || '—'}
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                          {new Date(e.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Amount</th>
                  <th>Mode</th>
                  <th>Bank Ref</th>
                  <th>Remarks</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No fund requests yet.</td>
                  </tr>
                ) : (
                  requests.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{inr(r.amount)}</strong></td>
                      <td><span className="badge badge-info">{r.paymentMode}</span></td>
                      <td>{r.bankReference || '—'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{r.remarks || '—'}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
