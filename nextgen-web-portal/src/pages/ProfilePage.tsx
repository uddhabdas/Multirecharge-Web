import { useEffect, useState, type FormEvent } from 'react'
import {
  changePassword,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/portal'
import { useAuth } from '../auth/AuthContext'
import type { NotificationItem } from '../types/api'

export function ProfilePage() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    try {
      const page = await listNotifications()
      setNotifications(page.content)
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
        </div>
      </div>
    </div>
  )
}
