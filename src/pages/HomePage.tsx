import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { StudioCard } from '../components/StudioCard'
import { LoadingState } from '../components/LoadingState'
import { studioService } from '../services/studioService'
import type { Studio } from '../types'

export function HomePage() {
  const [studios, setStudios] = useState<Studio[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studioService.list().then(setStudios).finally(() => setLoading(false))
  }, [])

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Studio kreatif di Yogyakarta</span>
            <h1>Produksi konten tanpa ribet mengatur ruang.</h1>
            <p>
              Cek jadwal secara real-time, pilih studio, lalu kirim permintaan booking. Admin akan mengonfirmasi pesanan melalui WhatsApp.
            </p>
            <div className="hero-actions">
              <Link className="button" to="/availability">Lihat jadwal</Link>
              <Link className="button button-secondary" to="/studio">Lihat studio</Link>
            </div>
            <div className="hero-stats">
              <div><strong>3</strong><span>Pilihan studio</span></div>
              <div><strong>08–22</strong><span>Jam operasional</span></div>
              <div><strong>7 hari</strong><span>Buka setiap minggu</span></div>
            </div>
          </div>
          <div className="hero-art" aria-label="Ilustrasi ruang studio">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-panel panel-main">
              <span>LIVE AVAILABILITY</span>
              <strong>Studio A</strong>
              <p>Besok, 10.00 sampai 12.00</p>
              <i>Tersedia</i>
            </div>
            <div className="hero-panel panel-small">
              <span>BOOKING</span>
              <strong>Pending review</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="studios">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Pilihan ruang</span>
              <h2>Studio untuk berbagai kebutuhan produksi.</h2>
            </div>
            <Link className="text-link" to="/studio">Lihat semua studio →</Link>
          </div>
          {loading ? <LoadingState /> : (
            <div className="studio-grid">
              {studios.slice(0, 3).map((studio) => <StudioCard key={studio.id} studio={studio} />)}
            </div>
          )}
        </div>
      </section>

      <section className="section section-muted">
        <div className="container">
          <div className="section-heading centered">
            <span className="eyebrow">Cara booking</span>
            <h2>Tiga langkah sampai jadwal dikonfirmasi.</h2>
          </div>
          <div className="steps-grid">
            <article><span>01</span><h3>Cek jadwal</h3><p>Pilih tampilan hari, minggu, atau bulan untuk menemukan waktu kosong.</p></article>
            <article><span>02</span><h3>Kirim permintaan</h3><p>Isi studio, tanggal, jam, durasi, nomor WhatsApp, dan kebutuhan produksi.</p></article>
            <article><span>03</span><h3>Tunggu konfirmasi</h3><p>Booking masuk sebagai pending. Admin mengirim hasil konfirmasi melalui WhatsApp.</p></article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container gallery-grid">
          <div className="gallery-copy">
            <span className="eyebrow">Fasilitas</span>
            <h2>Satu tempat untuk produksi, meeting, dan persiapan talent.</h2>
            <p>Setiap ruangan memiliki AC, koneksi internet, area tunggu, dan akses pantry.</p>
            <Link className="button button-secondary" to="/booking">Mulai booking</Link>
          </div>
          <div className="gallery-mosaic">
            <div className="gallery-tile tile-large">Cyclorama</div>
            <div className="gallery-tile">Podcast</div>
            <div className="gallery-tile">Makeup</div>
          </div>
        </div>
      </section>

      <section className="section section-cta">
        <div className="container cta-card">
          <div>
            <span className="eyebrow">Siap produksi?</span>
            <h2>Cari slot studio yang sesuai jadwalmu.</h2>
          </div>
          <Link className="button button-light" to="/availability">Buka kalender</Link>
        </div>
      </section>
    </>
  )
}
