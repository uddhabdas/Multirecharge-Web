import { useEffect, useState, type FormEvent } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Percent,
  PlugZap,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { fetchAdminDashboard } from '../api/admin'
import { useAuth } from '../auth/AuthContext'
import { NextGenLogo } from '../components'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tenants', label: 'Tenants', icon: Building2 },
  { to: '/users', label: 'Users & Wallets', icon: Users },
  { to: '/fund-requests', label: 'Fund Requests', icon: CreditCard, badgeKey: 'pendingFunds' as const },
  { to: '/providers', label: 'Providers', icon: PlugZap },
  { to: '/commission', label: 'Commission', icon: Percent },
  { to: '/notices', label: 'Notices to Admins', icon: Megaphone },
  { to: '/support-kyc', label: 'Support & KYC', icon: ShieldCheck },
  { to: '/reports', label: 'Reports & Audit', icon: BarChart3 },
]

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/tenants': 'Tenants',
  '/users': 'Users & Wallets',
  '/fund-requests': 'Fund Requests',
  '/providers': 'Providers & Services',
  '/commission': 'Commission Profiles',
  '/notices': 'Notices to Admins',
  '/support-kyc': 'Support & KYC',
  '/reports': 'Reports & Audit',
}

export function AdminLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [pendingFunds, setPendingFunds] = useState<number>(0)

  useEffect(() => {
    let alive = true
    fetchAdminDashboard()
      .then((d) => {
        if (alive) setPendingFunds(d.pendingFundRequestCount ?? 0)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [location.pathname])

  const fullName = user?.fullName || user?.username || 'Super Admin'
  const firstName = fullName.split(' ')[0]
  const initials = fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const greeting =
    new Date().getHours() < 12
      ? 'Good Morning'
      : new Date().getHours() < 17
        ? 'Good Afternoon'
        : 'Good Evening'

  const isHome = location.pathname === '/'
  const mobileTitle = PAGE_TITLES[location.pathname] || 'Super Admin'

  function handleGlobalSearch(e: FormEvent) {
    e.preventDefault()
    const q = globalSearch.trim()
    if (!q) return
    navigate(`/reports?search=${encodeURIComponent(q)}`)
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="brand">
          <NextGenLogo size={36} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-mark">NexPay</div>
            <div className="brand-sub">Super Admin · by NexTech</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav">
          {links.map((link) => {
            const Icon = link.icon
            const showBadge = link.badgeKey === 'pendingFunds' && pendingFunds > 0
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                <span className="nav-link-inner">
                  <Icon size={17} />
                  <span>{link.label}</span>
                </span>
                {showBadge ? <span className="nav-badge">{pendingFunds}</span> : null}
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-chip-avatar">{initials}</div>
            <div className="user-chip-meta">
              <strong>{fullName}</strong>
              <span>{user?.role === 'SUPER_ADMIN' ? 'Super Admin' : user?.role}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void logout()}
            style={{ width: '100%' }}
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-wrapper">
        {/* Desktop Sticky Topbar */}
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
                {greeting}, {firstName}
              </div>
              <div className="topbar-sub">NexPay platform control center</div>
            </div>
          </div>

          <form className="topbar-search" onSubmit={handleGlobalSearch}>
            <Search size={14} className="search-input-icon" />
            <input
              type="search"
              placeholder="Search tenant, user, transaction, UTR…"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
          </form>

          <div className="topbar-right">
            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate('/fund-requests')}
              aria-label="Pending fund requests"
              title="Pending fund requests"
            >
              <Bell size={17} />
              {pendingFunds > 0 ? <span className="notif-dot">{pendingFunds}</span> : null}
            </button>
            <span className="session-pill desktop-only">
              <span className="session-dot" />
              Admin Session
            </span>
            <div className="topbar-avatar" title={fullName}>
              {initials}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void logout()}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </header>

        {/* Mobile App Header */}
        <header className="mobile-topbar">
          {isHome ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open menu"
                >
                  <Menu size={19} />
                </button>
                <NextGenLogo size={30} />
                <div style={{ minWidth: 0 }}>
                  <div className="brand-mark" style={{ fontSize: '0.95rem' }}>NexPay</div>
                  <div className="brand-sub" style={{ fontSize: '0.68rem', marginTop: 0 }}>Super Admin</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => navigate('/fund-requests')}
                  aria-label="Notifications"
                >
                  <Bell size={17} />
                  {pendingFunds > 0 ? <span className="notif-dot">{pendingFunds}</span> : null}
                </button>
                <div className="topbar-avatar" style={{ width: 32, height: 32, fontSize: '0.72rem' }}>
                  {initials}
                </div>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => navigate(-1)}
                  aria-label="Go back"
                >
                  <ArrowLeft size={18} />
                </button>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.02rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {mobileTitle}
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => navigate('/fund-requests')}
                aria-label="Notifications"
              >
                <Bell size={17} />
                {pendingFunds > 0 ? <span className="notif-dot">{pendingFunds}</span> : null}
              </button>
            </>
          )}
        </header>

        <main className="main">
          <Outlet />
        </main>
      </div>

      {/* Fixed Bottom Navigation (Mobile App) */}
      <nav className="bottom-nav" aria-label="Mobile Admin Navigation">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <LayoutDashboard size={18} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/tenants" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Building2 size={18} />
          <span>Tenants</span>
        </NavLink>
        <NavLink to="/users" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Users size={18} />
          <span>Users</span>
        </NavLink>
        <NavLink to="/fund-requests" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <CreditCard size={18} />
          <span>Funds</span>
        </NavLink>
        <NavLink to="/reports" className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <BarChart3 size={18} />
          <span>Reports</span>
        </NavLink>
      </nav>
    </div>
  )
}
