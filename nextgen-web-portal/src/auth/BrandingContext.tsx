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
  businessName: 'by NexTech',
  primaryColor: '#141519',
  secondaryColor: '#F7C948',
}

const BrandingContext = createContext<BrandingContextValue | null>(null)

function applyTheme(b: TenantBranding) {
  document.title = `${b.brandName} · Recharge, Bills & Money Transfer`
  // Core buttons/surfaces stay on the NexPay system; a partner's colour only tints its brand marks.
  if (b.primaryColor) {
    document.documentElement.style.setProperty('--tenant-accent', b.primaryColor)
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
    const tid = getActiveTenantId()
    if (tid) {
      void loadBranding(tid)
    } else {
      applyTheme(DEFAULT_BRANDING)
    }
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
