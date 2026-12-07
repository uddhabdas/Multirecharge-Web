import { useState, type FormEvent } from 'react'
import { initiateTransaction, previewCommission } from '../api/portal'
import type { CommissionPreview, TransactionItem } from '../types/api'

type ServiceTab = 'MOBILE' | 'DTH' | 'BBPS' | 'DMT'

const MOBILE_OPERATORS = ['JIO', 'AIRTEL', 'VI', 'BSNL']
const DTH_OPERATORS = ['TATA_PLAY', 'AIRTEL_DTH', 'DISH_TV', 'D2H', 'SUN_DIRECT']
const BBPS_TYPES = [
  { label: 'Electricity Bill', value: 'BBPS_ELECTRICITY' },
  { label: 'Water Bill', value: 'BBPS_WATER' },
  { label: 'Gas Bill', value: 'BBPS_GAS' },
  { label: 'Broadband / Internet', value: 'BBPS_INTERNET' },
]

function inr(v?: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0)
}

export function ServicesPage() {
  const [tab, setTab] = useState<ServiceTab>('MOBILE')
  const [operatorId, setOperatorId] = useState('JIO')
  const [bbpsType, setBbpsType] = useState('BBPS_ELECTRICITY')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [customerMobile, setCustomerMobile] = useState('')
  const [ifsc, setIfsc] = useState('')
  const [amount, setAmount] = useState('')

  const [preview, setPreview] = useState<CommissionPreview | null>(null)
  const [receipt, setReceipt] = useState<TransactionItem | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function switchTab(next: ServiceTab) {
    setTab(next)
    setPreview(null)
    setError(null)
    if (next === 'MOBILE') setOperatorId('JIO')
    else if (next === 'DTH') setOperatorId('TATA_PLAY')
    else if (next === 'BBPS') setOperatorId('BESCOM')
    else setOperatorId('IMPS')
  }

  function currentTxnType() {
    if (tab === 'MOBILE') return 'RECHARGE_MOBILE'
    if (tab === 'DTH') return 'RECHARGE_DTH'
    if (tab === 'BBPS') return bbpsType
    return 'DMT_DOMESTIC'
  }

  async function handlePreview() {
    const num = Number(amount)
    if (!num || num <= 0) {
      setError('Enter a valid amount first')
      return
    }
    setError(null)
    try {
      const p = await previewCommission(currentTxnType(), num)
      setPreview(p)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Preview failed')
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const num = Number(amount)
    if (!num || num <= 0) return
    setLoading(true)
    setError(null)
    try {
      const tx = await initiateTransaction({
        transactionType: currentTxnType(),
        operatorId,
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim() || undefined,
        amount: num,
        customerMobile: (customerMobile || accountNumber).trim(),
        metadata: tab === 'DMT' && ifsc ? { ifsc: ifsc.trim().toUpperCase() } : undefined,
      })
      setReceipt(tx)
      setPreview(null)
      setAccountNumber('')
      setAmount('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transaction failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Recharge &amp; Bill Pay</h1>
          <p>Instant commission preview with single-wallet hold-to-net-debit protection.</p>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'MOBILE' ? 'active' : ''}`} onClick={() => switchTab('MOBILE')}>
          Mobile Recharge
        </button>
        <button type="button" className={`tab-btn ${tab === 'DTH' ? 'active' : ''}`} onClick={() => switchTab('DTH')}>
          DTH Recharge
        </button>
        <button type="button" className={`tab-btn ${tab === 'BBPS' ? 'active' : ''}`} onClick={() => switchTab('BBPS')}>
          BBPS Bill Pay
        </button>
        <button type="button" className={`tab-btn ${tab === 'DMT' ? 'active' : ''}`} onClick={() => switchTab('DMT')}>
          Money Transfer (DMT)
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="grid-2">
        <form className="panel" onSubmit={handleSubmit}>
          <h2>
            {tab === 'MOBILE'
              ? 'Prepaid Mobile Recharge'
              : tab === 'DTH'
                ? 'DTH Recharge'
                : tab === 'BBPS'
                  ? 'Utility Bill Payment (BBPS)'
                  : 'Domestic Money Transfer'}
          </h2>

          {tab === 'MOBILE' ? (
            <div className="chip-grid">
              {MOBILE_OPERATORS.map((op) => (
                <button
                  key={op}
                  type="button"
                  className={`chip ${operatorId === op ? 'active' : ''}`}
                  onClick={() => setOperatorId(op)}
                >
                  {op}
                </button>
              ))}
            </div>
          ) : null}

          {tab === 'DTH' ? (
            <div className="chip-grid">
              {DTH_OPERATORS.map((op) => (
                <button
                  key={op}
                  type="button"
                  className={`chip ${operatorId === op ? 'active' : ''}`}
                  onClick={() => setOperatorId(op)}
                >
                  {op.replace('_', ' ')}
                </button>
              ))}
            </div>
          ) : null}

          {tab === 'BBPS' ? (
            <div className="form-grid">
              <div className="field">
                <label>Category</label>
                <select value={bbpsType} onChange={(e) => setBbpsType(e.target.value)}>
                  {BBPS_TYPES.map((b) => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Biller / Board Name</label>
                <input
                  required
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  placeholder="e.g. JVVNL / BESCOM"
                />
              </div>
            </div>
          ) : null}

          {tab === 'DMT' ? (
            <div className="form-grid">
              <div className="field">
                <label>Beneficiary Name</label>
                <input
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Account holder name"
                />
              </div>
              <div className="field">
                <label>IFSC Code</label>
                <input
                  required
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value)}
                  placeholder="SBIN0001234"
                />
              </div>
            </div>
          ) : null}

          <div className="field">
            <label>
              {tab === 'MOBILE'
                ? 'Mobile Number'
                : tab === 'DTH'
                  ? 'Subscriber / VC Number'
                  : tab === 'BBPS'
                    ? 'Consumer / K Number'
                    : 'Bank Account Number'}
            </label>
            <input
              required
              minLength={6}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder={tab === 'MOBILE' ? '10-digit mobile' : 'Enter account number'}
            />
          </div>

          {tab !== 'MOBILE' ? (
            <div className="field">
              <label>Customer Mobile (for SMS receipt)</label>
              <input
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value)}
                placeholder="Optional 10-digit mobile"
              />
            </div>
          ) : null}

          <div className="field">
            <label>Amount (₹)</label>
            <input
              required
              type="number"
              min={1}
              step="0.01"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                setPreview(null)
              }}
              placeholder="Enter amount"
            />
          </div>

          {tab === 'MOBILE' ? (
            <div className="chip-grid">
              {[199, 239, 299, 479, 666, 859].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setAmount(String(amt))
                    setPreview(null)
                  }}
                >
                  ₹{amt}
                </button>
              ))}
            </div>
          ) : null}

          <div className="actions-row">
            <button type="button" className="btn btn-ghost" onClick={() => void handlePreview()}>
              Preview Commission
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Processing…' : 'Submit Transaction'}
            </button>
          </div>
        </form>

        <div className="stack">
          <section className="panel">
            <h2>Commission &amp; Net Deduction</h2>
            {preview ? (
              <div className="preview-card">
                <div className="kv-row"><span>Request Amount</span><strong>{inr(preview.requestAmount)}</strong></div>
                <div className="kv-row"><span>Commission ({preview.commissionRate}%)</span><strong>+{inr(preview.commissionAmount)}</strong></div>
                <div className="kv-row"><span>Net Wallet Debit</span><strong>{inr(preview.deductedAmount)}</strong></div>
                <div className="muted" style={{ fontSize: '0.82rem', marginTop: 8 }}>{preview.description}</div>
              </div>
            ) : (
              <p className="muted">
                Enter an amount and click <strong>Preview Commission</strong> to verify exact net deduction before submitting.
              </p>
            )}
          </section>

          <section className="panel">
            <h2>Accounting Safety</h2>
            <p className="muted" style={{ margin: 0 }}>
              On submission, gross amount is held first. On <strong>SUCCESS</strong>, only net amount
              (Request − Commission) is debited. On <strong>FAILED</strong>, the full hold is released automatically.
            </p>
          </section>
        </div>
      </div>

      {receipt ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Transaction Receipt</h2>
              <span
                className={
                  receipt.status === 'SUCCESS'
                    ? 'badge badge-ok'
                    : receipt.status === 'FAILED'
                      ? 'badge badge-danger'
                      : 'badge badge-warn'
                }
              >
                {receipt.status}
              </span>
            </div>
            <div className="kv-row"><span>Transaction ID</span><strong>{receipt.transactionIdDisplay}</strong></div>
            <div className="kv-row"><span>Service</span><strong>{receipt.transactionType}</strong></div>
            <div className="kv-row"><span>Operator</span><strong>{receipt.operatorId || '—'}</strong></div>
            <div className="kv-row"><span>Account</span><strong>{receipt.accountNumber}</strong></div>
            <div className="kv-row"><span>Request Amount</span><strong>{inr(receipt.requestAmount)}</strong></div>
            <div className="kv-row"><span>Commission</span><strong>{inr(receipt.realizedCommissionAmount ?? receipt.quotedCommissionAmount)}</strong></div>
            <div className="kv-row"><span>Net Deducted</span><strong>{inr(receipt.finalDeductedAmount ?? receipt.quotedDeductedAmount)}</strong></div>
            <div className="kv-row"><span>Provider Ref</span><strong>{receipt.providerTransactionId || '—'}</strong></div>
            <div className="kv-row"><span>Time</span><strong>{new Date(receipt.createdAt).toLocaleString()}</strong></div>
            <div className="modal-actions no-print">
              <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Print</button>
              <button type="button" className="btn btn-primary" onClick={() => setReceipt(null)}>Done</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
