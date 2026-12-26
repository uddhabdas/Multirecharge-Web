import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { BrandingProvider } from './auth/BrandingContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { ToastProvider } from './components'
import { SplashPopup } from './components/SplashPopup'
import { PortalLayout } from './layouts/PortalLayout'
import { initNativeShell } from './native/capacitorSetup'
import { initPushNotifications } from './native/pushNotifications'
import { getStoredToken } from './api/client'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { ServicesPage } from './pages/ServicesPage'
import { WalletPage } from './pages/WalletPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { DistributorPage } from './pages/DistributorPage'
import { ProfilePage } from './pages/ProfilePage'
import { SupportKycPage } from './pages/SupportKycPage'
import { AdminNetworkPage } from './pages/AdminNetworkPage'
import { AdminCommissionPage } from './pages/AdminCommissionPage'
import { AdminSettingsPage } from './pages/AdminSettingsPage'
import { AdminNoticesPage } from './pages/AdminNoticesPage'

export default function App() {
  useEffect(() => {
    void initNativeShell()
    if (getStoredToken()) {
      void initPushNotifications((path) => {
        window.location.hash = ''
        window.history.pushState({}, '', path)
      })
    }
  }, [])

  return (
    <BrandingProvider>
      <ToastProvider>
        <SplashPopup />
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<PortalLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="services" element={<ServicesPage />} />
                  <Route path="wallet" element={<WalletPage />} />
                  <Route path="transactions" element={<TransactionsPage />} />
                  <Route path="distributor" element={<DistributorPage />} />
                  <Route path="admin/network" element={<AdminNetworkPage />} />
                  <Route path="admin/commission" element={<AdminCommissionPage />} />
                  <Route path="admin/notices" element={<AdminNoticesPage />} />
                  <Route path="admin/settings" element={<AdminSettingsPage />} />
                  <Route path="support" element={<SupportKycPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </BrandingProvider>
  )
}
