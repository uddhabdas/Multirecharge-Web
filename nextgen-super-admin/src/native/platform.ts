export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
  return Boolean(cap?.isNativePlatform?.())
}

export function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/$/, '')
  }
  if (isNativeApp()) {
    return 'http://10.0.2.2:8080/api'
  }
  return '/api'
}
