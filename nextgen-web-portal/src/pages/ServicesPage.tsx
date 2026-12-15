import { useEffect, useState, type FormEvent } from 'react'
import {
  detectOperator,
  fetchBill,
  fetchPlans,
  fetchTpinStatus,
  initiateTransaction,
  previewCommission,
  sendOtp,
} from '../api/portal'
import { ApiError } from '../api/client'
import type {
  BillFetchResult,
  CommissionPreview,
  RechargePlan,
  TransactionItem,
} from '../types/api'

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

  const [detectedCircle, setDetectedCircle] = useState('')
  const [plans, setPlans] = useState<RechargePlan[]>([])
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [billInfo, setBillInfo] = useState<BillFetchResult | null>(null)
  const [fetchingBill, setFetchingBill] = useState(false)

  const [hasTpin, setHasTpin] = useState(false)
  const [tpin, setTpin] = useState('')
  const [otpRequired, setOtpRequired] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpHint, setOtpHint] = useState<string | null>(null)

  useEffect(() => {
    void fetchTpinStatus()
      .then((s) => setHasTpin(s.hasTpin))
      .catch(() => setHasTpin(false))
  }, [])

  function switchTab(next: ServiceTab) {
    setTab(next)
    setPreview(null)
    setPlans([])
    setBillInfo(null)
    setDetectedCircle('')
    setOtpRequired(false)
    setOtp('')
    setOtpHint(null)
    setError(null)
    if (next === 'MOBILE') setOperatorId('JIO')
    else if (next === 'DTH') setOperatorId('TATA_PLAY')
    else if (next === 'BBPS') setOperatorId('BESCOM')
    else setOperatorId('IMPS')
  }

  async function handleDetectOperator(numOverride?: string) {
    const mobile = (numOverride ?? accountNumber).replace(/\D/g, '')
    if (mobile.length < 10) {
      setError('Enter a 10-digit mobile number to detect operator')
      return
    }
    setError(null)
    try {
      const res = await detectOperator(mobile.slice(-10))
      setOperatorId(res.operatorId)
      setDetectedCircle(res.circle)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operator detect failed')
    }
  }

  async function handleBrowsePlans() {
    setLoadingPlans(true)
    setError(null)
    try {
      const res = await fetchPlans(operatorId, detectedCircle || 'ALL', currentTxnType())
      setPlans(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load plans')
    } finally {
      setLoadingPlans(false)
    }
  }

  async function handleFetchBill() {
    if (!accountNumber.trim()) {
      setError('Enter Consumer / K Number first')
      return
    }
    setFetchingBill(true)
    setError(null)
    try {
      const res = await fetchBill({
        operatorId,
        accountNumber: accountNumber.trim(),
        transactionType: bbpsType,
      })
      setBillInfo(res)
      if (res.billFound && res.billAmount) {
        setAmount(String(res.billAmount))
        setAccountName(res.customerName || '')
        setPreview(null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bill fetch failed')
    } finally {
      setFetchingBill(false)
    }
  }

  async function handleSendOtp() {
    setError(null)
    try {
      const res = await sendOtp('TRANSACTION', 'SMS')
      setOtpHint(
        res.devOtp
          ? `OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget}. Valid for ${Math.round(res.expiresInSeconds / 60)} min.`,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send OTP')
    }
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
        tpin: hasTpin && tpin.trim() ? tpin.trim() : undefined,
        otp: otp.trim() || undefined,
        metadata: tab === 'DMT' && ifsc ? { ifsc: ifsc.trim().toUpperCase() } : undefined,
      })
      setReceipt(tx)
      setPreview(null)
      setBillInfo(null)
      setAccountNumber('')
      setAmount('')
      setTpin('')
      setOtp('')
      setOtpRequired(false)
      setOtpHint(null)
    } catch (e) {
      if (e instanceof ApiError && e.errorCode === 'OTP_REQUIRED') {
        setOtpRequired(true)
        setError('OTP verification required for this transaction. Click "Send OTP" below.')
      } else {
        setError(e instanceof Error ? e.message : 'Transaction failed')
      }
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
                ? `Mobile Number${detectedCircle ? ` · ${detectedCircle}` : ''}`
                : tab === 'DTH'
                  ? 'Subscriber / VC Number'
                  : tab === 'BBPS'
                    ? 'Consumer / K Number'
                    : 'Bank Account Number'}
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                required
                minLength={6}
                value={accountNumber}
                onChange={(e) => {
                  const val = e.target.value
                  setAccountNumber(val)
                  setBillInfo(null)
                  if (tab === 'MOBILE' && val.replace(/\D/g, '').length === 10) {
                    void handleDetectOperator(val)
                  }
                }}
                placeholder={tab === 'MOBILE' ? '10-digit mobile' : 'Enter account number'}
              />
              {tab === 'MOBILE' ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void handleDetectOperator()}
                >
                  Detect
                </button>
              ) : null}
              {tab === 'BBPS' ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={fetchingBill}
                  onClick={() => void handleFetchBill()}
                >
                  {fetchingBill ? 'Fetching…' : 'Fetch Bill'}
                </button>
              ) : null}
            </div>
          </div>

          {billInfo ? (
            <div className="preview-card" style={{ marginBottom: '0.9rem' }}>
              <div className="kv-row"><span>Customer</span><strong>{billInfo.customerName || '—'}</strong></div>
              <div className="kv-row"><span>Bill #</span><strong>{billInfo.billNumber || '—'}</strong></div>
              <div className="kv-row"><span>Due Date</span><strong>{billInfo.dueDate || '—'}</strong></div>
              <div className="kv-row"><span>Bill Amount</span><strong>{inr(billInfo.billAmount)}</strong></div>
            </div>
          ) : null}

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

          {tab === 'MOBILE' || tab === 'DTH' ? (
            <div className="actions-row" style={{ marginBottom: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={loadingPlans}
                onClick={() => void handleBrowsePlans()}
              >
                {loadingPlans ? 'Loading Plans…' : `Browse ${operatorId} Plans`}
              </button>
            </div>
          ) : null}

          {hasTpin ? (
            <div className="field">
              <label>Transaction PIN (T-PIN)</label>
              <input
                required
                type="password"
                inputMode="numeric"
                minLength={4}
                maxLength={6}
                value={tpin}
                onChange={(e) => setTpin(e.target.value)}
                placeholder="4-6 digit T-PIN"
              />
            </div>
          ) : null}

          {otpRequired ? (
            <div className="preview-card" style={{ marginBottom: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>OTP Verification Required</strong>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleSendOtp()}>
                  Send OTP
                </button>
              </div>
              {otpHint ? <div className="muted" style={{ fontSize: '0.82rem', marginBottom: 8 }}>{otpHint}</div> : null}
              <input
                required
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
              />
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
          {plans.length > 0 ? (
            <section className="panel">
              <h2>{operatorId} Plans</h2>
              <div className="stack" style={{ maxHeight: 280, overflowY: 'auto' }}>
                {plans.map((p) => (
                  <button
                    key={p.planId}
                    type="button"
                    className="btn btn-ghost"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      textAlign: 'left',
                      padding: '0.6rem 0.75rem',
                    }}
                    onClick={() => {
                      setAmount(String(p.amount))
                      setPreview(null)
                    }}
                  >
                    <div>
                      <strong>₹{p.amount}</strong> · <span>{p.validity}</span> ·{' '}
                      <span className="muted">{p.dataBenefit}</span>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>{p.description}</div>
                    </div>
                    <span className="badge badge-info">{p.category}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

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
