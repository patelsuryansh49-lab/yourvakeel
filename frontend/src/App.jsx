import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore, useLanguageStore } from './store'
import { connectSocket, disconnectSocket } from './utils/socket'
import { getBrandLine } from './utils/i18n'

// Layout
import Layout from './components/layout/Layout'
import AdminLayout from './components/layout/AdminLayout'

// Pages
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import AdvocateListPage from './pages/AdvocateListPage'
import AdvocateProfilePage from './pages/AdvocateProfilePage'
import BookingPage from './pages/BookingPage'
import ConsultationPage from './pages/ConsultationPage'
import UserDashboard from './pages/UserDashboard'
import AdvocateDashboard from './pages/AdvocateDashboard'
import CasesPage from './pages/CasesPage'
import CaseDetailPage from './pages/CaseDetailPage'
import ChatPage from './pages/ChatPage'
import WalletPage from './pages/WalletPage'
import ProfilePage from './pages/ProfilePage'
import DocumentsPage from './pages/DocumentsPage'
import NotFoundPage from './pages/NotFoundPage'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminAdvocates from './pages/admin/AdminAdvocates'
import AdminTransactions from './pages/admin/AdminTransactions'

// Guards
const PrivateRoute = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { isAuthenticated, user } = useAuthStore()
  const { language } = useLanguageStore()

  useEffect(() => {
    if (isAuthenticated) {
      connectSocket()
    } else {
      disconnectSocket()
    }
    return () => {}
  }, [isAuthenticated])

  useEffect(() => {
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en'
    document.title = `yourvakeel - ${getBrandLine(language)}`
  }, [language])

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={
        isAuthenticated ? <Navigate to={user?.role === 'admin' ? '/admin' : '/dashboard'} /> : <LoginPage />
      } />

      {/* Main App */}
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="advocates" element={<AdvocateListPage />} />
        <Route path="advocates/:id" element={<AdvocateProfilePage />} />

        <Route path="dashboard" element={
          <PrivateRoute>
            {user?.role === 'advocate' ? <AdvocateDashboard /> : <UserDashboard />}
          </PrivateRoute>
        } />

        <Route path="book/:advocateId" element={
          <PrivateRoute roles={['client']}><BookingPage /></PrivateRoute>
        } />

        <Route path="consultations/:id" element={
          <PrivateRoute><ConsultationPage /></PrivateRoute>
        } />

        <Route path="cases" element={
          <PrivateRoute><CasesPage /></PrivateRoute>
        } />

        <Route path="cases/:id" element={
          <PrivateRoute><CaseDetailPage /></PrivateRoute>
        } />

        <Route path="chat" element={
          <PrivateRoute><ChatPage /></PrivateRoute>
        } />

        <Route path="wallet" element={
          <PrivateRoute><WalletPage /></PrivateRoute>
        } />

        <Route path="profile" element={
          <PrivateRoute><ProfilePage /></PrivateRoute>
        } />

        <Route path="documents" element={
          <PrivateRoute><DocumentsPage /></PrivateRoute>
        } />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={
        <PrivateRoute roles={['admin']}><AdminLayout /></PrivateRoute>
      }>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="advocates" element={<AdminAdvocates />} />
        <Route path="transactions" element={<AdminTransactions />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
