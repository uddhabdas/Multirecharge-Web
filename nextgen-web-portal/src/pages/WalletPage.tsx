import { useEffect, useState, type FormEvent } from 'react'
import {
  fetchLedger,
  fetchMyWallet,
  listFundRequests,
  submitFundRequest,
} from '../api/portal'
import type {
  FundRequestItem,
  LedgerEntryItem,
  WalletDto,
} from '../types/api'

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0)
}

export function WalletPage() {
  const [wallet, setWallet] = useState<WalletDto | null>(null)
  const [ledger, setLedger] = useState<LedgerEntryItem[]>([])
  const [requests, setRequests] = useState<FundRequestItem[]>([])
  const [tab, setTab] = useState<'ledger' | 'requests'>('ledger')

  const [amount, setAmount] = useState('')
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
      setLedger(ledPage.content)
      setRequests(frPage.content)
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
          <p>Immutable ledger entries and wallet load requests.</p>
        </div>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="grid-stats">
        <div className="stat">
          <div className="label">Available Balance</div>
          <div className="value">{wallet ? inr(wallet.availableBalance) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Total Balance</div>
          <div className="value">{wallet ? inr(wallet.balance) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Hold Amount</div>
          <div className="value">{wallet ? inr(wallet.holdAmount) : '—'}</div>
        </div>
        <div className="stat">
          <div className="label">Wallet Type</div>
          <div className="value" style={{ fontSize: '1.1rem' }}>{wallet?.walletType || '—'}</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <form className="panel" onSubmit={handleFundRequest}>
          <h2>Request Wallet Top-up</h2>
          <div className="form-grid">
            <div className="field">
              <label>Amount (₹)</label>
              <input
                required
                type="number"
                min={1}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Payment Mode</label>
              <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                <option value="UPI">UPI</option>
                <option value="IMPS">IMPS</option>
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
                <option value="CASH">CASH</option>
              </select>
            </div>
            <div className="field full">
              <label>UTR / Reference Number</label>
              <input
                value={bankReference}
                onChange={(e) => setBankReference(e.target.value)}
                placeholder="Bank UTR or UPI ref"
              />
            </div>
            <div className="field full">
              <label>Remarks</label>
              <input
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Optional note for distributor/admin"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Submitting…' : 'Submit Fund Request'}
          </button>
        </form>

        <section className="panel">
          <h2>Recent Fund Requests</h2>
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
                  <tr><td colSpan={4} className="muted">No fund requests yet.</td></tr>
                ) : (
                  requests.slice(0, 5).map((r) => (
                    <tr key={r.id}>
                      <td><strong>{inr(r.amount)}</strong></td>
                      <td>{r.paymentMode} · <span className="muted">{r.bankReference || '—'}</span></td>
                      <td>
                        <span
                          className={
                            r.status === 'APPROVED'
                              ? 'badge badge-ok'
                              : r.status === 'REJECTED'
                                ? 'badge badge-danger'
                                : 'badge badge-warn'
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="muted">{new Date(r.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'ledger' ? 'active' : ''}`}
          onClick={() => setTab('ledger')}
        >
          Passbook Ledger ({ledger.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          All Fund Requests ({requests.length})
        </button>
      </div>

      <section className="panel">
        {tab === 'ledger' ? (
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
                  <tr><td colSpan={7} className="muted">No ledger entries yet.</td></tr>
                ) : (
                  ledger.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <span className={e.entryType === 'CREDIT' ? 'badge badge-ok' : 'badge badge-warn'}>
                          {e.entryType}
                        </span>
                      </td>
                      <td><strong>{inr(e.amount)}</strong></td>
                      <td>{inr(e.balanceAfter)}</td>
                      <td className="muted">{e.grossAmount != null ? inr(e.grossAmount) : '—'}</td>
                      <td className="muted">{e.commissionAmount != null ? inr(e.commissionAmount) : '—'}</td>
                      <td>{e.entryNarration || e.referenceType || '—'}</td>
                      <td className="muted">{new Date(e.createdAt).toLocaleString()}</td>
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
                  <th>Mode</th>
                  <th>Bank Ref</th>
                  <th>Remarks</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{inr(r.amount)}</strong></td>
                    <td>{r.paymentMode}</td>
                    <td>{r.bankReference || '—'}</td>
                    <td className="muted">{r.remarks || '—'}</td>
                    <td>
                      <span
                        className={
                          r.status === 'APPROVED'
                            ? 'badge badge-ok'
                            : r.status === 'REJECTED'
                              ? 'badge badge-danger'
                              : 'badge badge-warn'
                        }
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="muted">{new Date(r.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
