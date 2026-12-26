import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, Lock, Plus, Wallet } from 'lucide-react'
import {
  fetchLedger,
  fetchMyWallet,
  listFundRequests,
  submitFundRequest,
} from '../api/portal'
import { useBranding } from '../auth/BrandingContext'
import { inr, splitInr, StatCard, StatusBadge } from '../components'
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
      setError(e instanceof Error ? e.message : 'Could not load your wallet.')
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
      setNotice('Top-up request sent. Your balance updates as soon as it is approved.')
      setAmount('')
      setBankReference('')
      setRemarks('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the top-up request.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Wallet &amp; Passbook</h1>
          <p>Add money, track every rupee in your passbook, and follow your top-up requests.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {/* Neo-Fintech Radiant Gold Wallet Hero Card */}
      <div className="neo-hero-card" style={{ marginBottom: '1.1rem' }}>
        <div className="neo-hero-top">
          <span className="neo-hero-label">
            <Wallet size={15} />
            Available balance
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              className="neo-eye-btn"
              onClick={() => setHideBalance((v) => !v)}
              aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
            >
              {hideBalance ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button
              type="button"
              className="btn btn-obsidian btn-sm"
              style={{ borderRadius: 999 }}
              onClick={() => setTab('topup')}
            >
              <Plus size={14} />
              Add Money
            </button>
          </div>
        </div>

        <div className="neo-balance-split">
          {hideBalance ? (
            '₹ ••,•••.••'
          ) : wallet ? (
            <>
              {splitInr(wallet.availableBalance).whole}
              <span className="cents">{splitInr(wallet.availableBalance).decimals}</span>
            </>
          ) : (
            '—'
          )}
        </div>

        <div className="neo-hero-meta">
          <span>Total: {hideBalance ? '••••' : wallet ? inr(wallet.balance) : '—'}</span>
          <span>On hold: {hideBalance ? '••••' : wallet ? inr(wallet.holdAmount) : '—'}</span>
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
          Add Money
        </button>
        <button
          type="button"
          className={`tab ${tab === 'ledger' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setTab('ledger')}
        >
          Passbook
        </button>
        <button
          type="button"
          className={`tab ${tab === 'requests' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setTab('requests')}
        >
          My Requests
        </button>
      </div>

      {tab === 'topup' ? (
        <div className="grid-2">
          <form className="panel" onSubmit={handleFundRequest}>
            <div className="info-box" style={{ marginBottom: '0.9rem' }}>
              <Wallet size={16} style={{ flexShrink: 0 }} />
              <span>Pay your distributor or admin by UPI or bank transfer, then enter the amount and UTR here.</span>
            </div>
            <div className="form-field" style={{ marginBottom: '0.85rem' }}>
              <label>Amount to add</label>
              <input
                className="input input-xl"
                required
                type="number"
                inputMode="decimal"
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
                <label>Paid via</label>
                <select
                  className="select"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="UPI">UPI</option>
                  <option value="IMPS">IMPS</option>
                  <option value="NEFT">NEFT</option>
                  <option value="RTGS">RTGS</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>
              <div className="form-field">
                <label>UTR / reference no.</label>
                <input
                  className="input"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  placeholder="12-digit UTR from your bank or UPI app"
                />
              </div>
            </div>

            <div className="form-field" style={{ marginBottom: '1.1rem' }}>
              <label>Note (optional)</label>
              <input
                className="input"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Wallet top-up for business"
              />
            </div>

            <button type="submit" className="btn btn-obsidian btn-lg btn-block" disabled={saving || tenantPaused}>
              {saving ? 'Sending…' : tenantPaused ? 'Top-ups paused — contact your admin' : 'Send top-up request'}
            </button>
          </form>

          <section className="panel">
            <div className="panel-header">
              <h2>Recent requests</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('requests')}>
                View all
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Amount</th>
                    <th>Paid via / UTR</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>No top-up requests yet.</td>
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
              label="Available balance"
              value={wallet ? inr(wallet.availableBalance) : '—'}
              icon={<Wallet size={18} />}
              tone="ink"
            />
            <StatCard
              label="Total balance"
              value={wallet ? inr(wallet.balance) : '—'}
              icon={<ArrowDownLeft size={18} />}
              tone="green"
            />
            <StatCard
              label="On hold (in-progress payments)"
              value={wallet ? inr(wallet.holdAmount) : '—'}
              icon={<Lock size={18} />}
              tone="gold"
            />
            <StatCard
              label="Account type"
              value={wallet?.walletType ? wallet.walletType.charAt(0) + wallet.walletType.slice(1).toLowerCase().replace(/_/g, ' ') : '—'}
              icon={<ArrowUpRight size={18} />}
              tone="gold"
            />
          </div>

          <section className="panel">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Balance after</th>
                    <th>Gross</th>
                    <th>Earned</th>
                    <th>Details</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ color: 'var(--text-secondary)' }}>No passbook entries yet.</td>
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
                  <th>Paid via</th>
                  <th>UTR / reference</th>
                  <th>Note</th>
                  <th>Status</th>
                  <th>Requested on</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No top-up requests yet.</td>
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
