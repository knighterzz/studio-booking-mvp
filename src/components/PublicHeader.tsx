import { NavLink } from 'react-router-dom'
import { Logo } from './Logo'

export function PublicHeader() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Navigasi utama">
          <NavLink to="/">Beranda</NavLink>
          <NavLink to="/studio">Studio</NavLink>
          <NavLink to="/availability">Ketersediaan</NavLink>
          <NavLink className="button button-small" to="/booking">
            Booking
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
