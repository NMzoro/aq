import { Routes, Route, Navigate } from 'react-router-dom'
import ExecutiveDashboard from '../pages/ExecutiveDashboard'
import ClientDashboard from '../pages/ClientDashboard'
import ClientDetail from '../pages/ClientDetail'
import PrevisionsDashboard from '../pages/PrevisionsDashboard'
import AnomaliesDashboard from '../pages/AnomaliesDashboard'
import MapDashboard from '../pages/MapDashboard'
import DataExploration from '../pages/DataExploration'

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<ExecutiveDashboard />} />
      <Route path="/clients" element={<ClientDashboard />} />
      <Route path="/clients/:id" element={<ClientDetail />} />
      <Route path="/previsions" element={<PrevisionsDashboard />} />
      <Route path="/anomalies" element={<AnomaliesDashboard />} />
      <Route path="/carte" element={<MapDashboard />} />
      <Route path="/analyse" element={<DataExploration />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
