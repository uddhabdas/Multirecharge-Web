import { isNativeApp } from './platform'

interface CapacitorPlugins {
  App?: {
    addListener?: (
      event: 'backButton',
      cb: (info: { canGoBack: boolean }) => void,
    ) => Promise<void> | void
    exitApp?: () => Promise<void> | void
  }
  StatusBar?: {
    setStyle?: (opts: { style: 'DARK' | 'LIGHT' }) => Promise<void>
    setBackgroundColor?: (opts: { color: string }) => Promise<void>
  }
}

export async function initNativeShell() {
  if (!isNativeApp()) return

  const cap = (window as unknown as { Capacitor?: { Plugins?: CapacitorPlugins } }).Capacitor
  const plugins = cap?.Plugins

  try {
    await plugins?.StatusBar?.setStyle?.({ style: 'LIGHT' })
    await plugins?.StatusBar?.setBackgroundColor?.({ color: '#FFFFFF' })
  } catch {
    // ignore on unsupported WebView/devices
  }

  try {
    await plugins?.App?.addListener?.('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back()
      } else {
        void plugins?.App?.exitApp?.()
      }
    })
  } catch {
    // ignore
  }
}
