import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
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
import { Modal, NextGenLogo } from '../components'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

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
      setResetError(err instanceof Error ? err.message : 'Failed to update security credentials')
    } finally {
      setResetSaving(false)
    }
  }

  useEffect(() => {
    fetchUnreadCount()
      .then((d) => setUnread(d.unreadCount))
      .catch(() => setUnread(0))
  }, [])

  useEffect(() => {
    if (user?.tenantId) {
      void loadBranding(user.tenantId)
    }
  }, [user?.tenantId, loadBranding, location.pathname])

  useEffect(() => {
    if (location.pathname.startsWith('/services')) {
      setServicesExpanded(true)
    }
  }, [location.pathname])

  const isAdmin = user?.role === 'ADMIN'
  const isDistributor = user?.role === 'DISTRIBUTOR'
  const isRetailer = user?.role === 'RETAILER' || user?.role === 'STAFF'
  const initials = (user?.fullName || user?.username || 'NP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (quickSearch.trim()) {
      navigate('/transactions')
    }
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo-badge" style={{ background: branding.logoUrl ? 'transparent' : 'rgba(255,255,255,0.1)' }}>
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.brandName} />
            ) : (
              <NextGenLogo size={32} />
            )}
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
            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: 'none' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav">
          <NavLink
            to="/"
            end
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="nav-link-inner">
              <LayoutDashboard size={17} />
              <span>Dashboard</span>
            </span>
          </NavLink>

          {isRetailer ? (
            <>
              <div>
                <NavLink
                  to="/services"
                  onClick={() => {
                    setServicesExpanded((v) => !v)
                    setDrawerOpen(false)
                  }}
                  className={({ isActive }) => (isActive ? 'active' : undefined)}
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
                    <Link to="/services?tab=MOBILE" onClick={() => setDrawerOpen(false)}>
                      Mobile Recharge
                    </Link>
                    <Link to="/services?tab=DTH" onClick={() => setDrawerOpen(false)}>
                      DTH Recharge
                    </Link>
                    <Link to="/services?tab=BBPS" onClick={() => setDrawerOpen(false)}>
                      BBPS (Bill Pay)
                    </Link>
                    <Link to="/services?tab=DMT" onClick={() => setDrawerOpen(false)}>
                      DMT (Money Transfer)
                    </Link>
                  </div>
                ) : null}
              </div>

              <NavLink
                to="/services?tab=DMT"
                onClick={() => setDrawerOpen(false)}
                className={() => (location.search.includes('tab=DMT') ? 'active' : undefined)}
              >
                <span className="nav-link-inner">
                  <Send size={17} />
                  <span>DMT (Money Transfer)</span>
                </span>
              </NavLink>
            </>
          ) : null}

          <NavLink
            to="/wallet"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="nav-link-inner">
              <Wallet size={17} />
              <span>Wallet &amp; Passbook</span>
            </span>
          </NavLink>

          <NavLink
            to="/transactions"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="nav-link-inner">
              <ReceiptText size={17} />
              <span>Transactions</span>
            </span>
          </NavLink>

          {isAdmin ? (
            <>
              <NavLink
                to="/admin/network"
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                <span className="nav-link-inner">
                  <Network size={17} />
                  <span>Network &amp; Funds</span>
                </span>
              </NavLink>
              <NavLink
                to="/admin/commission"
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                <span className="nav-link-inner">
                  <Percent size={17} />
                  <span>Commission Engine</span>
                </span>
              </NavLink>
              <NavLink
                to="/admin/settings"
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                <span className="nav-link-inner">
                  <Palette size={17} />
                  <span>Branding &amp; Rules</span>
                </span>
              </NavLink>
            </>
          ) : null}

          {isDistributor ? (
            <NavLink
              to="/distributor"
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              <span className="nav-link-inner">
                <Network size={17} />
                <span>Distributor Network</span>
              </span>
            </NavLink>
          ) : null}
          <NavLink
            to="/support"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="nav-link-inner">
              <ShieldCheck size={17} />
              <span>Support &amp; KYC</span>
            </span>
          </NavLink>

          <NavLink
            to="/profile"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="nav-link-inner">
              <Bell size={17} />
              <span>Notifications</span>
            </span>
            {unread > 0 ? <span className="badge badge-magenta">{unread}</span> : null}
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="tenant-powered-card">
            <div className="brand-logo-badge" style={{ width: 32, height: 32, background: 'rgba(255,255,255,0.12)' }}>
              {branding.logoUrl ? (
                <img src={branding.logoUrl} alt={branding.brandName} />
              ) : (
                <NextGenLogo size={24} />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <strong>{branding.brandName}</strong>
              <span>
                {user?.role === 'RETAILER'
                  ? 'Verified Merchant'
                  : user?.role === 'DISTRIBUTOR'
                    ? 'Distributor Partner'
                    : `${user?.role} · ${user?.tenantId}`}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sidebar-ghost"
            style={{ width: '100%' }}
            onClick={() => void logout()}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div className="topbar-title">
                {getGreeting()}, {user?.fullName || user?.username}
              </div>
              <div className="topbar-sub">
                {user?.role} · {branding.brandName}
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <form className="topbar-search" onSubmit={handleSearchSubmit}>
              <Search size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
              <input
                placeholder="Search transactions, mobile…"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
              />
            </form>

            <Link to="/profile" className="icon-btn" aria-label="Notifications">
              <Bell size={18} />
              {unread > 0 ? <span className="icon-btn-dot">{unread}</span> : null}
            </Link>

            <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <div className="topbar-avatar" title={user?.fullName || user?.username}>
                {initials}
              </div>
              <div className="desktop-only" style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{user?.fullName || user?.username}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{user?.role}</div>
              </div>
            </Link>
          </div>
        </header>

        <main className="main">
          {branding.transactionsEnabled === false ? (
            <div className="error-box" style={{ marginBottom: '1rem' }}>
              {isAdmin
                ? 'Services are temporarily paused for your organization — all financial transactions, wallet top-ups, and transfers are locked. Please contact Super Admin / Platform Support to restore services.'
                : 'Services are temporarily unavailable for your account — recharges, bill payments, and wallet requests are paused. Please contact your Admin for assistance.'}
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile Navigation">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Home size={19} />
          <span>Home</span>
        </NavLink>
        {isRetailer ? (
          <NavLink to="/services" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <Smartphone size={19} />
            <span>Recharge</span>
          </NavLink>
        ) : isAdmin ? (
          <NavLink to="/admin/network" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <Network size={19} />
            <span>Network</span>
          </NavLink>
        ) : (
          <NavLink to="/distributor" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <Network size={19} />
            <span>Network</span>
          </NavLink>
        )}
        <NavLink to="/wallet" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Wallet size={19} />
          <span>Wallet</span>
        </NavLink>
        <NavLink
          to={isAdmin ? '/admin/commission' : '/transactions'}
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          {isAdmin ? <Percent size={19} /> : <ReceiptText size={19} />}
          <span>{isAdmin ? 'Slabs' : 'Txns'}</span>
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <UserCircle2 size={19} />
          <span>Account</span>
        </NavLink>
      </nav>

      {mustResetSecurity ? (
        <Modal
          title="Complete Security Setup"
          onClose={() => undefined}
          maxWidth={460}
        >
          <div className="security-verify-box" style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
            <div className="stat-icon purple" style={{ flexShrink: 0 }}>
              <ShieldCheck size={18} />
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 2 }}>
                Update Temporary Credentials
              </strong>
              For your account protection, set a personal password and 4–6 digit Transaction PIN before continuing.
            </div>
          </div>
          {resetError ? <div className="error-box">{resetError}</div> : null}
          <form onSubmit={handleForcedSecurityReset}>
            <div className="form-field" style={{ marginBottom: '0.8rem' }}>
              <label>Temporary Password</label>
              <input
                className="input"
                type="password"
                required
                value={currPw}
                onChange={(e) => setCurrPw(e.target.value)}
                placeholder="Enter temporary password"
              />
            </div>
            {user?.mustChangePassword ? (
              <div className="form-field" style={{ marginBottom: '0.8rem' }}>
                <label>New Password (min 8 chars)</label>
                <input
                  className="input"
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Create a strong password"
                />
              </div>
            ) : null}
            {user?.mustChangeTpin ? (
              <div className="form-field" style={{ marginBottom: '1rem' }}>
                <label>New Transaction PIN (4–6 digits)</label>
                <input
                  className="input"
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  maxLength={6}
                  pattern="[0-9]{4,6}"
                  value={newTpin}
                  onChange={(e) => setNewTpin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Choose your secret T-PIN"
                />
              </div>
            ) : null}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
                Sign out
              </button>
              <button type="submit" className="btn btn-primary" disabled={resetSaving}>
                <KeyRound size={15} />
                {resetSaving ? 'Saving…' : 'Update & Continue'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
