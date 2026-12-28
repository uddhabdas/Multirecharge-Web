import { ArrowUpRight } from 'lucide-react'

export function NexTechMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect width="32" height="32" rx="8" fill="#141519" />
      <path d="M7.5 23V9H11.2L17.6 18.4V9H21.2V23H17.5L11.1 13.6V23H7.5Z" fill="#FFFFFF" />
      <path d="M21 8.5H25.5V12H24V23H21V8.5Z" fill="#F7C948" />
    </svg>
  )
}

export function NexTechFooter() {
  return (
    <footer
      style={{
        display: 'flex',
        justifyContent: 'center',
        marginTop: '1rem',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <a
        href="https://www.nextechinfo.com/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Powered by NexTech (opens nextechinfo.com)"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.38rem 0.78rem',
          borderRadius: 999,
          background: 'rgba(255, 255, 255, 0.86)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(20, 21, 25, 0.1)',
          boxShadow: '0 4px 14px rgba(20, 21, 25, 0.06)',
          color: '#141519',
          fontSize: '0.76rem',
          fontWeight: 500,
          textDecoration: 'none',
        }}
      >
        <NexTechMark size={18} />
        <span style={{ color: '#686B76' }}>Powered by</span>
        <strong style={{ fontWeight: 700, letterSpacing: '-0.01em' }}>NexTech</strong>
        <ArrowUpRight size={13} color="#686B76" />
      </a>
    </footer>
  )
}
