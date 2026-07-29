import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { AppProvider, useApp } from './contexts/AppContext'
import { NotificationProvider } from './contexts/NotificationContext'
import ToastContainer from './components/ToastContainer'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/LoginPage'
import ExecutiveDashboard from './pages/ExecutiveDashboard'
import ClientDashboard from './pages/ClientDashboard'
import ClientDetail from './pages/ClientDetail'
import PrevisionsDashboard from './pages/PrevisionsDashboard'
import AnomaliesDashboard from './pages/AnomaliesDashboard'
import MapDashboard from './pages/MapDashboard'
import DataExploration from './pages/DataExploration'
import TimeseriesAnalysis from './pages/TimeseriesAnalysis'
import ModelComparison from './pages/ModelComparison'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600" />
      </div>
    )
  }
  if (!isAuthenticated) return <Navigate to="/sso/login" replace />
  return children
}

function AppRoutes() {
  const { isAuthenticated } = useAuth()

  return (
    <Routes>
      <Route path="/sso/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/*" element={
        <ProtectedRoute>
          <AppContent />
        </ProtectedRoute>
      } />
    </Routes>
  )
}

function AppContent() {
  const { fetchDashboard } = useApp()

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<ExecutiveDashboard />} />
        <Route path="/clients" element={<ClientDashboard />} />
        <Route path="/clients/:id" element={<ClientDetail />} />
        <Route path="/previsions" element={<PrevisionsDashboard />} />
        <Route path="/anomalies" element={<AnomaliesDashboard />} />
        <Route path="/carte" element={<MapDashboard />} />
        <Route path="/analyse" element={<DataExploration />} />
        <Route path="/timeseries" element={<TimeseriesAnalysis />} />
        <Route path="/modeles" element={<ModelComparison />} />
      </Routes>
    </MainLayout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <NotificationProvider>
          <AppRoutes />
          <ToastContainer />
        </NotificationProvider>
      </AppProvider>
    </AuthProvider>
  )
}
