import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Landmark,
  Loader2,
  MapPin,
  MessageCircle,
  Printer,
  Receipt,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tv,
  Wallet,
  XCircle,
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
import {
  ChainedSecurityVerify,
  EmptyState,
  formatDateTime,
  inr,
  Modal,
  NextGenLogo,
  serviceLabel,
  Skeleton,
  statusLabel,
  TpinInput,
} from '../components'
import type {
  BillFetchResult,
  CommissionPreview,
  RechargePlan,
  ServiceConfigItem,
  TransactionItem,
} from '../types/api'

type ServiceTab = 'MOBILE' | 'DTH' | 'BBPS' | 'DMT'
const TABS: ServiceTab[] = ['MOBILE', 'DTH', 'BBPS', 'DMT']

const MOBILE_OPERATORS = [
  { id: 'JIO', label: 'Jio', color: '#1D4ED8' },
  { id: 'AIRTEL', label: 'Airtel', color: '#DC2626' },
  { id: 'VI', label: 'Vi', color: '#D97706' },
  { id: 'BSNL', label: 'BSNL', color: '#059669' },
]

const DTH_OPERATORS = [
  { id: 'TATA_PLAY', label: 'Tata Play' },
  { id: 'AIRTEL_DTH', label: 'Airtel Digital TV' },
  { id: 'DISH_TV', label: 'Dish TV' },
  { id: 'D2H', label: 'd2h' },
  { id: 'SUN_DIRECT', label: 'Sun Direct' },
]

const BBPS_TYPES = [
  { label: 'Electricity', value: 'BBPS_ELECTRICITY' },
  { label: 'Water', value: 'BBPS_WATER' },
  { label: 'Gas', value: 'BBPS_GAS' },
  { label: 'Broadband', value: 'BBPS_INTERNET' },
]

const BBPS_POPULAR_BILLERS = ['BESCOM', 'MSEDCL', 'TPDDL', 'TATA_POWER', 'BWSSB', 'MGL']
const DMT_QUICK_AMOUNTS = [500, 1000, 2000, 5000]

const SERVICE_TILES: Array<{ tab: ServiceTab; label: string; icon: ReactNode; module: string }> = [
  { tab: 'MOBILE', label: 'Mobile', icon: <Smartphone size={20} />, module: 'RECHARGE' },
  { tab: 'DTH', label: 'DTH', icon: <Tv size={20} />, module: 'RECHARGE' },
  { tab: 'BBPS', label: 'Bill Pay', icon: <Zap size={20} />, module: 'BBPS' },
  { tab: 'DMT', label: 'Money Transfer', icon: <Send size={20} />, module: 'DMT' },
]

function defaultOperator(tab: ServiceTab) {
  if (tab === 'DTH') return 'TATA_PLAY'
  if (tab === 'BBPS') return 'BESCOM'
  if (tab === 'DMT') return 'IMPS'
  return 'JIO'
}

function operatorLabel(id: string) {
  const mobile = MOBILE_OPERATORS.find((o) => o.id === id)
  if (mobile) return mobile.label
  const dth = DTH_OPERATORS.find((o) => o.id === id)
  if (dth) return dth.label
  return id.replace(/_/g, ' ')
}

function prettyCircle(circle?: string) {
  if (!circle || circle.toUpperCase() === 'ALL') return ''
  return circle
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function receiptTone(status: string): 'ok' | 'warn' | 'fail' {
  const s = (status || '').toUpperCase()
  if (s === 'SUCCESS') return 'ok'
  if (['FAILED', 'REFUNDED', 'REVERSED', 'REJECTED'].includes(s)) return 'fail'
  return 'warn'
}

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const { branding } = useBranding()
  const isRetailerAccount = user?.role === 'RETAILER' || user?.role === 'STAFF'

  const rawTab = (searchParams.get('tab') || 'MOBILE').toUpperCase() as ServiceTab
  const initialTab: ServiceTab = TABS.includes(rawTab) ? rawTab : 'MOBILE'
  const [tab, setTab] = useState<ServiceTab>(initialTab)
  const [operatorId, setOperatorId] = useState(defaultOperator(initialTab))
  const [bbpsType, setBbpsType] = useState('BBPS_ELECTRICITY')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [customerMobile, setCustomerMobile] = useState('')
  const [ifsc, setIfsc] = useState('')
  const [amount, setAmount] = useState('')

  const [preview, setPreview] = useState<CommissionPreview | null>(null)
  const [planRate, setPlanRate] = useState<number | null>(null)
  const [receipt, setReceipt] = useState<TransactionItem | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [detectedCircle, setDetectedCircle] = useState('')
  const [detecting, setDetecting] = useState(false)
  const [detected, setDetected] = useState(false)
  const [showOperatorPicker, setShowOperatorPicker] = useState(false)
  const [plans, setPlans] = useState<RechargePlan[]>([])
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [planCategory, setPlanCategory] = useState<string>('ALL')
  const [planSearch, setPlanSearch] = useState('')
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [billInfo, setBillInfo] = useState<BillFetchResult | null>(null)
  const [fetchingBill, setFetchingBill] = useState(false)
  const plansPanelRef = useRef<HTMLDivElement | null>(null)
  const planRequestRef = useRef(0)

  const [hasTpin, setHasTpin] = useState(false)
  const [tpin, setTpin] = useState('')
  const [otpRequired, setOtpRequired] = useState(false)
  const [otp, setOtp] = useState('')
  const [serviceConfigs, setServiceConfigs] = useState<ServiceConfigItem[]>([])

  const tenantPaused = branding.transactionsEnabled === false
  const isRecharge = tab === 'MOBILE' || tab === 'DTH'

  function isModuleAllowed(mod: string) {
    const cfg = serviceConfigs.find((s) => s.serviceModule === mod)
    if (!cfg) return true
    return cfg.platformEnabled !== false && cfg.tenantEnabled !== false
  }

  function currentServiceModule() {
    if (isRecharge) return 'RECHARGE'
    if (tab === 'BBPS') return 'BBPS'
    return 'DMT'
  }

  function currentTxnType() {
    if (tab === 'MOBILE') return 'RECHARGE_MOBILE'
    if (tab === 'DTH') return 'RECHARGE_DTH'
    if (tab === 'BBPS') return bbpsType
    return 'DMT_DOMESTIC'
  }

  const currentServiceAvailable = !tenantPaused && isModuleAllowed(currentServiceModule())

  async function loadPlansFor(op: string, circle: string, type: string) {
    const requestId = ++planRequestRef.current
    setLoadingPlans(true)
    setSelectedPlanId(null)
    setAmount('')
    setPlanCategory('ALL')
    setPlanRate(null)
    try {
      const res = await fetchPlans(op, circle || 'ALL', type)
      if (requestId !== planRequestRef.current) return
      setPlans(res)
      if (res.length > 0) {
        previewCommission(type, Number(res[0].amount), op)
          .then((p) => {
            if (requestId === planRequestRef.current) setPlanRate(p.commissionRate)
          })
          .catch(() => undefined)
      }
    } catch (e) {
      if (requestId !== planRequestRef.current) return
      setPlans([])
      setError(e instanceof Error ? e.message : 'Could not load plans. Please try again.')
    } finally {
      if (requestId === planRequestRef.current) setLoadingPlans(false)
    }
  }

  useEffect(() => {
    if (!isRetailerAccount) return
    void fetchTpinStatus()
      .then((s) => setHasTpin(s.hasTpin))
      .catch(() => setHasTpin(false))
    void listServiceConfigs()
      .then(setServiceConfigs)
      .catch(() => setServiceConfigs([]))
    if (isRecharge && !tenantPaused) {
      void loadPlansFor(operatorId, detectedCircle || 'ALL', currentTxnType())
    }
  }, [isRetailerAccount, tenantPaused])

  useEffect(() => {
    if (!isRetailerAccount) return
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
  }, [amount, tab, bbpsType, operatorId, isRetailerAccount])

  useEffect(() => {
    if (!isRetailerAccount) return
    const next = (searchParams.get('tab') || '').toUpperCase() as ServiceTab
    if (TABS.includes(next) && next !== tab) switchTab(next)
  }, [searchParams])

  const planCategories = useMemo(() => {
    const set = new Set<string>()
    for (const p of plans) {
      if (p.category) set.add(p.category)
    }
    return ['ALL', ...Array.from(set)]
  }, [plans])

  const filteredPlans = useMemo(() => {
    const q = planSearch.trim().toLowerCase()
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
  }, [plans, planCategory, planSearch])

  const matchedPlan = useMemo(
    () => (selectedPlanId ? plans.find((p) => p.planId === selectedPlanId) ?? null : null),
    [plans, selectedPlanId],
  )

  if (!isRetailerAccount) {
    const isDistributor = user?.role === 'DISTRIBUTOR'
    return (
      <div className="stack">
        <div className="page-header">
          <div>
            <h1>Recharge &amp; Bill Pay</h1>
            <p>Payments are made from your retailers’ accounts.</p>
          </div>
        </div>
        <section className="panel" style={{ maxWidth: 620 }}>
          <EmptyState
            icon={<ShieldCheck size={22} />}
            title={isDistributor ? 'Your retailers handle payments' : 'Payments happen at your retailers'}
            description={
              isDistributor
                ? 'To keep your earnings and stock accurate, recharges and bill payments are done from a retailer account. Add a retailer to your network and sign in with that account to serve customers.'
                : 'As a business admin you manage distributors, commission and branding. Customer recharges and bill payments are done from retailer accounts.'
            }
            action={
              <Link to={isDistributor ? '/distributor' : '/admin/network'} className="btn btn-obsidian">
                {isDistributor ? 'Open my network' : 'Open network & funds'}
                <ArrowRight size={16} />
              </Link>
            }
          />
        </section>
      </div>
    )
  }

  function resetSecurity() {
    setOtpRequired(false)
    setOtp('')
  }

  function switchTab(next: ServiceTab) {
    if (next === tab) return
    planRequestRef.current += 1
    setTab(next)
    setPreview(null)
    setPlans([])
    setSelectedPlanId(null)
    setPlanCategory('ALL')
    setPlanSearch('')
    setPlanRate(null)
    setAmount('')
    setAccountNumber('')
    setAccountName('')
    setIfsc('')
    setBillInfo(null)
    setDetectedCircle('')
    setDetected(false)
    setShowOperatorPicker(false)
    setLoadingPlans(false)
    resetSecurity()
    setError(null)
    const op = defaultOperator(next)
    setOperatorId(op)
    if (next === 'MOBILE') void loadPlansFor(op, 'ALL', 'RECHARGE_MOBILE')
    else if (next === 'DTH') void loadPlansFor(op, 'ALL', 'RECHARGE_DTH')
  }

  function chooseOperator(op: string) {
    setOperatorId(op)
    setShowOperatorPicker(false)
    setPlanSearch('')
    resetSecurity()
    void loadPlansFor(op, tab === 'MOBILE' ? detectedCircle || 'ALL' : 'ALL', currentTxnType())
  }

  async function handleDetectOperator(mobileRaw: string) {
    const mobile = mobileRaw.replace(/\D/g, '')
    if (mobile.length < 10) return
    setError(null)
    setDetecting(true)
    try {
      const res = await detectOperator(mobile.slice(-10))
      setOperatorId(res.operatorId)
      setDetectedCircle(res.circle)
      setDetected(true)
      setShowOperatorPicker(false)
      await loadPlansFor(res.operatorId, res.circle || 'ALL', 'RECHARGE_MOBILE')
    } catch {
      setDetected(false)
      setShowOperatorPicker(true)
    } finally {
      setDetecting(false)
    }
  }

  function selectPlan(p: RechargePlan) {
    setSelectedPlanId(p.planId)
    setAmount(String(p.amount))
    setPreview(null)
    setError(null)
  }

  async function handleFetchBill() {
    if (!operatorId.trim()) {
      setError('Choose your biller first.')
      return
    }
    if (!accountNumber.trim()) {
      setError('Enter the consumer number printed on the bill.')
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
      } else {
        setAmount('')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not fetch the bill. Please try again.')
    } finally {
      setFetchingBill(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (isRecharge && !matchedPlan) {
      plansPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (tab === 'BBPS' && !billInfo?.billFound) {
      void handleFetchBill()
      return
    }
    const num = Number(amount)
    if (!num || num <= 0) {
      setError('Enter an amount to continue.')
      return
    }
    if (hasTpin && !otpRequired && tpin.trim().length < 4) {
      setError('Enter your 4–6 digit Transaction PIN to confirm.')
      return
    }
    if (otpRequired && otp.trim().length !== 6) {
      setError('Enter the 6-digit code sent to your mobile.')
      return
    }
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
      setAccountName('')
      setCustomerMobile('')
      setIfsc('')
      setAmount('')
      setTpin('')
      setDetected(false)
      setDetectedCircle('')
      resetSecurity()
    } catch (err) {
      if (err instanceof ApiError && err.errorCode === 'OTP_REQUIRED') {
        setOtpRequired(true)
        setOtp('')
      } else {
        setError(err instanceof Error ? err.message : 'Payment could not be completed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  function receiptText(tx: TransactionItem) {
    return [
      `*${branding.brandName} Payment Receipt*`,
      `${serviceLabel(tx.transactionType)}${tx.operatorId ? ` · ${operatorLabel(tx.operatorId)}` : ''}`,
      `Number/Account: ${tx.accountNumber || '—'}`,
      `Amount: ${inr(tx.requestAmount)}`,
      `Status: ${statusLabel(tx.status)}`,
      `Receipt No: ${tx.transactionIdDisplay}`,
      tx.providerTransactionId ? `Reference: ${tx.providerTransactionId}` : '',
      `Date: ${formatDateTime(tx.createdAt)}`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  function handleWhatsAppShare(tx: TransactionItem) {
    window.open(`https://wa.me/?text=${encodeURIComponent(receiptText(tx))}`, '_blank', 'noopener')
  }

  async function handleShareReceipt(tx: TransactionItem) {
    const text = receiptText(tx)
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

  const numAmount = Number(amount) || 0
  const billStep = billInfo?.billFound ? 3 : accountNumber.trim() ? 2 : 1

  let ctaLabel: string
  let ctaDisabled = loading || !currentServiceAvailable
  if (!currentServiceAvailable) ctaLabel = 'Service paused'
  else if (loading) ctaLabel = 'Processing…'
  else if (isRecharge) {
    if (matchedPlan) ctaLabel = `Recharge ${inr(numAmount)}`
    else {
      ctaLabel = 'Pick a plan to continue'
      ctaDisabled = true
    }
  } else if (tab === 'BBPS') {
    ctaLabel = billInfo?.billFound ? `Pay bill ${inr(numAmount)}` : fetchingBill ? 'Fetching bill…' : 'Fetch bill'
    if (fetchingBill) ctaDisabled = true
  } else {
    ctaLabel = numAmount > 0 ? `Send ${inr(numAmount)}` : 'Send money'
  }

  const earnAmount = preview?.commissionAmount ?? 0

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Recharge &amp; Bill Pay</h1>
          <p>Serve your customer in seconds and earn on every payment.</p>
        </div>
      </div>

      <div className="service-switcher" role="tablist" aria-label="Choose a service">
        {SERVICE_TILES.map((s) => (
          <button
            key={s.tab}
            type="button"
            role="tab"
            aria-selected={tab === s.tab}
            className={`service-switch ${tab === s.tab ? 'active' : ''}`}
            onClick={() => {
              switchTab(s.tab)
              setSearchParams({ tab: s.tab }, { replace: true })
            }}
          >
            <span className="service-switch-icon">{s.icon}</span>
            <span>{s.label}</span>
            {!isModuleAllowed(s.module) ? <span className="badge badge-danger service-off">Off</span> : null}
          </button>
        ))}
      </div>

      {!currentServiceAvailable ? (
        <div className="info-box" style={{ marginBottom: '1rem' }}>
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>This service is paused for your account right now. Please contact your distributor or admin.</span>
        </div>
      ) : null}
      {error ? (
        <div className="error-box" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid-services">
        <form className="panel" onSubmit={handleSubmit}>
          {/* ---------------- Mobile / DTH ---------------- */}
          {tab === 'MOBILE' ? (
            <div className="form-field" style={{ marginBottom: '0.9rem' }}>
              <label htmlFor="svc-mobile">Customer mobile number</label>
              <div className="input-icon-wrap">
                <Smartphone size={18} />
                <input
                  id="svc-mobile"
                  className="input input-xl"
                  required
                  type="tel"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  placeholder="10-digit number"
                  value={accountNumber}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10)
                    setAccountNumber(cleaned)
                    resetSecurity()
                    if (cleaned.length === 10 && cleaned !== accountNumber) {
                      void handleDetectOperator(cleaned)
                    } else if (cleaned.length < 10) {
                      setDetected(false)
                    }
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', minHeight: 26 }}>
                {detecting ? (
                  <span className="detect-pill loading">
                    <Loader2 size={13} className="spin" /> Finding operator…
                  </span>
                ) : detected ? (
                  <>
                    <span className="detect-pill">
                      <BadgeCheck size={13} />
                      {operatorLabel(operatorId)}
                      {prettyCircle(detectedCircle) ? (
                        <>
                          {' · '}
                          <MapPin size={12} />
                          {prettyCircle(detectedCircle)}
                        </>
                      ) : null}
                    </span>
                    <button type="button" className="btn-link" onClick={() => setShowOperatorPicker((v) => !v)}>
                      {showOperatorPicker ? 'Done' : 'Change'}
                    </button>
                  </>
                ) : (
                  <span className="field-hint">We’ll find the operator and plans automatically.</span>
                )}
              </div>
            </div>
          ) : null}

          {tab === 'MOBILE' && (showOperatorPicker || !detected) ? (
            <div style={{ marginBottom: '1rem' }}>
              <div className="section-title" style={{ marginBottom: '0.5rem' }}>
                Operator
              </div>
              <div className="operator-grid">
                {MOBILE_OPERATORS.map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    className={`operator-card ${operatorId === op.id ? 'active' : ''}`}
                    onClick={() => chooseOperator(op.id)}
                  >
                    <span className="operator-badge" style={{ background: op.color }}>
                      {op.label.slice(0, 2)}
                    </span>
                    <span>{op.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {tab === 'DTH' ? (
            <>
              <div style={{ marginBottom: '0.9rem' }}>
                <div className="section-title" style={{ marginBottom: '0.5rem' }}>
                  DTH operator
                </div>
                <div className="chip-row scroll">
                  {DTH_OPERATORS.map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      className={`chip ${operatorId === op.id ? 'active' : ''}`}
                      onClick={() => chooseOperator(op.id)}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-field" style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="svc-dth">Subscriber ID / Customer ID</label>
                <div className="input-icon-wrap">
                  <Tv size={18} />
                  <input
                    id="svc-dth"
                    className="input input-xl"
                    required
                    minLength={6}
                    autoComplete="off"
                    placeholder="As shown on the TV screen"
                    value={accountNumber}
                    onChange={(e) => {
                      setAccountNumber(e.target.value.trim())
                      resetSecurity()
                    }}
                  />
                </div>
              </div>
            </>
          ) : null}

          {isRecharge ? (
            <div className="plan-browser" ref={plansPanelRef} style={{ marginBottom: '1rem' }}>
              {matchedPlan ? (
                <div className="selected-plan-card">
                  <div style={{ minWidth: 0 }}>
                    <div className="section-title" style={{ margin: 0 }}>
                      Selected plan
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="plan-price">{inr(matchedPlan.amount)}</span>
                      <span className="plan-validity">{matchedPlan.validity}</span>
                    </div>
                    <div className="plan-desc">{matchedPlan.dataBenefit}</div>
                  </div>
                  {earnAmount > 0 ? (
                    <span className="plan-margin">
                      <Sparkles size={12} /> Earn {inr(earnAmount)}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div className="section-title" style={{ margin: 0 }}>
                  {operatorLabel(operatorId)} plans
                  {tab === 'MOBILE' && prettyCircle(detectedCircle) ? ` · ${prettyCircle(detectedCircle)}` : ''}
                </div>
                {!loadingPlans && plans.length > 0 ? <span className="badge badge-info">{filteredPlans.length}</span> : null}
              </div>

              <div className="input-icon-wrap">
                <Search size={15} />
                <input
                  className="input"
                  inputMode="search"
                  placeholder="Search ₹ amount, data or validity"
                  value={planSearch}
                  onChange={(e) => setPlanSearch(e.target.value)}
                  aria-label="Search plans"
                />
              </div>

              {planCategories.length > 1 ? (
                <div className="chip-row scroll">
                  {planCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`chip ${planCategory === cat ? 'active' : ''}`}
                      onClick={() => setPlanCategory(cat)}
                    >
                      {cat === 'ALL' ? 'All plans' : cat.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              ) : null}

              {loadingPlans ? (
                <div className="plan-list">
                  <Skeleton height={92} />
                  <Skeleton height={92} />
                  <Skeleton height={92} />
                </div>
              ) : plans.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Sparkles size={18} />}
                  title="Plans will appear here"
                  description={
                    tab === 'MOBILE'
                      ? 'Enter the customer’s number or pick an operator to see live plans.'
                      : 'Pick the DTH operator to see live packs.'
                  }
                />
              ) : filteredPlans.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Search size={18} />}
                  title="No matching plans"
                  description="Try another amount or browse all plans."
                  action={
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setPlanSearch('')
                        setPlanCategory('ALL')
                      }}
                    >
                      Show all {plans.length} plans
                    </button>
                  }
                />
              ) : (
                <div className="plan-list" role="listbox" aria-label="Available plans">
                  {filteredPlans.map((p) => {
                    const active = selectedPlanId === p.planId
                    return (
                      <button
                        key={p.planId}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={`plan-tile ${active ? 'active' : ''}`}
                        onClick={() => selectPlan(p)}
                      >
                        <div className="plan-top">
                          <span className="plan-price">{inr(p.amount)}</span>
                          {p.validity ? <span className="plan-validity">{p.validity}</span> : null}
                        </div>
                        {p.dataBenefit ? <span className="plan-benefit">{p.dataBenefit}</span> : null}
                        {p.description ? <span className="plan-desc">{p.description}</span> : null}
                        <div className="plan-foot">
                          {planRate && planRate > 0 ? (
                            <span className="plan-margin">
                              <Sparkles size={11} /> {planRate}% margin
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="plan-select-hint">
                            {active ? (
                              <>
                                <CheckCircle2 size={13} style={{ verticalAlign: '-2px' }} /> Selected
                              </>
                            ) : (
                              'Tap to select'
                            )}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* ---------------- Bill Pay ---------------- */}
          {tab === 'BBPS' ? (
            <>
              <div className="steps" aria-hidden="true">
                <span className={`step ${billStep > 1 ? 'done' : 'current'}`}>
                  <span className="step-dot">1</span> Biller
                </span>
                <span className="step-line" />
                <span className={`step ${billStep > 2 ? 'done' : billStep === 2 ? 'current' : ''}`}>
                  <span className="step-dot">2</span> Consumer no.
                </span>
                <span className="step-line" />
                <span className={`step ${billStep === 3 ? 'current' : ''}`}>
                  <span className="step-dot">3</span> Pay
                </span>
              </div>

              <div className="form-field" style={{ marginBottom: '0.8rem' }}>
                <label>Bill type</label>
                <div className="segmented" role="radiogroup" aria-label="Bill type">
                  {BBPS_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={bbpsType === t.value}
                      className={bbpsType === t.value ? 'active' : undefined}
                      onClick={() => {
                        setBbpsType(t.value)
                        setBillInfo(null)
                        setAmount('')
                        resetSecurity()
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: '0.8rem' }}>
                <label htmlFor="svc-biller">Biller / Board</label>
                <input
                  id="svc-biller"
                  className="input"
                  required
                  placeholder="Search or type your board name"
                  value={operatorId}
                  onChange={(e) => {
                    setOperatorId(e.target.value.toUpperCase())
                    setBillInfo(null)
                    setAmount('')
                    resetSecurity()
                  }}
                />
                <div className="chip-row scroll" style={{ marginTop: '0.5rem' }}>
                  {BBPS_POPULAR_BILLERS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      className={`chip ${operatorId === b ? 'active' : ''}`}
                      onClick={() => {
                        setOperatorId(b)
                        setBillInfo(null)
                        setAmount('')
                        resetSecurity()
                      }}
                    >
                      {b.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="svc-consumer">Consumer / Account number</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id="svc-consumer"
                    className="input input-xl"
                    required
                    autoComplete="off"
                    placeholder="Printed on the bill"
                    value={accountNumber}
                    onChange={(e) => {
                      setAccountNumber(e.target.value.trim())
                      setBillInfo(null)
                      setAmount('')
                      resetSecurity()
                    }}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="btn btn-obsidian"
                    disabled={fetchingBill || !accountNumber.trim()}
                    onClick={() => void handleFetchBill()}
                  >
                    {fetchingBill ? <Loader2 size={15} className="spin" /> : <Receipt size={15} />}
                    {fetchingBill ? 'Fetching' : 'Fetch bill'}
                  </button>
                </div>
              </div>

              {billInfo?.billFound ? (
                <div className="bill-card" style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Amount due</span>
                      <div className="bill-card-amount">{inr(billInfo.billAmount)}</div>
                    </div>
                    <span className="badge badge-dark">{operatorId.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="bill-card-grid">
                    <div>
                      <span>Customer name</span>
                      <strong>{billInfo.customerName || '—'}</strong>
                    </div>
                    <div>
                      <span>Due date</span>
                      <strong>{billInfo.dueDate || '—'}</strong>
                    </div>
                    <div>
                      <span>Bill number</span>
                      <strong>{billInfo.billNumber || '—'}</strong>
                    </div>
                    <div>
                      <span>Bill date</span>
                      <strong>{billInfo.billDate || '—'}</strong>
                    </div>
                  </div>
                </div>
              ) : billInfo ? (
                <div className="info-box" style={{ marginBottom: '1rem' }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                  <span>{billInfo.statusMessage || 'No pending bill found for this number. Please check the consumer number.'}</span>
                </div>
              ) : null}
            </>
          ) : null}

          {/* ---------------- Money Transfer ---------------- */}
          {tab === 'DMT' ? (
            <>
              <div className="form-grid" style={{ marginBottom: '0.9rem' }}>
                <div className="form-field">
                  <label htmlFor="dmt-name">Beneficiary name</label>
                  <input
                    id="dmt-name"
                    className="input"
                    required
                    autoComplete="off"
                    placeholder="As per bank account"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="dmt-ifsc">IFSC code</label>
                  <input
                    id="dmt-ifsc"
                    className="input"
                    required
                    autoComplete="off"
                    autoCapitalize="characters"
                    maxLength={11}
                    pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}"
                    placeholder="e.g. SBIN0001234"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/\s/g, ''))}
                  />
                </div>
              </div>
              <div className="form-field" style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="dmt-acc">Bank account number</label>
                <div className="input-icon-wrap">
                  <Landmark size={18} />
                  <input
                    id="dmt-acc"
                    className="input input-xl"
                    required
                    inputMode="numeric"
                    autoComplete="off"
                    minLength={6}
                    maxLength={20}
                    placeholder="Account number"
                    value={accountNumber}
                    onChange={(e) => {
                      setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 20))
                      resetSecurity()
                    }}
                  />
                </div>
              </div>
              <div className="form-field" style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="dmt-amt">Amount</label>
                <input
                  id="dmt-amt"
                  className="input input-xl"
                  type="number"
                  min={1}
                  step="1"
                  inputMode="numeric"
                  required
                  placeholder="₹ 0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value)
                    resetSecurity()
                  }}
                />
                <div className="chip-row" style={{ marginTop: '0.5rem' }}>
                  {DMT_QUICK_AMOUNTS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      className={`chip ${numAmount === a ? 'active' : ''}`}
                      onClick={() => {
                        setAmount(String(a))
                        resetSecurity()
                      }}
                    >
                      {inr(a)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {tab !== 'MOBILE' ? (
            <div className="form-field" style={{ marginBottom: '1rem' }}>
              <label htmlFor="svc-cust-mobile">{tab === 'DMT' ? 'Sender mobile number' : 'Customer mobile (for SMS receipt)'}</label>
              <input
                id="svc-cust-mobile"
                className="input"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                required={tab === 'DMT'}
                placeholder={tab === 'DMT' ? '10-digit mobile' : 'Optional'}
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </div>
          ) : null}

          {/* ---------------- Security ---------------- */}
          {otpRequired ? (
            <>
              <div className="info-box" style={{ marginBottom: '0.75rem' }}>
                <ShieldCheck size={16} style={{ flexShrink: 0 }} />
                <span>For your safety, confirm this payment with a one-time code sent to your registered mobile.</span>
              </div>
              <ChainedSecurityVerify
                title="Confirm this payment"
                hasTpin={hasTpin}
                tpin={tpin}
                onTpinChange={setTpin}
                otp={otp}
                onOtpChange={setOtp}
                onSendOtp={(tp) => sendOtp('TRANSACTION', 'SMS', tp)}
              />
            </>
          ) : hasTpin && (tab === 'DMT' || tab === 'BBPS' ? numAmount > 0 : Boolean(matchedPlan)) ? (
            <div className="security-verify-box">
              <div className="security-verify-header">
                <span className="security-verify-title">
                  <ShieldCheck size={16} />
                  Transaction PIN
                </span>
              </div>
              <TpinInput value={tpin} onChange={setTpin} />
            </div>
          ) : null}

          <div className="sticky-cta">
            <button type="submit" className="btn btn-obsidian btn-lg btn-block" disabled={ctaDisabled} style={{ borderRadius: 999 }}>
              {loading ? <Loader2 size={17} className="spin" /> : null}
              {ctaLabel}
              {!loading && !ctaDisabled ? <ArrowRight size={17} /> : null}
            </button>
          </div>
        </form>

        {/* ---------------- Summary ---------------- */}
        <div className="stack sticky-panel">
          <section className="panel">
            <div className="panel-header">
              <h2>Payment summary</h2>
              <span className="badge badge-info">{serviceLabel(currentTxnType())}</span>
            </div>
            <div className="summary-card">
              <div className="summary-row">
                <span>{tab === 'DMT' ? 'Send to' : tab === 'BBPS' ? 'Biller' : 'Operator'}</span>
                <strong>
                  {tab === 'DMT' ? accountName || '—' : tab === 'BBPS' ? operatorId.replace(/_/g, ' ') || '—' : operatorLabel(operatorId)}
                </strong>
              </div>
              <div className="summary-row">
                <span>{tab === 'MOBILE' ? 'Mobile' : tab === 'DMT' ? 'Account' : 'Number'}</span>
                <strong>{accountNumber || '—'}</strong>
              </div>
              {isRecharge && matchedPlan ? (
                <div className="summary-row">
                  <span>Plan</span>
                  <strong>
                    {matchedPlan.validity}
                    {matchedPlan.dataBenefit ? ` · ${matchedPlan.dataBenefit}` : ''}
                  </strong>
                </div>
              ) : null}
              <div className="summary-row">
                <span>Amount</span>
                <strong>{numAmount > 0 ? inr(numAmount) : '—'}</strong>
              </div>
              <div className="summary-row">
                <span>You earn</span>
                <strong style={{ color: 'var(--success)' }}>{preview ? `+ ${inr(preview.commissionAmount)}` : '—'}</strong>
              </div>
              <div className="summary-total">
                <span>Wallet debit</span>
                <span className="tabular-nums">{preview ? inr(preview.deductedAmount) : numAmount > 0 ? inr(numAmount) : '—'}</span>
              </div>
            </div>
            {preview && preview.commissionAmount > 0 ? (
              <div className="earn-banner" style={{ marginTop: '0.9rem' }}>
                <Sparkles size={16} />
                You earn {inr(preview.commissionAmount)} on this payment
              </div>
            ) : null}
          </section>

          <section className="panel" style={{ background: 'var(--surface-secondary)' }}>
            <div className="stack" style={{ gap: '0.6rem' }}>
              <div className="trust-strip">
                <ShieldCheck size={16} />
                Money is debited only for successful payments.
              </div>
              <div className="trust-strip">
                <Wallet size={16} />
                Failed payments are refunded to your wallet automatically.
              </div>
              <div className="trust-strip">
                <Clock3 size={16} />
                Pending payments update on their own — check Transactions.
              </div>
            </div>
          </section>
        </div>
      </div>

      {receipt ? (
        <Modal title="Payment receipt" onClose={() => setReceipt(null)} maxWidth={440}>
          <div className="receipt-hero">
            <span className={`receipt-status-icon ${receiptTone(receipt.status)}`}>
              {receiptTone(receipt.status) === 'ok' ? (
                <CheckCircle2 size={30} />
              ) : receiptTone(receipt.status) === 'fail' ? (
                <XCircle size={30} />
              ) : (
                <Clock3 size={30} />
              )}
            </span>
            <strong style={{ fontSize: '0.95rem' }}>
              {receiptTone(receipt.status) === 'ok'
                ? 'Payment successful'
                : receiptTone(receipt.status) === 'fail'
                  ? 'Payment failed'
                  : 'Payment is processing'}
            </strong>
            <span className="receipt-amount">{inr(receipt.requestAmount)}</span>
            <span className="muted-text" style={{ fontSize: '0.8rem' }}>
              {serviceLabel(receipt.transactionType)}
              {receipt.operatorId ? ` · ${operatorLabel(receipt.operatorId)}` : ''}
            </span>
          </div>

          {receiptTone(receipt.status) === 'fail' && receipt.failureReasonMessage ? (
            <div className="error-box">{receipt.failureReasonMessage}</div>
          ) : null}

          <div className="receipt-rows">
            <div className="receipt-row">
              <span>Receipt no.</span>
              <code>{receipt.transactionIdDisplay}</code>
            </div>
            <div className="receipt-row">
              <span>{receipt.transactionType?.startsWith('DMT') ? 'Account' : 'Number'}</span>
              <strong>{receipt.accountNumber || '—'}</strong>
            </div>
            {receipt.accountName ? (
              <div className="receipt-row">
                <span>Name</span>
                <strong>{receipt.accountName}</strong>
              </div>
            ) : null}
            <div className="receipt-row">
              <span>You earned</span>
              <strong style={{ color: 'var(--success)' }}>
                {inr(receipt.realizedCommissionAmount ?? receipt.quotedCommissionAmount)}
              </strong>
            </div>
            <div className="receipt-row">
              <span>Wallet debit</span>
              <strong>{inr(receipt.finalDeductedAmount ?? receipt.quotedDeductedAmount)}</strong>
            </div>
            {receipt.providerTransactionId ? (
              <div className="receipt-row">
                <span>Operator ref.</span>
                <span>{receipt.providerTransactionId}</span>
              </div>
            ) : null}
            <div className="receipt-row">
              <span>Date &amp; time</span>
              <span>{formatDateTime(receipt.createdAt)}</span>
            </div>
          </div>

          <div className="receipt-brand">
            <NextGenLogo size={20} />
            {branding.brandName} · 100% Safe &amp; Secured
          </div>

          <div className="modal-actions no-print" style={{ flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-whatsapp btn-sm" onClick={() => handleWhatsAppShare(receipt)}>
              <MessageCircle size={14} />
              WhatsApp
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleShareReceipt(receipt)}>
              <Share2 size={14} />
              Share
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
              <Printer size={14} />
              Print
            </button>
            <button type="button" className="btn btn-obsidian btn-sm" onClick={() => setReceipt(null)}>
              Done
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
