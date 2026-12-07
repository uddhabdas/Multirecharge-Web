import { PushNotifications } from '@capacitor/push-notifications'
import { registerFcmDeviceToken, unregisterFcmDeviceToken } from '../api/portal'
import { isNativeApp } from './platform'

const FCM_TOKEN_KEY = 'ng_portal_fcm_token'
let listenersBound = false

export async function initPushNotifications(onNavigate?: (path: string) => void) {
  if (!isNativeApp()) return

  try {
    let perm = await PushNotifications.checkPermissions()
    if (perm.receive === 'prompt') {
      perm = await PushNotifications.requestPermissions()
    }
    if (perm.receive !== 'granted') {
      return
    }

    if (!listenersBound) {
      listenersBound = true

      await PushNotifications.addListener('registration', async (token) => {
        localStorage.setItem(FCM_TOKEN_KEY, token.value)
        try {
          await registerFcmDeviceToken(token.value)
        } catch {
          // Will retry on next login
        }
      })

      await PushNotifications.addListener('registrationError', () => {
        // Non-fatal if google-services.json is not yet configured
      })

      await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        const deepLink = action.notification?.data?.deepLink as string | undefined
        if (deepLink && onNavigate) {
          onNavigate(deepLink)
        }
      })
    }

    await PushNotifications.register()

    const existing = localStorage.getItem(FCM_TOKEN_KEY)
    if (existing) {
      await registerFcmDeviceToken(existing)
    }
  } catch {
    // Non-fatal in environments without Play Services
  }
}

export async function cleanupPushNotifications() {
  const token = localStorage.getItem(FCM_TOKEN_KEY)
  if (!token) return
  try {
    await unregisterFcmDeviceToken(token)
  } catch {
    // ignore
  }
  localStorage.removeItem(FCM_TOKEN_KEY)
}
