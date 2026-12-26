import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { ToastProvider } from './components'
import { AdminLayout } from './layouts/AdminLayout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { TenantsPage } from './pages/TenantsPage'
import { UsersPage } from './pages/UsersPage'
import { ProvidersPage } from './pages/ProvidersPage'
import { CommissionPage } from './pages/CommissionPage'
import { ReportsPage } from './pages/ReportsPage'
import { FundRequestsPage } from './pages/FundRequestsPage'
import { SupportKycPage } from './pages/SupportKycPage'
import { NoticesPage } from './pages/NoticesPage'

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AdminLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="tenants" element={<TenantsPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="fund-requests" element={<FundRequestsPage />} />
                <Route path="providers" element={<ProvidersPage />} />
                <Route path="commission" element={<CommissionPage />} />
                <Route path="notices" element={<NoticesPage />} />
                <Route path="support-kyc" element={<SupportKycPage />} />
                <Route path="reports" element={<ReportsPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}
