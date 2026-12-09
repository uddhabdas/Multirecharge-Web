import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Building2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  PlugZap,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { NextGenLogo } from '../components'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tenants', label: 'Tenants', icon: Building2 },
  { to: '/users', label: 'Users & Wallets', icon: Users },
  { to: '/fund-requests', label: 'Fund Requests', icon: CreditCard },
  { to: '/providers', label: 'Providers', icon: PlugZap },
  { to: '/commission', label: 'Commission', icon: Percent },
  { to: '/reports', label: 'Reports & Audit', icon: BarChart3 },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const initials = (user?.fullName || user?.username || 'SA')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="brand">
          <NextGenLogo size={38} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-mark">NextGen Pay</div>
            <div className="brand-sub">Super Admin Console</div>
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
          {links.map((link) => {
            const Icon = link.icon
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
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <strong>{user?.fullName || user?.username}</strong>
            <span>
              {user?.role} · {user?.tenantId}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sidebar-ghost"
            onClick={() => void logout()}
            style={{ width: '100%' }}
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
            <div>
              <div className="topbar-title">Platform Control Center</div>
              <div className="topbar-sub">Multi-Tenant Fintech Operations</div>
            </div>
          </div>

          <div className="topbar-right">
            <span className="badge badge-info">
              <Activity size={13} />
              Admin Session
            </span>
            <div className="topbar-avatar" title={user?.fullName || user?.username}>
              {initials}
            </div>
          </div>
        </header>

        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
