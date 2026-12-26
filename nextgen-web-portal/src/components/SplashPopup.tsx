import { useEffect, useState } from 'react'
import { useBranding } from '../auth/BrandingContext'
import { NextGenLogo } from './index'

const SESSION_KEY = 'ng_splash_shown'

export function SplashPopup() {
  const { branding } = useBranding()
  const [visible, setVisible] = useState(() => !sessionStorage.getItem(SESSION_KEY))

  useEffect(() => {
    if (!visible) return
    sessionStorage.setItem(SESSION_KEY, '1')
    const timer = setTimeout(() => setVisible(false), 1800)
    return () => clearTimeout(timer)
  }, [visible])

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label={`${branding.brandName} welcome`}
      onClick={() => setVisible(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.9rem',
        padding: '1.5rem',
        background:
          'radial-gradient(520px 360px at 50% 38%, rgba(247, 201, 72, 0.22), transparent 70%), #141519',
        color: '#FFFFFF',
        textAlign: 'center',
        cursor: 'pointer',
        animation: 'npFade 200ms ease',
      }}
    >
      {branding.logoUrl ? (
        <img
          src={branding.logoUrl}
          alt={branding.brandName}
          style={{ width: 76, height: 76, borderRadius: 22, objectFit: 'cover', boxShadow: '0 16px 40px rgba(0,0,0,0.35)' }}
        />
      ) : (
        <div style={{ borderRadius: 22, boxShadow: '0 16px 40px rgba(247, 201, 72, 0.25)' }}>
          <NextGenLogo size={76} />
        </div>
      )}
      <h1
        style={{
          margin: 0,
          fontFamily: 'var(--font-display)',
          fontSize: '2.1rem',
          fontWeight: 800,
          letterSpacing: '-0.03em',
        }}
      >
        {branding.brandName}
      </h1>
      <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.72)' }}>
        Instant Recharge · Bill Pay · Money Transfer
      </p>
      <div
        style={{
          position: 'absolute',
          bottom: 'max(2rem, env(safe-area-inset-bottom))',
          fontSize: '0.74rem',
          color: 'rgba(255, 255, 255, 0.5)',
          letterSpacing: '0.02em',
        }}
      >
        100% Safe &amp; Secured Payments · NexTech
      </div>
    </div>
  )
}
