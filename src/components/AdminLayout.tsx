import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import { useAuth } from '../contexts/auth'

export function AdminLayout() {
  const navigate = useNavigate()
  const { logout, isDemoMode } = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login')
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Logo />
        {isDemoMode && <span className="demo-pill">Mode demo</span>}
        <nav className="admin-nav">
          <NavLink to="/admin" end>Ringkasan</NavLink>
          <NavLink to="/admin/bookings">Booking</NavLink>
          <NavLink to="/admin/schedule">Jadwal</NavLink>
          <NavLink to="/admin/studios">Studio</NavLink>
        </nav>
        <button className="button button-ghost" type="button" onClick={handleLogout}>Keluar</button>
      </aside>
      <section className="admin-main">
        <Outlet />
      </section>
    </div>
  )
}
