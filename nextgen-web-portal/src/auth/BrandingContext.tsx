import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { getActiveTenantId, setActiveTenantId } from '../api/client'
import { fetchBranding } from '../api/portal'
import type { TenantBranding } from '../types/api'

interface BrandingContextValue {
  branding: TenantBranding
  loadBranding: (tenantOrDomain: string) => Promise<void>
}

const DEFAULT_BRANDING: TenantBranding = {
  tenantId: getActiveTenantId(),
  brandName: 'DemoPay',
  businessName: 'NextGen Partner Portal',
  primaryColor: '#0f766e',
  secondaryColor: '#14b8a6',
}

const BrandingContext = createContext<BrandingContextValue | null>(null)

function applyTheme(b: TenantBranding) {
  document.title = `${b.brandName} · Partner Portal`
  if (b.primaryColor) {
    document.documentElement.style.setProperty('--accent-strong', b.primaryColor)
  }
  if (b.secondaryColor) {
    document.documentElement.style.setProperty('--accent', b.secondaryColor)
  }
}

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<TenantBranding>(DEFAULT_BRANDING)

  const loadBranding = useCallback(async (tenantOrDomain: string) => {
    try {
      const data = await fetchBranding(tenantOrDomain)
      setActiveTenantId(data.tenantId)
      setBranding(data)
      applyTheme(data)
    } catch {
      applyTheme(DEFAULT_BRANDING)
    }
  }, [])

  useEffect(() => {
    void loadBranding(getActiveTenantId())
  }, [loadBranding])

  return (
    <BrandingContext.Provider value={{ branding, loadBranding }}>
      {children}
    </BrandingContext.Provider>
  )
}

export function useBranding() {
  const ctx = useContext(BrandingContext)
  if (!ctx) throw new Error('useBranding must be used within BrandingProvider')
  return ctx
}
