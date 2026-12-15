import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { fetchUnreadCount } from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'

export function PortalLayout() {
  const { user, logout } = useAuth()
  const { branding } = useBranding()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    fetchUnreadCount()
      .then((d) => setUnread(d.unreadCount))
      .catch(() => setUnread(0))
  }, [])

  const isDistributor = user?.role === 'DISTRIBUTOR'

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-mark">
            {branding.brandName}<span>Pay</span>
          </div>
          <div className="brand-sub">{branding.businessName}</div>
        </div>

        <nav className="nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : undefined)}>
            Dashboard
          </NavLink>
          <NavLink to="/services" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            Recharge &amp; Bill Pay
          </NavLink>
          <NavLink to="/wallet" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            Wallet &amp; Passbook
          </NavLink>
          <NavLink to="/transactions" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            Transactions
          </NavLink>
          {isDistributor ? (
            <NavLink to="/distributor" className={({ isActive }) => (isActive ? 'active' : undefined)}>
              Distributor Network
            </NavLink>
          ) : null}
          <NavLink to="/support" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            Support &amp; KYC
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <span>Notifications &amp; Account</span>
            {unread > 0 ? <span className="badge badge-warn">{unread}</span> : null}
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <strong>{user?.fullName || user?.username}</strong>
            <span>
              {user?.role} · {user?.tenantId}
            </span>
          </div>
          <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={() => void logout()}>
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
