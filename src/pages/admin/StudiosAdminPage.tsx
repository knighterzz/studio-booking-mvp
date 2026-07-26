import { useEffect, useState, type FormEvent } from 'react'
import { formatCurrency } from '../../lib/format'
import { bookingService } from '../../services/bookingService'
import { studioService } from '../../services/studioService'
import type { Booking, Studio } from '../../types'

const emptyStudio = (): Studio => ({
  id: crypto.randomUUID(),
  name: '',
  slug: '',
  description: '',
  pricePerHour: 0,
  status: 'active',
  capacity: 1,
  facilities: [],
  accent: 'violet',
})

export function StudiosAdminPage() {
  const [studios, setStudios] = useState<Studio[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [editing, setEditing] = useState<Studio>(emptyStudio())
  const [facilities, setFacilities] = useState('')
  const [message, setMessage] = useState('')

  const load = () => Promise.all([studioService.list(), bookingService.list(true)])
    .then(([studioData, bookingData]) => {
      setStudios(studioData)
      setBookings(bookingData)
    })
  useEffect(() => { void load() }, [])

  const editStudio = (studio: Studio) => {
    setEditing({ ...studio })
    setFacilities(studio.facilities.join(', '))
    setMessage('')
  }

  const reset = () => {
    setEditing(emptyStudio())
    setFacilities('')
    setMessage('')
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const saved = await studioService.save({
      ...editing,
      slug: editing.slug || editing.name.toLowerCase().trim().replace(/\s+/g, '-'),
      facilities: facilities.split(',').map((item) => item.trim()).filter(Boolean),
    })
    setStudios((current) => current.some((item) => item.id === saved.id)
      ? current.map((item) => item.id === saved.id ? saved : item)
      : [...current, saved])
    setMessage('Studio berhasil disimpan.')
  }

  const deleteStudio = async (studio: Studio) => {
    const studioBookings = bookings.filter((booking) => booking.studioId === studio.id)
    const bookedHours = studioBookings.reduce((total, booking) => total + booking.durationHours, 0)
    const confirmation = bookedHours > 0
      ? `Studio "${studio.name}" memiliki ${bookedHours} jam booking. Menghapus studio juga akan menghapus ${studioBookings.length} booking dan seluruh blok jadwal terkait. Konfirmasi hapus permanen?`
      : `Hapus studio "${studio.name}" secara permanen?`

    if (!window.confirm(confirmation)) return

    setMessage('')
    try {
      await studioService.remove(studio.id)
      setStudios((current) => current.filter((item) => item.id !== studio.id))
      setBookings((current) => current.filter((booking) => booking.studioId !== studio.id))
      if (editing.id === studio.id) reset()
      setMessage(`Studio "${studio.name}" berhasil dihapus.`)
    } catch (deletionError) {
      setMessage(deletionError instanceof Error ? deletionError.message : 'Studio gagal dihapus.')
    }
  }

  return (
    <div>
      <div className="admin-heading">
        <div><span className="eyebrow">Studio</span><h1>Kelola profil dan harga studio</h1></div>
        <button className="button" type="button" onClick={reset}>Tambah studio</button>
      </div>
      <div className="admin-split studios-admin-split">
        <section className="admin-card">
          <div className="card-heading"><div><h2>Daftar studio</h2><p>Klik item untuk mengedit.</p></div></div>
          <div className="admin-studio-list">
            {studios.map((studio) => (
              <div className={`admin-studio-item ${editing.id === studio.id ? 'active' : ''}`} key={studio.id}>
                <button type="button" onClick={() => editStudio(studio)}>
                  <span><strong>{studio.name}</strong><small>{studio.status} · kapasitas {studio.capacity}</small></span>
                  <b>{formatCurrency(studio.pricePerHour)}</b>
                </button>
                <button className="studio-delete-button" type="button" onClick={() => void deleteStudio(studio)}>Hapus</button>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-card form-panel">
          <div className="card-heading"><div><h2>{studios.some((item) => item.id === editing.id) ? 'Edit studio' : 'Studio baru'}</h2><p>Perubahan tampil pada halaman publik.</p></div></div>
          <form onSubmit={handleSubmit}>
            <label>Nama<input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required /></label>
            <label>Slug<input value={editing.slug} onChange={(event) => setEditing({ ...editing, slug: event.target.value })} placeholder="otomatis-dari-nama" /></label>
            <label>Deskripsi<textarea rows={4} value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} required /></label>
            <div className="form-grid two-columns">
              <label>Harga per jam<input type="number" min="0" value={editing.pricePerHour} onChange={(event) => setEditing({ ...editing, pricePerHour: Number(event.target.value) })} /></label>
              <label>Kapasitas<input type="number" min="1" value={editing.capacity} onChange={(event) => setEditing({ ...editing, capacity: Number(event.target.value) })} /></label>
              <label>Status<select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as Studio['status'] })}><option value="active">Aktif</option><option value="inactive">Nonaktif</option></select></label>
              <label>Aksen<select value={editing.accent} onChange={(event) => setEditing({ ...editing, accent: event.target.value })}><option value="violet">Violet</option><option value="amber">Amber</option><option value="cyan">Cyan</option></select></label>
            </div>
            <label>Fasilitas, pisahkan dengan koma<input value={facilities} onChange={(event) => setFacilities(event.target.value)} /></label>
            {message && <div className="alert alert-info">{message}</div>}
            <button className="button button-full" type="submit">Simpan studio</button>
          </form>
        </section>
      </div>
    </div>
  )
}
