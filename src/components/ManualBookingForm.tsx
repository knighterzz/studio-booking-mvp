import { useState, type FormEvent } from 'react'
import { normalizePhone, toLocalDateTimeValue } from '../lib/format'
import { bookingService } from '../services/bookingService'
import type { Booking, BookingStatus, Studio } from '../types'

const initialDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(9, 0, 0, 0)
  return date
}

export function ManualBookingForm({
  studios,
  onCreated,
  onClose,
}: {
  studios: Studio[]
  onCreated: (booking: Booking) => void
  onClose: () => void
}) {
  const start = initialDate()
  const [studioId, setStudioId] = useState(studios[0]?.id ?? '')
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [startAt, setStartAt] = useState(toLocalDateTimeValue(start))
  const [endAt, setEndAt] = useState(toLocalDateTimeValue(new Date(start.getTime() + 3_600_000)))
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<BookingStatus>('confirmed')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const duration = (new Date(endAt).getTime() - new Date(startAt).getTime()) / 3_600_000
    if (duration < 1) {
      setError('Durasi minimum satu jam.')
      return
    }
    setSaving(true)
    try {
      const booking = await bookingService.create({
        studioId,
        customerName: customerName.trim(),
        phone: normalizePhone(phone),
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        durationHours: duration,
        notes: notes.trim(),
      }, status, 'admin')
      onCreated(booking)
      onClose()
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Booking gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="manual-booking-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="card-heading">
          <div><h2 id="manual-booking-title">Tambah booking manual</h2><p>Digunakan untuk booking dari telepon atau walk-in.</p></div>
          <button className="modal-close" type="button" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid two-columns">
            <label>Studio<select value={studioId} onChange={(event) => setStudioId(event.target.value)} required>{studios.map((studio) => <option key={studio.id} value={studio.id}>{studio.name}</option>)}</select></label>
            <label>Status<select value={status} onChange={(event) => setStatus(event.target.value as BookingStatus)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option></select></label>
            <label>Nama<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required /></label>
            <label>WhatsApp<input value={phone} onChange={(event) => setPhone(event.target.value)} required /></label>
            <label>Mulai<input type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required /></label>
            <label>Selesai<input type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required /></label>
            <label className="full-column">Catatan<textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="modal-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>Batal</button>
            <button className="button" type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan booking'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
