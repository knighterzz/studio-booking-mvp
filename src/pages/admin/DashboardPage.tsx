import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoadingState } from '../../components/LoadingState'
import { StatusBadge } from '../../components/StatusBadge'
import { formatCurrency, formatDateTime } from '../../lib/format'
import { bookingService } from '../../services/bookingService'
import { studioService } from '../../services/studioService'
import type { Booking, Studio } from '../../types'

export function DashboardPage() {
  const [now] = useState(() => Date.now())
  const [bookings, setBookings] = useState<Booking[]>([])
  const [studios, setStudios] = useState<Studio[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([bookingService.list(true), studioService.list()])
      .then(([bookingData, studioData]) => {
        setBookings(bookingData)
        setStudios(studioData)
      })
      .finally(() => setLoading(false))
  }, [])

  const confirmedRevenue = useMemo(
    () => bookings
      .filter((booking) => ['confirmed', 'completed'].includes(booking.status))
      .reduce((sum, booking) => {
        const studio = studios.find((item) => item.id === booking.studioId)
        return sum + (studio?.pricePerHour ?? 0) * booking.durationHours
      }, 0),
    [bookings, studios],
  )

  const upcoming = bookings
    .filter((booking) => new Date(booking.startAt).getTime() >= now)
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 5)

  if (loading) return <LoadingState />

  return (
    <div>
      <div className="admin-heading">
        <div><span className="eyebrow">Overview</span><h1>Ringkasan operasional studio</h1></div>
        <Link className="button" to="/admin/bookings">Review booking</Link>
      </div>
      <div className="metric-grid">
        <article><span>Pending</span><strong>{bookings.filter((item) => item.status === 'pending').length}</strong><small>Perlu direview</small></article>
        <article><span>Confirmed</span><strong>{bookings.filter((item) => item.status === 'confirmed').length}</strong><small>Booking aktif</small></article>
        <article><span>Studio aktif</span><strong>{studios.filter((item) => item.status === 'active').length}</strong><small>Dapat dipesan</small></article>
        <article><span>Estimasi revenue</span><strong>{formatCurrency(confirmedRevenue)}</strong><small>Confirmed dan completed</small></article>
      </div>
      <section className="admin-card">
        <div className="card-heading"><div><h2>Jadwal terdekat</h2><p>Booking yang akan berlangsung.</p></div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Waktu</th><th>Customer</th><th>Studio</th><th>Status</th></tr></thead>
            <tbody>
              {upcoming.map((booking) => (
                <tr key={booking.id}>
                  <td>{formatDateTime(booking.startAt)}</td>
                  <td>{booking.customerName}<small>{booking.phone}</small></td>
                  <td>{studios.find((studio) => studio.id === booking.studioId)?.name ?? booking.studioId}</td>
                  <td><StatusBadge status={booking.status} /></td>
                </tr>
              ))}
              {!upcoming.length && <tr><td colSpan={4}>Belum ada jadwal mendatang.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
