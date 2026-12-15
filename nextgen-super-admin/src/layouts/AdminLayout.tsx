import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/tenants', label: 'Tenants' },
  { to: '/users', label: 'Users & Wallets' },
  { to: '/fund-requests', label: 'Fund Requests' },
  { to: '/providers', label: 'Providers' },
  { to: '/commission', label: 'Commission' },
  { to: '/support-kyc', label: 'Support & KYC' },
  { to: '/reports', label: 'Reports & Audit' },
]

export function AdminLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            Next<span>Gen</span>
          </div>
          <div className="brand-sub">Super Admin Console</div>
        </div>

        <nav className="nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <strong>{user?.fullName || user?.username}</strong>
            <span>
              {user?.role} · {user?.tenantId}
            </span>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
