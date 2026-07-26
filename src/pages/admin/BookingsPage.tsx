import { useEffect, useMemo, useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { LoadingState } from '../../components/LoadingState'
import { ManualBookingForm } from '../../components/ManualBookingForm'
import { StatusBadge } from '../../components/StatusBadge'
import { formatDateTime } from '../../lib/format'
import { bookingService } from '../../services/bookingService'
import { studioService } from '../../services/studioService'
import type { Booking, BookingStatus, Studio } from '../../types'

const actions: { status: BookingStatus; label: string }[] = [
  { status: 'confirmed', label: 'Confirm' },
  { status: 'rejected', label: 'Reject' },
  { status: 'completed', label: 'Complete' },
  { status: 'cancelled', label: 'Cancel' },
]

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [studios, setStudios] = useState<Studio[]>([])
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState('')
  const [showManualForm, setShowManualForm] = useState(false)

  useEffect(() => {
    Promise.all([bookingService.list(true), studioService.list()])
      .then(([bookingData, studioData]) => {
        setBookings(bookingData.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
        setStudios(studioData)
      })
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(
    () => filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter),
    [bookings, filter],
  )

  const updateStatus = async (id: string, status: BookingStatus) => {
    setUpdatingId(id)
    try {
      const updated = await bookingService.updateStatus(id, status)
      setBookings((current) => current.map((item) => item.id === id ? updated : item))
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <div>
      <div className="admin-heading">
        <div><span className="eyebrow">Booking</span><h1>Konfirmasi dan kelola pesanan</h1></div>
        <div className="admin-heading-actions">
          <button className="button" type="button" onClick={() => setShowManualForm(true)}>Tambah booking</button>
          <label className="inline-filter">Status
          <select value={filter} onChange={(event) => setFilter(event.target.value as BookingStatus | 'all')}>
            <option value="all">Semua</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
          </label>
        </div>
      </div>
      {showManualForm && <ManualBookingForm studios={studios} onClose={() => setShowManualForm(false)} onCreated={(booking) => setBookings((current) => [booking, ...current])} />}
      {loading ? <LoadingState /> : !filtered.length ? (
        <EmptyState title="Tidak ada booking" description="Belum ada data untuk status yang dipilih." />
      ) : (
        <div className="booking-admin-list">
          {filtered.map((booking) => {
            const studio = studios.find((item) => item.id === booking.studioId)
            return (
              <article className="booking-admin-card" key={booking.id}>
                <div className="booking-admin-top">
                  <div><strong>{booking.customerName}</strong><span>{booking.phone}</span></div>
                  <StatusBadge status={booking.status} />
                </div>
                <div className="booking-admin-detail">
                  <div><span>Studio</span><strong>{studio?.name ?? booking.studioId}</strong></div>
                  <div><span>Mulai</span><strong>{formatDateTime(booking.startAt)}</strong></div>
                  <div><span>Selesai</span><strong>{formatDateTime(booking.endAt)}</strong></div>
                  <div><span>Durasi</span><strong>{booking.durationHours} jam</strong></div>
                </div>
                {booking.notes && <p className="booking-note">{booking.notes}</p>}
                <div className="booking-actions">
                  {actions.map((action) => (
                    <button
                      key={action.status}
                      className="button button-small button-secondary"
                      type="button"
                      disabled={updatingId === booking.id || booking.status === action.status}
                      onClick={() => updateStatus(booking.id, action.status)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
