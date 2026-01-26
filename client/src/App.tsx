import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ManagePage from './pages/ManagePage'
import AttendancePage from './pages/AttendancePage'
import DashboardPage from './pages/DashboardPage'
import StatisticsPage from './pages/StatisticsPage'
import RevenuePage from './pages/RevenuePage'
import RevenueWeeklyPage from './pages/RevenueWeeklyPage'
import RevenueMonthlyPage from './pages/RevenueMonthlyPage'
import RevenueDailyPage from './pages/RevenueDailyPage'

function App() {
  return (
    <Routes>
      {/* All routes use the main layout */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/manage" replace />} />
        <Route path="manage" element={<ManagePage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="statistics" element={<StatisticsPage />} />
        <Route path="revenue" element={<RevenuePage />} />
        <Route path="revenue/weekly" element={<RevenueWeeklyPage />} />
        <Route path="revenue/monthly" element={<RevenueMonthlyPage />} />
        <Route path="revenue/daily" element={<RevenueDailyPage />} />
      </Route>

      {/* Catch all - redirect to manage */}
      <Route path="*" element={<Navigate to="/manage" replace />} />
    </Routes>
  )
}

export default App
