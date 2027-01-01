import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { CheckCompanyPage } from './pages/CheckCompanyPage';
import { CompanyDetailsPage } from './pages/CompanyDetailsPage';
import { ReportScamPage } from './pages/ReportScamPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { SafetyTipsPage } from './pages/SafetyTipsPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/check-company" element={<CheckCompanyPage />} />
              <Route path="/companies/:id" element={<CompanyDetailsPage />} />
              <Route path="/safety-tips" element={<SafetyTipsPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              <Route
                path="/report-scam"
                element={
                  <ProtectedRoute>
                    <ReportScamPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <UserDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-reports"
                element={
                  <ProtectedRoute>
                    <MyReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MainLayout>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
