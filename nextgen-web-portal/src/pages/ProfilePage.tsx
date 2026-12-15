import { useEffect, useState, type FormEvent } from 'react'
import {
  changePassword,
  fetchTpinStatus,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  setTpin,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import type { NotificationItem, TpinStatus } from '../types/api'

export function ProfilePage() {
  const { user } = useAuth()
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
          <p>Account profile, security settings, and real-time alerts.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleReadAll()}>
          Mark all read
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      <div className="grid-2">
        <section className="panel">
          <h2>Notifications</h2>
          <div className="stack">
            {notifications.length === 0 ? (
              <p className="muted">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: n.isRead ? 'transparent' : 'rgba(20, 184, 166, 0.08)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{n.title}</strong>
                    {!n.isRead ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void markNotificationRead(n.id).then(load)}
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                  <div className="muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>{n.body}</div>
                </div>
              ))
            )}
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <h2>Profile</h2>
            <div className="kv-row"><span>Full Name</span><strong>{user?.fullName}</strong></div>
            <div className="kv-row"><span>Username</span><strong>@{user?.username}</strong></div>
            <div className="kv-row"><span>Role</span><strong>{user?.role}</strong></div>
            <div className="kv-row"><span>Tenant</span><strong>{user?.tenantId}</strong></div>
          </section>

          <form className="panel" onSubmit={handleChangePassword}>
            <h2>Change Password</h2>
            <div className="field">
              <label>Current Password</label>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="field">
              <label>New Password (min 8 chars)</label>
              <input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">Update Password</button>
          </form>

          <form className="panel" onSubmit={handleSaveTpin}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ margin: 0 }}>Transaction PIN (T-PIN)</h2>
              <span className={tpinStatus?.hasTpin ? 'badge badge-ok' : 'badge badge-warn'}>
                {tpinStatus?.hasTpin ? 'Configured' : 'Not Set'}
              </span>
            </div>
            <div className="field">
              <label>Current Login Password</label>
              <input
                required
                type="password"
                value={tpinPassword}
                onChange={(e) => setTpinPassword(e.target.value)}
              />
            </div>
            <div className="field">
              <label>4-6 Digit Numeric T-PIN</label>
              <input
                required
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4,6}"
                minLength={4}
                maxLength={6}
                value={newTpin}
                onChange={(e) => setNewTpin(e.target.value)}
                placeholder="e.g. 246810"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              {tpinStatus?.hasTpin ? 'Reset T-PIN' : 'Set T-PIN'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
