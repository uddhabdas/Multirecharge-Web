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
  brandName: 'NexPay',
  businessName: 'NexTech Merchant Portal',
  primaryColor: '#6D28D9',
  secondaryColor: '#4F46E5',
}

const BrandingContext = createContext<BrandingContextValue | null>(null)

function applyTheme(b: TenantBranding) {
  document.title = `${b.brandName} · Merchant Portal`
  if (b.primaryColor) {
    document.documentElement.style.setProperty('--primary', b.primaryColor)
    document.documentElement.style.setProperty('--accent', b.primaryColor)
  }
  if (b.secondaryColor) {
    document.documentElement.style.setProperty('--primary-dark', b.secondaryColor)
    document.documentElement.style.setProperty('--accent-strong', b.secondaryColor)
  }
}

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<TenantBranding>(DEFAULT_BRANDING)

  const loadBranding = useCallback(async (tenantOrDomain: string) => {
    try {
      const data = await fetchBranding(tenantOrDomain)
      setActiveTenantId(data.tenantId)
      const merged: TenantBranding = {
        ...DEFAULT_BRANDING,
        ...data,
        primaryColor: data.primaryColor || DEFAULT_BRANDING.primaryColor,
        secondaryColor: data.secondaryColor || DEFAULT_BRANDING.secondaryColor,
      }
      setBranding(merged)
      applyTheme(merged)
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
