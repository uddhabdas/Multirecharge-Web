import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Printer,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tv,
  Zap,
} from 'lucide-react'
import { initiateTransaction, previewCommission } from '../api/portal'
import { useBranding } from '../auth/BrandingContext'
import { inr, Modal, NextGenLogo, StatusBadge } from '../components'
import type { CommissionPreview, TransactionItem } from '../types/api'

type ServiceTab = 'MOBILE' | 'DTH' | 'BBPS' | 'DMT'

const MOBILE_OPERATORS = [
  { id: 'JIO', label: 'Jio', color: '#1D4ED8' },
  { id: 'AIRTEL', label: 'Airtel', color: '#DC2626' },
  { id: 'VI', label: 'Vi', color: '#D97706' },
  { id: 'BSNL', label: 'BSNL', color: '#059669' },
]

const DTH_OPERATORS = ['TATA_PLAY', 'AIRTEL_DTH', 'DISH_TV', 'D2H', 'SUN_DIRECT']

const BBPS_TYPES = [
  { label: 'Electricity Bill', value: 'BBPS_ELECTRICITY' },
  { label: 'Water Bill', value: 'BBPS_WATER' },
  { label: 'Gas Bill', value: 'BBPS_GAS' },
  { label: 'Broadband / Internet', value: 'BBPS_INTERNET' },
]

const QUICK_AMOUNTS = ['199', '299', '349', '499', '666', '859']

const POPULAR_PLANS = [
  { amount: '199', desc: '1.5 GB/day · 28 Days', featured: false },
  { amount: '299', desc: '2 GB/day · 28 Days · Popular', featured: true },
  { amount: '349', desc: '2.5 GB/day · 28 Days', featured: false },
  { amount: '666', desc: '1.5 GB/day · 84 Days · Value', featured: true },
]

export function ServicesPage() {
  const [searchParams] = useSearchParams()
  const { branding } = useBranding()

  const initialTab = (searchParams.get('tab') as ServiceTab) || 'MOBILE'
  const [tab, setTab] = useState<ServiceTab>(
    ['MOBILE', 'DTH', 'BBPS', 'DMT'].includes(initialTab) ? initialTab : 'MOBILE'
  )
  const [operatorId, setOperatorId] = useState(
    initialTab === 'DTH' ? 'TATA_PLAY' : initialTab === 'BBPS' ? 'BESCOM' : initialTab === 'DMT' ? 'IMPS' : 'JIO'
  )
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

  function currentTxnType() {
    if (tab === 'MOBILE') return 'RECHARGE_MOBILE'
    if (tab === 'DTH') return 'RECHARGE_DTH'
    if (tab === 'BBPS') return bbpsType
    return 'DMT_DOMESTIC'
  }

  function switchTab(next: ServiceTab) {
    setTab(next)
    setPreview(null)
    setError(null)
    if (next === 'MOBILE') setOperatorId('JIO')
    else if (next === 'DTH') setOperatorId('TATA_PLAY')
    else if (next === 'BBPS') setOperatorId('BESCOM')
    else setOperatorId('IMPS')
  }

  useEffect(() => {
    const num = Number(amount)
    if (!num || num <= 0) {
      setPreview(null)
      return
    }
    const timer = setTimeout(() => {
      previewCommission(currentTxnType(), num)
        .then(setPreview)
        .catch(() => undefined)
    }, 300)
    return () => clearTimeout(timer)
  }, [amount, tab, bbpsType])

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

  async function handleShareReceipt(tx: TransactionItem) {
    const text = `${branding.brandName} Receipt\nTxn ID: ${tx.transactionIdDisplay}\nService: ${tx.transactionType}\nAccount: ${tx.accountNumber || '—'}\nAmount: ${inr(tx.requestAmount)}\nStatus: ${tx.status}`
    if (navigator.share) {
      try {
        await navigator.share({ title: `${branding.brandName} Receipt`, text })
      } catch {
        // user cancelled share
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Recharge &amp; Bill Pay</h1>
          <p>All-in-one Mobile, DTH, BBPS, and Domestic Money Transfer with instant commission preview.</p>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: '1.15rem' }}>
        <button
          type="button"
          className={`tab ${tab === 'MOBILE' ? 'active' : ''}`}
          onClick={() => switchTab('MOBILE')}
        >
          <Smartphone size={15} />
          Mobile
        </button>
        <button
          type="button"
          className={`tab ${tab === 'DTH' ? 'active' : ''}`}
          onClick={() => switchTab('DTH')}
        >
          <Tv size={15} />
          DTH
        </button>
        <button
          type="button"
          className={`tab ${tab === 'BBPS' ? 'active' : ''}`}
          onClick={() => switchTab('BBPS')}
        >
          <Zap size={15} />
          BBPS
        </button>
        <button
          type="button"
          className={`tab ${tab === 'DMT' ? 'active' : ''}`}
          onClick={() => switchTab('DMT')}
        >
          <Send size={15} />
          DMT
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}

      <div className="grid-services">
        <form className="panel" onSubmit={handleSubmit}>
          <div className="panel-header">
            <h2>
              {tab === 'MOBILE'
                ? 'Prepaid Mobile Recharge'
                : tab === 'DTH'
                  ? 'DTH Recharge'
                  : tab === 'BBPS'
                    ? 'Utility Bill Payment (BBPS)'
                    : 'Domestic Money Transfer'}
            </h2>
          </div>

          <div className="form-field" style={{ marginBottom: '1rem' }}>
            <label>
              {tab === 'MOBILE'
                ? 'Mobile Number'
                : tab === 'DTH'
                  ? 'Subscriber / VC Number'
                  : tab === 'BBPS'
                    ? 'Consumer / Account Number'
                    : 'Bank Account Number'}
            </label>
            <input
              className="input"
              required
              type={tab === 'MOBILE' ? 'tel' : 'text'}
              inputMode={tab === 'MOBILE' ? 'numeric' : undefined}
              minLength={tab === 'MOBILE' ? 10 : 6}
              maxLength={tab === 'MOBILE' ? 10 : undefined}
              pattern={tab === 'MOBILE' ? '[0-9]{10}' : undefined}
              placeholder={tab === 'MOBILE' ? '10-digit mobile number' : 'Enter account / subscriber ID'}
              value={accountNumber}
              onChange={(e) =>
                setAccountNumber(
                  tab === 'MOBILE' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value
                )
              }
            />
          </div>

          {tab === 'MOBILE' ? (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                Select Operator
              </label>
              <div className="operator-grid">
                {MOBILE_OPERATORS.map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    className={`operator-card ${operatorId === op.id ? 'active' : ''}`}
                    onClick={() => setOperatorId(op.id)}
                  >
                    <span className="operator-badge" style={{ background: op.color }}>
                      {op.label}
                    </span>
                    <span>{op.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {tab === 'DTH' ? (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                Select DTH Operator
              </label>
              <div className="amount-chips">
                {DTH_OPERATORS.map((op) => (
                  <button
                    key={op}
                    type="button"
                    className={`amount-chip ${operatorId === op ? 'active' : ''}`}
                    onClick={() => setOperatorId(op)}
                  >
                    {op.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {tab === 'BBPS' ? (
            <div className="form-grid" style={{ marginBottom: '1rem' }}>
              <div className="form-field">
                <label>Category</label>
                <select
                  className="select"
                  value={bbpsType}
                  onChange={(e) => setBbpsType(e.target.value)}
                >
                  {BBPS_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Biller / Board Name</label>
                <input
                  className="input"
                  required
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {tab === 'DMT' ? (
            <div className="form-grid" style={{ marginBottom: '1rem' }}>
              <div className="form-field">
                <label>Beneficiary Name</label>
                <input
                  className="input"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>IFSC Code</label>
                <input
                  className="input"
                  required
                  placeholder="SBIN0001234"
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {tab !== 'MOBILE' ? (
            <div className="form-field" style={{ marginBottom: '1rem' }}>
              <label>Customer Mobile (for SMS receipt)</label>
              <input
                className="input"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                placeholder="Optional 10-digit mobile"
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </div>
          ) : null}

          <div className="form-field" style={{ marginBottom: '0.85rem' }}>
            <label>Amount (₹)</label>
            <input
              className="input"
              type="number"
              min={1}
              step="0.01"
              required
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          {tab === 'MOBILE' ? (
            <>
              <div className="amount-chips" style={{ marginBottom: '1rem' }}>
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`amount-chip ${amount === amt ? 'active' : ''}`}
                    onClick={() => setAmount(amt)}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div style={{ marginBottom: '1.15rem' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Sparkles size={14} style={{ color: 'var(--accent-gold)' }} />
                  Popular Plans ({operatorId})
                </div>
                <div className="plans-grid">
                  {POPULAR_PLANS.map((plan) => (
                    <button
                      key={plan.amount}
                      type="button"
                      className={`plan-card ${plan.featured ? 'featured' : ''} ${amount === plan.amount ? 'active' : ''}`}
                      onClick={() => setAmount(plan.amount)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>
                          ₹{plan.amount}
                        </strong>
                        {plan.featured ? (
                          <span className="badge badge-gold">Featured</span>
                        ) : null}
                      </div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {plan.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost" onClick={() => void handlePreview()}>
              Preview Commission
            </button>
            <button type="submit" className="btn btn-gold" disabled={loading} style={{ flex: 1 }}>
              {loading ? 'Processing…' : 'Proceed to Recharge'}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <section className="panel">
            <div className="panel-header">
              <h2>Recharge Preview</h2>
              <span className="badge badge-info">{operatorId}</span>
            </div>
            <div className="receipt-rows">
              <div className="receipt-row">
                <span>Service</span>
                <strong>{currentTxnType()}</strong>
              </div>
              <div className="receipt-row">
                <span>Account / Mobile</span>
                <strong>{accountNumber || '—'}</strong>
              </div>
              <div className="receipt-row">
                <span>Request Amount</span>
                <strong>{preview ? inr(preview.requestAmount) : amount ? inr(Number(amount)) : '—'}</strong>
              </div>
              <div className="receipt-row">
                <span>Commission ({preview ? `${preview.commissionRate}%` : '—'})</span>
                <strong style={{ color: 'var(--success)' }}>
                  {preview ? `+ ${inr(preview.commissionAmount)}` : '—'}
                </strong>
              </div>
              <div className="receipt-row">
                <span>Net Wallet Debit</span>
                <strong style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>
                  {preview ? inr(preview.deductedAmount) : '—'}
                </strong>
              </div>
            </div>
            {preview?.description ? (
              <p style={{ margin: '0.75rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {preview.description}
              </p>
            ) : null}
          </section>

          <section className="panel" style={{ background: 'var(--surface-secondary)' }}>
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
              <div className="stat-icon purple">
                <ShieldCheck size={18} />
              </div>
              <div>
                <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.25rem' }}>
                  Accounting Safety
                </strong>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Funds are placed on a temporary hold for the gross amount, settled for the net debit on{' '}
                  <strong>SUCCESS</strong>, and automatically released if the upstream provider returns{' '}
                  <strong>FAILED</strong>.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {receipt ? (
        <Modal title="Transaction Receipt" onClose={() => setReceipt(null)} maxWidth={460}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <NextGenLogo size={32} />
              <div>
                <strong style={{ fontFamily: 'var(--font-display)', display: 'block' }}>{branding.brandName}</strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Transaction Receipt</span>
              </div>
            </div>
            <StatusBadge status={receipt.status} />
          </div>

          <div className="receipt-rows">
            <div className="receipt-row">
              <span>Transaction ID</span>
              <code>{receipt.transactionIdDisplay}</code>
            </div>
            <div className="receipt-row">
              <span>Service</span>
              <strong>{receipt.transactionType}</strong>
            </div>
            <div className="receipt-row">
              <span>Operator</span>
              <strong>{receipt.operatorId || '—'}</strong>
            </div>
            <div className="receipt-row">
              <span>Account / Mobile</span>
              <strong>{receipt.accountNumber || '—'}</strong>
            </div>
            <div className="receipt-row">
              <span>Request Amount</span>
              <strong>{inr(receipt.requestAmount)}</strong>
            </div>
            <div className="receipt-row">
              <span>Commission</span>
              <strong style={{ color: 'var(--success)' }}>
                {inr(receipt.realizedCommissionAmount ?? receipt.quotedCommissionAmount)}
              </strong>
            </div>
            <div className="receipt-row">
              <span>Net Deducted</span>
              <strong>{inr(receipt.finalDeductedAmount ?? receipt.quotedDeductedAmount)}</strong>
            </div>
            <div className="receipt-row">
              <span>Provider Ref</span>
              <span>{receipt.providerTransactionId || '—'}</span>
            </div>
            <div className="receipt-row">
              <span>Date &amp; Time</span>
              <span>{new Date(receipt.createdAt).toLocaleString()}</span>
            </div>
          </div>

          <div className="modal-actions no-print">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void handleShareReceipt(receipt)}
            >
              <Share2 size={14} />
              Share
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
              <Printer size={14} />
              Print
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setReceipt(null)}>
              Done
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
