import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Network,
  Palette,
  Percent,
  ReceiptText,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  UserCircle2,
  Wallet,
  X,
} from 'lucide-react'
import { changePassword, fetchUnreadCount, setTpin } from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import { Modal, NextGenLogo, roleLabel, TpinInput } from '../components'
import { NoticeProvider } from '../components/NoticeCenter'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const PAGE_TITLES: Array<[string, string]> = [
  ['/services', 'Recharge & Bill Pay'],
  ['/wallet', 'Wallet & Passbook'],
  ['/transactions', 'Transactions'],
  ['/distributor', 'My Network'],
  ['/admin/network', 'Network & Funds'],
  ['/admin/commission', 'Commission Slabs'],
  ['/admin/notices', 'Notices'],
  ['/admin/settings', 'Services & Branding'],
  ['/support', 'Support & KYC'],
  ['/profile', 'Account'],
]

export function PortalLayout() {
  const { user, logout, clearForcedResets } = useAuth()
  const { branding, loadBranding } = useBranding()
  const navigate = useNavigate()
  const location = useLocation()
  const [unread, setUnread] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [quickSearch, setQuickSearch] = useState('')
  const [servicesExpanded, setServicesExpanded] = useState(location.pathname.startsWith('/services'))

  const [currPw, setCurrPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [newTpin, setNewTpin] = useState('')
  const [resetError, setResetError] = useState<string | null>(null)
  const [resetSaving, setResetSaving] = useState(false)

  const mustResetSecurity = Boolean(user?.mustChangePassword || user?.mustChangeTpin)

  async function handleForcedSecurityReset(e: FormEvent) {
    e.preventDefault()
    setResetError(null)
    if (user?.mustChangeTpin && !/^\d{4,6}$/.test(newTpin)) {
      setResetError('Your Transaction PIN must be 4 to 6 digits.')
      return
    }
    setResetSaving(true)
    try {
      let activePassword = currPw
      if (user?.mustChangePassword) {
        await changePassword(currPw, newPw)
        activePassword = newPw
      }
      if (user?.mustChangeTpin) {
        await setTpin(activePassword, newTpin)
      }
      clearForcedResets('both')
      setCurrPw('')
      setNewPw('')
      setNewTpin('')
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not update your details. Please try again.')
    } finally {
      setResetSaving(false)
    }
  }

  useEffect(() => {
    fetchUnreadCount()
      .then((d) => setUnread(d.unreadCount))
      .catch(() => setUnread(0))
  }, [location.pathname])

  useEffect(() => {
    if (user?.tenantId) {
      void loadBranding(user.tenantId)
    }
  }, [user?.tenantId, loadBranding, location.pathname])

  useEffect(() => {
    if (location.pathname.startsWith('/services')) {
      setServicesExpanded(true)
    }
    setDrawerOpen(false)
  }, [location.pathname, location.search])

  const isAdmin = user?.role === 'ADMIN'
  const isDistributor = user?.role === 'DISTRIBUTOR'
  const isRetailer = user?.role === 'RETAILER' || user?.role === 'STAFF'
  const noticesEnabled =
    !mustResetSecurity && (user?.role === 'RETAILER' || user?.role === 'DISTRIBUTOR' || user?.role === 'ADMIN')
  const displayName = user?.fullName || user?.username || 'Partner'
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const isHome = location.pathname === '/'
  const pageTitle = PAGE_TITLES.find(([prefix]) => location.pathname.startsWith(prefix))?.[1] ?? branding.brandName

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    const q = quickSearch.trim()
    navigate(q ? `/transactions?search=${encodeURIComponent(q)}` : '/transactions')
  }

  const navClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'active' : undefined)
  const activeServiceTab = new URLSearchParams(location.search).get('tab')

  return (
    <NoticeProvider enabled={noticesEnabled}>
      <div className="app-shell">
        <div className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`} onClick={() => setDrawerOpen(false)} />

        <aside className={`sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Main navigation">
          <div className="brand">
            <div className="brand-logo-badge">
              {branding.logoUrl ? <img src={branding.logoUrl} alt={branding.brandName} /> : <NextGenLogo size={38} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="brand-mark">{branding.brandName}</div>
              <div className="brand-sub">{branding.businessName}</div>
            </div>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
            >
              <X size={18} />
            </button>
          </div>

          <nav className="nav">
            <NavLink to="/" end className={navClass}>
              <span className="nav-link-inner">
                <LayoutDashboard size={17} />
                <span>Home</span>
              </span>
            </NavLink>

            {isRetailer ? (
              <>
                <div className="nav-section-label">Services</div>
                <div>
                  <NavLink
                    to="/services"
                    onClick={() => setServicesExpanded((v) => !v)}
                    className={() => (location.pathname.startsWith('/services') && activeServiceTab !== 'DMT' ? 'active' : undefined)}
                  >
                    <span className="nav-link-inner">
                      <Smartphone size={17} />
                      <span>Recharge &amp; Bill Pay</span>
                    </span>
                    <ChevronDown
                      size={15}
                      style={{
                        transform: servicesExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 160ms ease',
                      }}
                    />
                  </NavLink>
                  {servicesExpanded ? (
                    <div className="nav-sublinks">
                      <Link to="/services?tab=MOBILE" className={activeServiceTab === 'MOBILE' ? 'active-sub' : undefined}>
                        Mobile Recharge
                      </Link>
                      <Link to="/services?tab=DTH" className={activeServiceTab === 'DTH' ? 'active-sub' : undefined}>
                        DTH Recharge
                      </Link>
                      <Link to="/services?tab=BBPS" className={activeServiceTab === 'BBPS' ? 'active-sub' : undefined}>
                        Bill Payments
                      </Link>
                    </div>
                  ) : null}
                </div>

                <NavLink
                  to="/services?tab=DMT"
                  className={() => (location.pathname.startsWith('/services') && activeServiceTab === 'DMT' ? 'active' : undefined)}
                >
                  <span className="nav-link-inner">
                    <Send size={17} />
                    <span>Money Transfer</span>
                  </span>
                </NavLink>
              </>
            ) : null}

            <div className="nav-section-label">Money</div>
            <NavLink to="/wallet" className={navClass}>
              <span className="nav-link-inner">
                <Wallet size={17} />
                <span>Wallet &amp; Passbook</span>
              </span>
            </NavLink>
            <NavLink to="/transactions" className={navClass}>
              <span className="nav-link-inner">
                <ReceiptText size={17} />
                <span>Transactions</span>
              </span>
            </NavLink>

            {isAdmin ? (
              <>
                <div className="nav-section-label">Business</div>
                <NavLink to="/admin/network" className={navClass}>
                  <span className="nav-link-inner">
                    <Network size={17} />
                    <span>Network &amp; Funds</span>
                  </span>
                </NavLink>
                <NavLink to="/admin/commission" className={navClass}>
                  <span className="nav-link-inner">
                    <Percent size={17} />
                    <span>Commission Slabs</span>
                  </span>
                </NavLink>
                <NavLink to="/admin/notices" className={navClass}>
                  <span className="nav-link-inner">
                    <Megaphone size={17} />
                    <span>Notices</span>
                  </span>
                </NavLink>
                <NavLink to="/admin/settings" className={navClass}>
                  <span className="nav-link-inner">
                    <Palette size={17} />
                    <span>Services &amp; Branding</span>
                  </span>
                </NavLink>
              </>
            ) : null}

            {isDistributor ? (
              <>
                <div className="nav-section-label">Network</div>
                <NavLink to="/distributor" className={navClass}>
                  <span className="nav-link-inner">
                    <Network size={17} />
                    <span>My Network</span>
                  </span>
                </NavLink>
              </>
            ) : null}

            <div className="nav-section-label">Help</div>
            <NavLink to="/support" className={navClass}>
              <span className="nav-link-inner">
                <ShieldCheck size={17} />
                <span>Support &amp; KYC</span>
              </span>
            </NavLink>
            <NavLink to="/profile" className={navClass}>
              <span className="nav-link-inner">
                <Bell size={17} />
                <span>Alerts &amp; Account</span>
              </span>
              {unread > 0 ? <span className="badge badge-magenta">{unread}</span> : null}
            </NavLink>
          </nav>

          <div className="sidebar-footer">
            <div className="tenant-powered-card">
              <div className="topbar-avatar" style={{ width: 34, height: 34, fontSize: '0.74rem' }}>
                {initials}
              </div>
              <div style={{ minWidth: 0 }}>
                <strong>{displayName}</strong>
                <span>{roleLabel(user?.role)}</span>
              </div>
            </div>
            <button type="button" className="btn btn-sidebar-ghost btn-sm" style={{ width: '100%' }} onClick={() => void logout()}>
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </aside>

        <div className="main-wrapper">
          <header className="topbar">
            <div className="topbar-left">
              <button type="button" className="mobile-menu-btn" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
                <Menu size={20} />
              </button>
              <div style={{ minWidth: 0 }}>
                <div className="topbar-title">
                  <span className="desktop-only">
                    {getGreeting()}, {displayName.split(' ')[0]}
                  </span>
                  <span className="mobile-only">{isHome ? `${getGreeting()}, ${displayName.split(' ')[0]}` : pageTitle}</span>
                </div>
                <div className="topbar-sub">
                  {roleLabel(user?.role)} · {branding.brandName}
                </div>
              </div>
            </div>

            <div className="topbar-right">
              <form className="topbar-search" onSubmit={handleSearchSubmit} role="search">
                <Search size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                <input
                  placeholder="Search mobile, account or receipt no."
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  aria-label="Search transactions"
                />
              </form>

              <Link to="/profile" className="icon-btn" aria-label={unread > 0 ? `${unread} unread alerts` : 'Alerts'}>
                <Bell size={18} />
                {unread > 0 ? <span className="icon-btn-dot">{unread > 99 ? '99+' : unread}</span> : null}
              </Link>

              <Link to="/profile" className="desktop-only" style={{ alignItems: 'center', gap: '0.55rem', display: 'flex' }}>
                <div className="topbar-avatar" title={displayName}>
                  {initials}
                </div>
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{displayName}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{roleLabel(user?.role)}</div>
                </div>
              </Link>
            </div>
          </header>

          <main className="main">
            {branding.transactionsEnabled === false ? (
              <div className="error-box">
                {isAdmin
                  ? 'Services are paused for your business right now. Payments, top-ups and transfers are on hold — please contact NexPay support to restore them.'
                  : 'Services are paused for your account right now. Recharges, bill payments and wallet requests are on hold — please contact your admin.'}
              </div>
            ) : null}
            <Outlet />
          </main>
        </div>

        <nav className="bottom-nav" aria-label="Quick navigation">
          <NavLink to="/" end className={navClass}>
            <Home size={19} />
            <span>Home</span>
          </NavLink>
          {isRetailer ? (
            <NavLink to="/services" className={navClass}>
              <Smartphone size={19} />
              <span>Recharge</span>
            </NavLink>
          ) : (
            <NavLink to={isAdmin ? '/admin/network' : '/distributor'} className={navClass}>
              <Network size={19} />
              <span>Network</span>
            </NavLink>
          )}
          <NavLink to="/wallet" className={navClass}>
            <Wallet size={19} />
            <span>Wallet</span>
          </NavLink>
          {isAdmin ? (
            <NavLink to="/admin/notices" className={navClass}>
              <Megaphone size={19} />
              <span>Notices</span>
            </NavLink>
          ) : (
            <NavLink to="/transactions" className={navClass}>
              <ReceiptText size={19} />
              <span>History</span>
            </NavLink>
          )}
          <NavLink to="/profile" className={navClass}>
            <UserCircle2 size={19} />
            <span>Account</span>
          </NavLink>
        </nav>

        {mustResetSecurity ? (
          <Modal title="Secure your account" onClose={() => undefined} maxWidth={460} dismissible={false}>
            <div className="info-box">
              <ShieldCheck size={18} style={{ flexShrink: 0 }} />
              <span>
                You signed in with temporary details. Set your own password
                {user?.mustChangeTpin ? ' and a 4–6 digit Transaction PIN' : ''} to continue.
              </span>
            </div>
            {resetError ? <div className="error-box">{resetError}</div> : null}
            <form onSubmit={handleForcedSecurityReset} className="stack">
              <div className="form-field">
                <label htmlFor="reset-current">Temporary password</label>
                <input
                  id="reset-current"
                  className="input"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currPw}
                  onChange={(e) => setCurrPw(e.target.value)}
                  placeholder="Password shared with you"
                />
              </div>
              {user?.mustChangePassword ? (
                <div className="form-field">
                  <label htmlFor="reset-new">New password</label>
                  <input
                    id="reset-new"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="At least 8 characters"
                  />
                </div>
              ) : null}
              {user?.mustChangeTpin ? (
                <div className="form-field">
                  <label>New Transaction PIN</label>
                  <TpinInput value={newTpin} onChange={setNewTpin} />
                  <span className="field-hint">You’ll use this PIN to approve every payment.</span>
                </div>
              ) : null}
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
                  Sign out
                </button>
                <button type="submit" className="btn btn-obsidian" disabled={resetSaving}>
                  <KeyRound size={15} />
                  {resetSaving ? 'Saving…' : 'Save & continue'}
                </button>
              </div>
            </form>
          </Modal>
        ) : null}
      </div>
    </NoticeProvider>
  )
}
