import { Outlet } from 'react-router-dom'
import { Logo } from './Logo'
import { PublicHeader } from './PublicHeader'

export function PublicLayout() {
  return (
    <>
      <PublicHeader />
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <Logo />
            <p>Studio kreatif untuk foto, video, podcast, dan workshop di Yogyakarta.</p>
          </div>
          <div>
            <strong>Jam operasional</strong>
            <p>Senin sampai Minggu</p>
            <p>08.00 sampai 22.00 WIB</p>
          </div>
          <div>
            <strong>Kontak</strong>
            <p>WhatsApp: 0812-3456-7890</p>
            <p>Email: halo@ruangreka.local</p>
          </div>
        </div>
      </footer>
    </>
  )
}
