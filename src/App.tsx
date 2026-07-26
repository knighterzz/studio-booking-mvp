import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/AdminLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicLayout } from './components/PublicLayout'
import { AvailabilityPage } from './pages/AvailabilityPage'
import { BookingPage } from './pages/BookingPage'
import { HomePage } from './pages/HomePage'
import { StudiosPage } from './pages/StudiosPage'
import { BookingsPage } from './pages/admin/BookingsPage'
import { DashboardPage } from './pages/admin/DashboardPage'
import { LoginPage } from './pages/admin/LoginPage'
import { SchedulePage } from './pages/admin/SchedulePage'
import { StudiosAdminPage } from './pages/admin/StudiosAdminPage'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/studio" element={<StudiosPage />} />
        <Route path="/availability" element={<AvailabilityPage />} />
        <Route path="/booking" element={<BookingPage />} />
      </Route>

      <Route path="/admin/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="studios" element={<StudiosAdminPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
