import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Printer,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tv,
  Zap,
} from 'lucide-react'
import {
  detectOperator,
  fetchBill,
  fetchPlans,
  fetchTpinStatus,
  initiateTransaction,
  listServiceConfigs,
  previewCommission,
  sendOtp,
} from '../api/portal'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import { inr, Modal, NextGenLogo, StatusBadge } from '../components'
import type {
  BillFetchResult,
  CommissionPreview,
  RechargePlan,
  ServiceConfigItem,
  TransactionItem,
} from '../types/api'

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

const BBPS_POPULAR_BILLERS = ['BESCOM', 'MSEDCL', 'TPDDL', 'TATA_POWER', 'BWSSB', 'MGL']

export function ServicesPage() {
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const { branding } = useBranding()
  const isRetailerAccount = user?.role === 'RETAILER' || user?.role === 'STAFF'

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

  const [detectedCircle, setDetectedCircle] = useState('')
  const [plans, setPlans] = useState<RechargePlan[]>([])
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [planCategory, setPlanCategory] = useState<string>('ALL')
  const [planSearch, setPlanSearch] = useState('')
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [billInfo, setBillInfo] = useState<BillFetchResult | null>(null)
  const [fetchingBill, setFetchingBill] = useState(false)
  const plansPanelRef = useRef<HTMLElement | null>(null)

  const [hasTpin, setHasTpin] = useState(false)
  const [tpin, setTpin] = useState('')
  const [otpRequired, setOtpRequired] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpHint, setOtpHint] = useState<string | null>(null)
  const [serviceConfigs, setServiceConfigs] = useState<ServiceConfigItem[]>([])

  const tenantPaused = branding.transactionsEnabled === false

  function isModuleAllowed(mod: string) {
    const cfg = serviceConfigs.find((s) => s.serviceModule === mod)
    if (!cfg) return true
    return cfg.platformEnabled !== false && cfg.tenantEnabled !== false
  }

  function currentServiceModule() {
    if (tab === 'MOBILE' || tab === 'DTH') return 'RECHARGE'
    if (tab === 'BBPS') return 'BBPS'
    return 'DMT'
  }

  const currentServiceAvailable = !tenantPaused && isModuleAllowed(currentServiceModule())

  useEffect(() => {
    if (!isRetailerAccount) return
    void fetchTpinStatus()
      .then((s) => setHasTpin(s.hasTpin))
      .catch(() => setHasTpin(false))
    void listServiceConfigs()
      .then(setServiceConfigs)
      .catch(() => setServiceConfigs([]))
    if ((tab === 'MOBILE' || tab === 'DTH') && !tenantPaused) {
      void loadPlansFor(operatorId, detectedCircle || 'ALL', currentTxnType())
    }
  }, [isRetailerAccount, tenantPaused])

  if (!isRetailerAccount) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>Retailer Account Required</h1>
            <p>Recharges, Bill Payments, and Money Transfers are available exclusively inside Retailer IDs.</p>
          </div>
        </div>
        <section className="panel" style={{ maxWidth: 620 }}>
          <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
            <div className="stat-icon purple" style={{ flexShrink: 0 }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 style={{ margin: '0 0 0.4rem', fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
                {user?.role === 'DISTRIBUTOR'
                  ? 'Distributors Manage Network & Stock'
                  : 'Admins Manage Tenant Distributors & Commission'}
              </h2>
              <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {user?.role === 'DISTRIBUTOR'
                  ? 'To keep accounting and commission margins accurate, Distributor accounts cannot initiate direct recharges. Open a Retailer ID under your Distributor Network and sign in to that Retailer account to process recharges.'
                  : 'Tenant Admin accounts manage Distributors, Commission Engines, and Branding. Recharges are only initiated from Retailer accounts.'}
              </p>
              <Link
                to={user?.role === 'DISTRIBUTOR' ? '/distributor' : '/admin/network'}
                className="btn btn-primary"
              >
                {user?.role === 'DISTRIBUTOR' ? 'Go to Distributor Network' : 'Go to Admin Network'}
              </Link>
            </div>
          </div>
        </section>
      </div>
    )
  }

  function currentTxnType() {
    if (tab === 'MOBILE') return 'RECHARGE_MOBILE'
    if (tab === 'DTH') return 'RECHARGE_DTH'
    if (tab === 'BBPS') return bbpsType
    return 'DMT_DOMESTIC'
  }

  useEffect(() => {
    const num = Number(amount)
    if (!num || num <= 0) {
      setPreview(null)
      return
    }
    const timer = setTimeout(() => {
      previewCommission(currentTxnType(), num, operatorId)
        .then(setPreview)
        .catch(() => undefined)
    }, 300)
    return () => clearTimeout(timer)
  }, [amount, tab, bbpsType, operatorId])

  function switchTab(next: ServiceTab) {
    setTab(next)
    setPreview(null)
    setPlans([])
    setSelectedPlanId(null)
    setPlanCategory('ALL')
    setPlanSearch('')
    setAmount('')
    setBillInfo(null)
    setDetectedCircle('')
    setOtpRequired(false)
    setOtp('')
    setOtpHint(null)
    setError(null)
    if (next === 'MOBILE') {
      setOperatorId('JIO')
      void loadPlansFor('JIO', 'ALL', 'RECHARGE_MOBILE')
    } else if (next === 'DTH') {
      setOperatorId('TATA_PLAY')
      void loadPlansFor('TATA_PLAY', 'ALL', 'RECHARGE_DTH')
    } else if (next === 'BBPS') setOperatorId('BESCOM')
    else setOperatorId('IMPS')
  }

  async function loadPlansFor(op: string, circle: string, type: string) {
    setLoadingPlans(true)
    setSelectedPlanId(null)
    setPlanCategory('ALL')
    try {
      const res = await fetchPlans(op, circle || 'ALL', type)
      setPlans(res)
      if (amount) {
        const match = res.find((p) => Number(p.amount) === Number(amount))
        setSelectedPlanId(match ? match.planId : null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load plans')
    } finally {
      setLoadingPlans(false)
    }
  }

  function handleAmountChange(rawVal: string) {
    setAmount(rawVal)
    setPreview(null)
    if (tab === 'MOBILE' || tab === 'DTH') {
      const num = Number(rawVal)
      const matched = num > 0 ? plans.find((p) => Number(p.amount) === num) : undefined
      setSelectedPlanId(matched ? matched.planId : null)
    }
  }

  const planCategories = useMemo(() => {
    const set = new Set<string>()
    for (const p of plans) {
      if (p.category) set.add(p.category)
    }
    return ['ALL', ...Array.from(set)]
  }, [plans])

  const filteredPlans = useMemo(() => {
    const q = (planSearch || (tab === 'MOBILE' || tab === 'DTH' ? amount : '')).trim().toLowerCase()
    return plans.filter((p) => {
      if (planCategory !== 'ALL' && p.category !== planCategory) return false
      if (!q) return true
      return (
        String(p.amount).includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.dataBenefit || '').toLowerCase().includes(q) ||
        (p.validity || '').toLowerCase().includes(q)
      )
    })
  }, [plans, planCategory, planSearch, amount, tab])

  const matchedPlan = useMemo(
    () => (selectedPlanId ? plans.find((p) => p.planId === selectedPlanId) ?? null : null),
    [plans, selectedPlanId],
  )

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
      await loadPlansFor(res.operatorId, res.circle || 'ALL', 'RECHARGE_MOBILE')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operator detect failed')
    }
  }

  async function handleBrowsePlans() {
    setError(null)
    await loadPlansFor(operatorId, detectedCircle || 'ALL', currentTxnType())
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
    if (hasTpin && tpin.trim().length < 4) {
      setError('Enter your 4–6 digit T-PIN first to send verification OTP.')
      return
    }
    try {
      const res = await sendOtp('TRANSACTION', 'SMS', hasTpin ? tpin.trim() : undefined)
      setOtpHint(
        res.devOtp
          ? `T-PIN verified. OTP sent to ${res.maskedTarget} (Dev OTP: ${res.devOtp})`
          : `OTP sent to ${res.maskedTarget}. Valid for ${Math.round(res.expiresInSeconds / 60)} min.`,
      )
    } catch (e) {
      setOtpHint(null)
      setError(e instanceof Error ? e.message : 'Failed to send OTP')
    }
  }

  async function handlePreview() {
    const num = Number(amount)
    if (!num || num <= 0) {
      setError('Enter a valid amount first')
      return
    }
    setError(null)
    try {
      const p = await previewCommission(currentTxnType(), num, operatorId)
      setPreview(p)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Preview failed')
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if ((tab === 'MOBILE' || tab === 'DTH') && !matchedPlan) {
      setError(
        amount
          ? `No ₹${amount} plan found for ${operatorId}. Please choose an active plan from Browse Plans.`
          : `Please choose a ${operatorId} plan from Browse Plans to continue.`,
      )
      plansPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      return
    }
    if (tab === 'BBPS' && !billInfo?.billFound) {
      setError('Please fetch your live bill using "Fetch Bill" to verify the due amount.')
      return
    }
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
        planId: selectedPlanId || undefined,
        billRef: billInfo?.billNumber || undefined,
        metadata:
          tab === 'DMT' && ifsc
            ? { ifsc: ifsc.trim().toUpperCase() }
            : billInfo
              ? { billNumber: billInfo.billNumber, customerName: billInfo.customerName }
              : detectedCircle
                ? { circle: detectedCircle }
                : undefined,
      })
      setReceipt(tx)
      setPreview(null)
      setBillInfo(null)
      setSelectedPlanId(null)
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
          {!isModuleAllowed('RECHARGE') ? <span className="badge badge-danger">Off</span> : null}
        </button>
        <button
          type="button"
          className={`tab ${tab === 'DTH' ? 'active' : ''}`}
          onClick={() => switchTab('DTH')}
        >
          <Tv size={15} />
          DTH
          {!isModuleAllowed('RECHARGE') ? <span className="badge badge-danger">Off</span> : null}
        </button>
        <button
          type="button"
          className={`tab ${tab === 'BBPS' ? 'active' : ''}`}
          onClick={() => switchTab('BBPS')}
        >
          <Zap size={15} />
          BBPS
          {!isModuleAllowed('BBPS') ? <span className="badge badge-danger">Off</span> : null}
        </button>
        <button
          type="button"
          className={`tab ${tab === 'DMT' ? 'active' : ''}`}
          onClick={() => switchTab('DMT')}
        >
          <Send size={15} />
          DMT
          {!isModuleAllowed('DMT') ? <span className="badge badge-danger">Off</span> : null}
        </button>
      </div>

      {!currentServiceAvailable ? (
        <div className="error-box" style={{ marginBottom: '1rem' }}>
          This service is temporarily unavailable for your account. Please contact your Admin for assistance.
        </div>
      ) : null}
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
                ? `Mobile Number${detectedCircle ? ` · ${detectedCircle}` : ''}`
                : tab === 'DTH'
                  ? 'Subscriber / VC Number'
                  : tab === 'BBPS'
                    ? 'Consumer / Account Number'
                    : 'Bank Account Number'}
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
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
                onChange={(e) => {
                  const raw = e.target.value
                  const cleaned = tab === 'MOBILE' ? raw.replace(/\D/g, '').slice(0, 10) : raw
                  setAccountNumber(cleaned)
                  setBillInfo(null)
                  if (tab === 'MOBILE' && cleaned.length === 10) {
                    void handleDetectOperator(cleaned)
                  }
                }}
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
            <div className="panel" style={{ background: 'var(--surface-secondary)', padding: '0.85rem', marginBottom: '0.9rem' }}>
              <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
                <div className="receipt-row"><span>Customer</span><strong>{billInfo.customerName || '—'}</strong></div>
                <div className="receipt-row"><span>Bill #</span><strong>{billInfo.billNumber || '—'}</strong></div>
                <div className="receipt-row"><span>Due Date</span><strong>{billInfo.dueDate || '—'}</strong></div>
                <div className="receipt-row"><span>Bill Amount</span><strong>{inr(billInfo.billAmount)}</strong></div>
              </div>
            </div>
          ) : null}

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
                    onClick={() => {
                      setOperatorId(op.id)
                      void loadPlansFor(op.id, detectedCircle || 'ALL', 'RECHARGE_MOBILE')
                    }}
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
                    onClick={() => {
                      setOperatorId(op)
                      void loadPlansFor(op, 'ALL', 'RECHARGE_DTH')
                    }}
                  >
                    {op.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {tab === 'BBPS' ? (
            <div style={{ marginBottom: '1rem' }}>
              <div className="form-grid" style={{ marginBottom: '0.65rem' }}>
                <div className="form-field">
                  <label>Utility Category</label>
                  <select
                    className="select"
                    value={bbpsType}
                    onChange={(e) => {
                      setBbpsType(e.target.value)
                      setBillInfo(null)
                      setAmount('')
                    }}
                  >
                    {BBPS_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Biller / Board</label>
                  <input
                    className="input"
                    required
                    value={operatorId}
                    onChange={(e) => {
                      setOperatorId(e.target.value)
                      setBillInfo(null)
                      setAmount('')
                    }}
                  />
                </div>
              </div>
              <div className="amount-chips">
                {BBPS_POPULAR_BILLERS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`amount-chip ${operatorId === b ? 'active' : ''}`}
                    onClick={() => {
                      setOperatorId(b)
                      setBillInfo(null)
                      setAmount('')
                    }}
                  >
                    {b.replace(/_/g, ' ')}
                  </button>
                ))}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <label style={{ margin: 0 }}>
                {tab === 'DMT'
                  ? 'Transfer Amount (₹)'
                  : tab === 'BBPS'
                    ? 'Bill Due Amount (₹)'
                    : 'Plan Amount (₹)'}
              </label>
              {tab === 'MOBILE' || tab === 'DTH' ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={loadingPlans}
                  onClick={() => {
                    void handleBrowsePlans()
                    plansPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  }}
                >
                  <Sparkles size={13} style={{ color: 'var(--accent-gold)' }} />
                  {loadingPlans ? 'Loading Plans…' : 'Browse Plans'}
                </button>
              ) : null}
            </div>
            <input
              className="input"
              type="number"
              min={1}
              step="0.01"
              required
              readOnly={tab === 'BBPS'}
              placeholder={
                tab === 'DMT'
                  ? 'Enter transfer amount'
                  : tab === 'BBPS'
                    ? 'Click Fetch Bill above to view due amount'
                    : 'Enter plan amount or select from Browse Plans'
              }
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
            />
            {(tab === 'MOBILE' || tab === 'DTH') && Number(amount) > 0 ? (
              matchedPlan ? (
                <div className="helper-inline-ok">
                  <CheckCircle2 size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                  <strong>Matched {operatorId} Plan:</strong> {matchedPlan.validity} · {matchedPlan.dataBenefit}
                </div>
              ) : (
                <div className="helper-inline-warn">
                  No ₹{amount} plan found for {operatorId} — choose a matching plan from <strong>Browse Plans</strong> to proceed.
                </div>
              )
            ) : null}
            {tab === 'BBPS' && !billInfo?.billFound ? (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                Enter Consumer Number and click <strong>Fetch Bill</strong> to verify due amount.
              </div>
            ) : null}
          </div>

          {hasTpin ? (
            <div className="form-field" style={{ marginBottom: '0.85rem' }}>
              <label>Transaction PIN (T-PIN)</label>
              <input
                className="input"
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
            <div className="security-verify-box">
              <div className="security-verify-header">
                <span className="security-verify-title">
                  <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
                  Transaction Verification Required
                </span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={hasTpin && tpin.trim().length < 4}
                  onClick={() => void handleSendOtp()}
                >
                  {hasTpin ? 'Verify T-PIN & Send OTP' : 'Send OTP'}
                </button>
              </div>
              {otpHint ? <div className="helper-inline-ok" style={{ marginBottom: 8 }}>{otpHint}</div> : null}
              {otpHint || !hasTpin ? (
                <input
                  className="input"
                  required
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                />
              ) : (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Enter your T-PIN above first, then click &quot;Verify T-PIN &amp; Send OTP&quot;.
                </div>
              )}
            </div>
          ) : null}

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost" onClick={() => void handlePreview()}>
              Preview Commission
            </button>
            <button type="submit" className="btn btn-obsidian" disabled={loading || !currentServiceAvailable} style={{ flex: 1, borderRadius: 999, height: 44 }}>
              {loading ? 'Processing…' : !currentServiceAvailable ? 'Service Unavailable' : 'Proceed to Recharge'}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tab === 'MOBILE' || tab === 'DTH' ? (
            <section className="panel" ref={plansPanelRef}>
              <div className="panel-header">
                <div>
                  <h2>Browse {operatorId} Plans</h2>
                  {detectedCircle ? (
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      Circle: {detectedCircle}
                    </span>
                  ) : null}
                </div>
                <span className="badge badge-info">{filteredPlans.length} plans</span>
              </div>

              <div style={{ position: 'relative', marginBottom: '0.65rem' }}>
                <Search
                  size={14}
                  style={{
                    position: 'absolute',
                    left: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-secondary)',
                  }}
                />
                <input
                  className="input"
                  placeholder="Search amount, validity or data benefit…"
                  value={planSearch}
                  onChange={(e) => setPlanSearch(e.target.value)}
                  style={{ paddingLeft: '2.15rem' }}
                />
              </div>

              {planCategories.length > 1 ? (
                <div className="amount-chips" style={{ marginBottom: '0.7rem' }}>
                  {planCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`amount-chip ${planCategory === cat ? 'active' : ''}`}
                      onClick={() => setPlanCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              ) : null}

              {loadingPlans ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', padding: '0.75rem 0' }}>
                  Fetching live {operatorId} plans…
                </div>
              ) : filteredPlans.length === 0 ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', padding: '0.65rem 0' }}>
                  No plans match your filter.{' '}
                  {planSearch || planCategory !== 'ALL' ? (
                    <button
                      type="button"
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, padding: 0 }}
                      onClick={() => {
                        setPlanSearch('')
                        setPlanCategory('ALL')
                      }}
                    >
                      Show all {plans.length} plans
                    </button>
                  ) : null}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxHeight: 310, overflowY: 'auto' }}>
                  {filteredPlans.map((p) => (
                    <button
                      key={p.planId}
                      type="button"
                      className={`plan-card ${selectedPlanId === p.planId ? 'active' : ''}`}
                      style={{ textAlign: 'left', width: '100%' }}
                      onClick={() => {
                        setSelectedPlanId(p.planId)
                        setAmount(String(p.amount))
                        setPlanSearch('')
                        setPreview(null)
                        setError(null)
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem' }}>
                          ₹{p.amount} · {p.validity}
                        </strong>
                        <span className="badge badge-info">{p.category}</span>
                      </div>
                      <span style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>
                        {p.dataBenefit} · {p.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          ) : null}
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
