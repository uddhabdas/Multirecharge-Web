import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  Megaphone,
  Palette,
  Phone,
  ReceiptText,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react'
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
import { Modal, roleLabel, TpinInput, useToast } from '../components'
import type { NotificationItem, TpinStatus } from '../types/api'

export function ProfilePage() {
  const { user, logout } = useAuth()
  const { branding } = useBranding()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [tab, setTab] = useState<'account' | 'alerts'>('account')
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [tpinStatus, setTpinStatus] = useState<TpinStatus | null>(null)

  const [tpinPassword, setTpinPassword] = useState('')
  const [showTpinPw, setShowTpinPw] = useState(false)
  const [newTpin, setNewTpin] = useState('')
  const [savingTpin, setSavingTpin] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showCurrPw, setShowCurrPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [savingPw, setSavingPw] = useState(false)

  const [copiedId, setCopiedId] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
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
      // ignore transient alert load error
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSavingPw(true)
    try {
      await changePassword(currentPassword, newPassword)
      setNotice('Login password updated successfully.')
      showToast('Password updated', 'success')
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password')
    } finally {
      setSavingPw(false)
    }
  }

  async function handleSaveTpin(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!/^\d{4,6}$/.test(newTpin)) {
      setError('Enter a valid 4 to 6 digit numeric Transaction PIN.')
      return
    }
    setSavingTpin(true)
    try {
      await setTpin(tpinPassword, newTpin)
      setNotice('Transaction PIN updated successfully.')
      showToast('Transaction PIN updated', 'success')
      setTpinPassword('')
      setNewTpin('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update Transaction PIN')
    } finally {
      setSavingTpin(false)
    }
  }

  async function handleReadAll() {
    await markAllNotificationsRead()
    showToast('All alerts marked read', 'success')
    await load()
  }

  function handleCopyUserId() {
    if (!user?.username) return
    void navigator.clipboard?.writeText(user.username)
    setCopiedId(true)
    showToast('User ID copied', 'success')
    setTimeout(() => setCopiedId(false), 2000)
  }

  const displayName = user?.fullName || user?.username || 'Partner'
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const unreadCount = notifications.filter((n) => !n.isRead).length
  const isAdmin = user?.role === 'ADMIN'

  return (
    <div className="stack" style={{ gap: '1.1rem' }}>
      {/* Hero Profile Card */}
      <section
        style={{
          background: 'linear-gradient(135deg, #1E2028 0%, #141519 65%, #0F1014 100%)',
          color: '#FFFFFF',
          borderRadius: 24,
          padding: '1.35rem 1.4rem',
          boxShadow: '0 16px 36px rgba(20, 21, 25, 0.16)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: -50,
            top: -60,
            width: 190,
            height: 190,
            borderRadius: '999px',
            background: 'radial-gradient(circle, rgba(247, 201, 72, 0.22) 0%, rgba(247, 201, 72, 0) 70%)',
            pointerEvents: 'none',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.95rem', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              background: 'var(--neo-gold-gradient)',
              color: '#141519',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '1.2rem',
              flexShrink: 0,
              boxShadow: '0 8px 18px rgba(247, 201, 72, 0.28)',
            }}
          >
            {initials || <User size={22} />}
          </div>

          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 800, color: '#FFFFFF' }}>
                {displayName}
              </h1>
              <span
                style={{
                  background: 'rgba(247, 201, 72, 0.18)',
                  color: '#FCE366',
                  border: '1px solid rgba(247, 201, 72, 0.35)',
                  padding: '0.16rem 0.58rem',
                  borderRadius: 999,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                {roleLabel(user?.role)}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
              <button
                type="button"
                onClick={handleCopyUserId}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  color: '#FFFFFF',
                  padding: '0.26rem 0.65rem',
                  borderRadius: 999,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                }}
                title="Copy login User ID"
              >
                <span>@{user?.username}</span>
                {copiedId ? <Check size={13} color="#4ADE80" /> : <Copy size={12} />}
              </button>

              <span style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.68)' }}>
                {branding.brandName}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setConfirmLogout(true)}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: 999,
            }}
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </section>

      {/* Segmented Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab ${tab === 'account' ? 'active' : ''}`}
            onClick={() => setTab('account')}
          >
            <ShieldCheck size={15} />
            Account &amp; Security
          </button>
          <button
            type="button"
            className={`tab ${tab === 'alerts' ? 'active' : ''}`}
            onClick={() => setTab('alerts')}
          >
            <Bell size={15} />
            Notifications
            {unreadCount > 0 ? (
              <span className="badge badge-magenta" style={{ marginLeft: 4 }}>
                {unreadCount}
              </span>
            ) : null}
          </button>
        </div>

        {tab === 'alerts' && unreadCount > 0 ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleReadAll()}>
            <CheckCheck size={15} />
            Mark all read
          </button>
        ) : null}
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {tab === 'account' ? (
        <div className="stack" style={{ gap: '1.1rem' }}>
          {/* Quick Account Navigation */}
          <section className="panel" style={{ padding: '0.5rem' }}>
            <div style={{ display: 'grid', gap: 2 }}>
              <button
                type="button"
                onClick={() => navigate('/wallet')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.8rem 0.9rem',
                  borderRadius: 14,
                  border: 'none',
                  background: 'transparent',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="stat-icon gold"><Wallet size={16} /></span>
                  <span>
                    <strong style={{ display: 'block', fontSize: '0.92rem' }}>Wallet &amp; Passbook</strong>
                    <span className="muted-text">Check balance, ledger &amp; fund requests</span>
                  </span>
                </span>
                <ChevronRight size={17} color="var(--text-tertiary)" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/support')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.8rem 0.9rem',
                  borderRadius: 14,
                  border: 'none',
                  borderTop: '1px solid var(--border)',
                  background: 'transparent',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="stat-icon green"><FileCheck2 size={16} /></span>
                  <span>
                    <strong style={{ display: 'block', fontSize: '0.92rem' }}>KYC &amp; Support</strong>
                    <span className="muted-text">Documents, verification status &amp; helpdesk</span>
                  </span>
                </span>
                <ChevronRight size={17} color="var(--text-tertiary)" />
              </button>

              <button
                type="button"
                onClick={() => navigate(isAdmin ? '/admin/settings' : '/transactions')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.8rem 0.9rem',
                  borderRadius: 14,
                  border: 'none',
                  borderTop: '1px solid var(--border)',
                  background: 'transparent',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="stat-icon purple">
                    {isAdmin ? <Palette size={16} /> : <ReceiptText size={16} />}
                  </span>
                  <span>
                    <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                      {isAdmin ? 'Services & Branding' : 'Transaction History'}
                    </strong>
                    <span className="muted-text">
                      {isAdmin ? 'Configure providers, modules & theme' : 'Receipts, refunds & status checks'}
                    </span>
                  </span>
                </span>
                <ChevronRight size={17} color="var(--text-tertiary)" />
              </button>
            </div>
          </section>

          {/* Security Center */}
          <div className="grid-2">
            <form className="panel" onSubmit={handleSaveTpin}>
              <div className="panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <div className="stat-icon gold"><LockKeyhole size={16} /></div>
                  <div>
                    <h2 style={{ margin: 0 }}>Transaction PIN (T-PIN)</h2>
                    <span className="muted-text">Required to authorize payments &amp; transfers</span>
                  </div>
                </div>
                <span className={tpinStatus?.hasTpin ? 'badge badge-ok' : 'badge badge-warn'}>
                  {tpinStatus?.hasTpin ? 'Configured' : 'Not Set'}
                </span>
              </div>

              <div className="form-field" style={{ marginBottom: '0.85rem' }}>
                <label>Current Login Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input"
                    required
                    type={showTpinPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={tpinPassword}
                    onChange={(e) => setTpinPassword(e.target.value)}
                    placeholder="Verify with your login password"
                    style={{ paddingRight: '2.5rem', width: '100%' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowTpinPw((v) => !v)}
                    aria-label={showTpinPw ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {showTpinPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: '1rem' }}>
                <label>4–6 Digit Numeric T-PIN</label>
                <TpinInput value={newTpin} onChange={setNewTpin} />
              </div>

              <button
                type="submit"
                className="btn btn-obsidian"
                disabled={savingTpin}
                style={{ width: '100%', borderRadius: 999 }}
              >
                <ShieldCheck size={15} />
                {savingTpin ? 'Saving…' : tpinStatus?.hasTpin ? 'Update T-PIN' : 'Set T-PIN'}
              </button>
            </form>

            <form className="panel" onSubmit={handleChangePassword}>
              <div className="panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <div className="stat-icon purple"><KeyRound size={16} /></div>
                  <div>
                    <h2 style={{ margin: 0 }}>Login Password</h2>
                    <span className="muted-text">Keep your account protected with 8+ characters</span>
                  </div>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: '0.85rem' }}>
                <label>Current Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input"
                    required
                    type={showCurrPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    style={{ paddingRight: '2.5rem', width: '100%' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrPw((v) => !v)}
                    aria-label={showCurrPw ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {showCurrPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: '1rem' }}>
                <label>New Password (min 8 chars)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input"
                    required
                    type={showNewPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    style={{ paddingRight: '2.5rem', width: '100%' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    aria-label={showNewPw ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingPw}
                style={{ width: '100%', borderRadius: 999 }}
              >
                <KeyRound size={15} />
                {savingPw ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* Business & Support Desk */}
          <section className="panel">
            <div className="panel-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <div className="stat-icon gold"><Building2 size={16} /></div>
                <div>
                  <h2 style={{ margin: 0 }}>Business &amp; Helpdesk</h2>
                  <span className="muted-text">Official support details for your account</span>
                </div>
              </div>
            </div>
            <div className="receipt-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
              <div className="receipt-row">
                <span>Brand</span>
                <strong>{branding.brandName}</strong>
              </div>
              <div className="receipt-row">
                <span>Company</span>
                <strong>{branding.businessName}</strong>
              </div>
              {branding.contactPhone ? (
                <div className="receipt-row">
                  <span>Support Helpline</span>
                  <a
                    href={`tel:${branding.contactPhone}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}
                  >
                    <Phone size={13} />
                    {branding.contactPhone}
                  </a>
                </div>
              ) : null}
              {branding.contactEmail ? (
                <div className="receipt-row">
                  <span>Support Email</span>
                  <a
                    href={`mailto:${branding.contactEmail}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}
                  >
                    <Mail size={13} />
                    {branding.contactEmail}
                  </a>
                </div>
              ) : null}
            </div>
          </section>

          {/* Dedicated Bottom Sign Out Card (especially helpful on Mobile/Android Account tab) */}
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmLogout(true)}
            style={{ width: '100%', borderRadius: 16, padding: '0.85rem 1rem', justifyContent: 'center' }}
          >
            <LogOut size={16} />
            Sign Out of Account
          </button>
        </div>
      ) : (
        <section className="panel">
          <div className="panel-header">
            <h2>Notifications &amp; Alerts</h2>
            <span className="badge badge-info">
              <Bell size={12} /> {unreadCount} unread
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
                      padding: '0.9rem',
                      borderRadius: 14,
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
                          {new Date(n.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      )}

      {confirmLogout ? (
        <Modal title="Sign Out" onClose={() => setConfirmLogout(false)} maxWidth={400}>
          <div className="stack">
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Are you sure you want to sign out of <strong>@{user?.username}</strong>?
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmLogout(false)}>
                Stay Signed In
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setConfirmLogout(false)
                  void logout()
                }}
              >
                <LogOut size={15} />
                Sign Out
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
