import { useEffect, useState, type FormEvent } from 'react'
import { Bell, Building2, Check, CheckCheck, KeyRound, Megaphone, User } from 'lucide-react'
import {
  changePassword,
  fetchTpinStatus,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  setTpin,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import { useBranding } from '../auth/BrandingContext'
import type { NotificationItem, TpinStatus } from '../types/api'

export function ProfilePage() {
  const { user } = useAuth()
  const { branding } = useBranding()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [tpinStatus, setTpinStatus] = useState<TpinStatus | null>(null)
  const [tpinPassword, setTpinPassword] = useState('')
  const [newTpin, setNewTpin] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    try {
      const [page, tpin] = await Promise.all([
        listNotifications(),
        fetchTpinStatus().catch(() => null),
      ])
      setNotifications(page.content)
      setTpinStatus(tpin)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    try {
      await changePassword(currentPassword, newPassword)
      setNotice('Password changed successfully.')
      setCurrentPassword('')
      setNewPassword('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Password change failed')
    }
  }

  async function handleSaveTpin(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    try {
      await setTpin(tpinPassword, newTpin)
      setNotice('Transaction PIN (T-PIN) updated successfully.')
      setTpinPassword('')
      setNewTpin('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'T-PIN update failed')
    }
  }

  async function handleReadAll() {
    await markAllNotificationsRead()
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notifications &amp; Account</h1>
          <p>Manage your account details, security PIN, and notifications.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleReadAll()}>
          <CheckCheck size={15} />
          Mark all read
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <h2>Notifications</h2>
            <span className="badge badge-info">
              <Bell size={12} /> {notifications.filter((n) => !n.isRead).length} unread
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {notifications.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No notifications yet.</p>
            ) : (
              notifications.map((n) => {
                const isPromo =
                  n.notificationType?.toUpperCase().includes('PROMO') ||
                  n.priority?.toUpperCase() === 'PROMO'
                return (
                  <div
                    key={n.id}
                    style={{
                      padding: '0.85rem',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: n.isRead ? 'var(--surface)' : 'var(--surface-secondary)',
                      display: 'flex',
                      gap: '0.75rem',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div className={`stat-icon ${isPromo ? 'magenta' : 'purple'}`}>
                      {isPromo ? <Megaphone size={16} /> : <Bell size={16} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '0.9rem' }}>{n.title}</strong>
                        {!n.isRead ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => void markNotificationRead(n.id).then(load)}
                          >
                            <Check size={13} />
                            Mark read
                          </button>
                        ) : null}
                      </div>
                      {n.body ? (
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', marginTop: 4 }}>
                          {n.body}
                        </div>
                      ) : null}
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem', alignItems: 'center' }}>
                        {isPromo ? <span className="badge badge-magenta">Promotion</span> : null}
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <section className="panel">
            <div className="panel-header">
              <h2>Account Profile</h2>
              <div className="stat-icon purple"><User size={16} /></div>
            </div>
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
              <div className="receipt-row"><span>Full Name</span><strong>{user?.fullName}</strong></div>
              <div className="receipt-row"><span>Username</span><strong>@{user?.username}</strong></div>
              <div className="receipt-row"><span>Role</span><span className="badge badge-info">{user?.role}</span></div>
              <div className="receipt-row"><span>Partner ID</span><code>{user?.tenantId}</code></div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Business Details</h2>
              <div className="stat-icon gold"><Building2 size={16} /></div>
            </div>
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
              <div className="receipt-row"><span>Brand Name</span><strong>{branding.brandName}</strong></div>
              <div className="receipt-row"><span>Business Name</span><strong>{branding.businessName}</strong></div>
              {branding.contactEmail ? (
                <div className="receipt-row"><span>Support Email</span><strong>{branding.contactEmail}</strong></div>
              ) : null}
              {branding.contactPhone ? (
                <div className="receipt-row"><span>Support Phone</span><strong>{branding.contactPhone}</strong></div>
              ) : null}
            </div>
          </section>

          <form className="panel" onSubmit={handleChangePassword}>
            <div className="panel-header">
              <h2>Change Password</h2>
              <div className="stat-icon purple"><KeyRound size={16} /></div>
            </div>
            <div className="form-field" style={{ marginBottom: '0.85rem' }}>
              <label>Current Password</label>
              <input
                className="input"
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ marginBottom: '1rem' }}>
              <label>New Password (min 8 chars)</label>
              <input
                className="input"
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Update Password
            </button>
          </form>

          <form className="panel" onSubmit={handleSaveTpin}>
            <div className="panel-header">
              <h2>Transaction PIN (T-PIN)</h2>
              <span className={tpinStatus?.hasTpin ? 'badge badge-ok' : 'badge badge-warn'}>
                {tpinStatus?.hasTpin ? 'Configured' : 'Not Set'}
              </span>
            </div>
            <div className="form-field" style={{ marginBottom: '0.85rem' }}>
              <label>Current Login Password</label>
              <input
                className="input"
                required
                type="password"
                value={tpinPassword}
                onChange={(e) => setTpinPassword(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ marginBottom: '1rem' }}>
              <label>4–6 Digit Numeric T-PIN</label>
              <input
                className="input"
                required
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4,6}"
                minLength={4}
                maxLength={6}
                value={newTpin}
                onChange={(e) => setNewTpin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 4–6 digit PIN"
              />
            </div>
            <button type="submit" className="btn btn-obsidian" style={{ width: '100%', borderRadius: 999 }}>
              {tpinStatus?.hasTpin ? 'Reset T-PIN' : 'Set T-PIN'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
