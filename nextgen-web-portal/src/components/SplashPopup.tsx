import { useEffect, useState } from 'react'
import { useBranding } from '../auth/BrandingContext'

const SESSION_KEY = 'ng_splash_shown'

export function SplashPopup() {
  const { branding } = useBranding()
  const [visible, setVisible] = useState(() => !sessionStorage.getItem(SESSION_KEY))

  useEffect(() => {
    if (!visible) return
    sessionStorage.setItem(SESSION_KEY, '1')
    const timer = setTimeout(() => setVisible(false), 2200)
    return () => clearTimeout(timer)
  }, [visible])

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label={`${branding.brandName} Welcome`}
      onClick={() => setVisible(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'grid',
        placeItems: 'center',
        padding: '1.25rem',
        background: 'rgba(30, 27, 75, 0.55)',
        backdropFilter: 'blur(6px)',
        cursor: 'pointer',
      }}
    >
      <div
        onClick={(e) => {
          e.stopPropagation()
          setVisible(false)
        }}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 360,
          aspectRatio: '9 / 15',
          maxHeight: '84vh',
          borderRadius: 28,
          overflow: 'hidden',
          background: 'linear-gradient(155deg, #8B5CF6 0%, #6D28D9 42%, #3B0764 100%)',
          boxShadow: '0 28px 70px rgba(30, 27, 75, 0.45)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          color: '#FFFFFF',
          padding: '2rem 1.5rem 5rem',
        }}
      >
        {/* White + Sunset Gold N Logo Mark */}
        {branding.logoUrl ? (
          <img
            src={branding.logoUrl}
            alt={branding.brandName}
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              objectFit: 'cover',
              marginBottom: '1rem',
              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            }}
          />
        ) : (
          <svg
            width={76}
            height={76}
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ marginBottom: '0.85rem' }}
          >
            <defs>
              <linearGradient id="splash-n-gold" x1="22" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            {/* Left slanted white pillar */}
            <path d="M10 50L22 14H31L19 50H10Z" fill="#FFFFFF" />
            {/* Diagonal + right gold pillar */}
            <path d="M22 14H31L42 36L48 14H56L44 50H35L22 14Z" fill="url(#splash-n-gold)" />
          </svg>
        )}

        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: '2.05rem',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: '#FFFFFF',
          }}
        >
          {branding.brandName}
        </h1>

        <p
          style={{
            margin: '0.65rem 0 0',
            fontSize: '0.92rem',
            color: 'rgba(255, 255, 255, 0.88)',
            letterSpacing: '0.01em',
          }}
        >
          Recharge · Bill Pay · DMT · Earn
        </p>

        {/* Bottom flowing purple-magenta-gold wave */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 130"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '26%',
            pointerEvents: 'none',
          }}
        >
          <defs>
            <linearGradient id="splash-wave-gold" x1="80" y1="120" x2="400" y2="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EC4899" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FDE047" />
            </linearGradient>
            <linearGradient id="splash-wave-purple" x1="0" y1="30" x2="320" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
          <path
            d="M0 95 C90 120 175 65 265 30 C320 10 365 8 400 20 V130 H0 Z"
            fill="url(#splash-wave-gold)"
          />
          <path
            d="M0 40 C95 35 160 95 255 110 C320 120 365 100 400 85 V130 H0 Z"
            fill="url(#splash-wave-purple)"
            opacity="0.72"
          />
        </svg>
      </div>
    </div>
  )
}
