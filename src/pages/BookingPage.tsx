import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatCurrency, normalizePhone } from '../lib/format'
import { blockService } from '../services/blockService'
import { bookingService } from '../services/bookingService'
import { studioService } from '../services/studioService'
import type { AvailabilityBlock, Booking, Studio } from '../types'

const defaultStart = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(9, 0, 0, 0)
  return date
}

const toLocalDateValue = (date: Date) => {
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

const formatHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`

export function BookingPage() {
  const [searchParams] = useSearchParams()
  const initialStart = searchParams.get('start') ? new Date(searchParams.get('start')!) : defaultStart()
  const [studios, setStudios] = useState<Studio[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([])
  const [studioId, setStudioId] = useState(searchParams.get('studio') ?? '')
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [bookingDate, setBookingDate] = useState(toLocalDateValue(initialStart))
  const [startHour, setStartHour] = useState(initialStart.getHours())
  const [durationHours, setDurationHours] = useState(1)
  const [now] = useState(() => Date.now())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successId, setSuccessId] = useState('')

  useEffect(() => {
    Promise.all([studioService.list(), bookingService.list(), blockService.list()]).then(
      ([studioData, bookingData, blockData]) => {
        setStudios(studioData.filter((studio) => studio.status === 'active'))
        setBookings(bookingData)
        setBlocks(blockData)
        setStudioId((current) => current || studioData[0]?.id || '')
      },
    )
  }, [])

  const selectedStudio = studios.find((studio) => studio.id === studioId)
  const total = (selectedStudio?.pricePerHour ?? 0) * durationHours

  const getSlotTimes = (hour: number) => {
    const start = new Date(`${bookingDate}T${String(hour).padStart(2, '0')}:00`)
    const end = new Date(start.getTime() + durationHours * 3_600_000)
    return { start, end }
  }

  const hasConflict = (start: Date, end: Date) => {
    const startTime = start.getTime()
    const endTime = end.getTime()
    const bookingConflict = bookings.some((booking) => {
      if (booking.studioId !== studioId || ['rejected', 'cancelled'].includes(booking.status)) return false
      return startTime < new Date(booking.endAt).getTime() && endTime > new Date(booking.startAt).getTime()
    })
    const blockConflict = blocks.some((block) => {
      if (block.studioId !== studioId) return false
      return startTime < new Date(block.endAt).getTime() && endTime > new Date(block.startAt).getTime()
    })
    return bookingConflict || blockConflict
  }

  const hourlyAvailability = Array.from({ length: 15 }, (_, index) => {
    const hour = index + 9
    const start = new Date(`${bookingDate}T${String(hour).padStart(2, '0')}:00`)
    const end = new Date(start.getTime() + 3_600_000)
    const available = start.getTime() >= now && !hasConflict(start, end)
    return { hour, available }
  })

  const getMaximumDuration = (hour: number) => {
    let maximum = 0
    for (let candidateHour = hour; candidateHour < 24; candidateHour += 1) {
      const slot = hourlyAvailability.find((item) => item.hour === candidateHour)
      if (!slot?.available) break
      maximum += 1
    }
    return maximum
  }

  const maximumDuration = getMaximumDuration(startHour)
  const selectedSlot = getSlotTimes(startHour)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccessId('')

    if (!studioId || !customerName.trim() || !phone.trim()) {
      setError('Lengkapi studio, nama, dan nomor WhatsApp.')
      return
    }
    if (!Number.isInteger(durationHours) || durationHours < 1) {
      setError('Durasi sewa harus dalam kelipatan satu jam.')
      return
    }
    if (durationHours > maximumDuration) {
      setError(`Durasi maksimal untuk jam mulai tersebut adalah ${maximumDuration} jam.`)
      return
    }
    if (selectedSlot.start.getTime() < now) {
      setError('Waktu booking harus berada di masa depan.')
      return
    }
    if (!hourlyAvailability.some((slot) => slot.hour === startHour && slot.available)) {
      setError('Slot tersebut sudah pending, terbooking, atau diblokir. Pilih waktu lain.')
      return
    }

    setSubmitting(true)
    try {
      const booking = await bookingService.create({
        studioId,
        customerName: customerName.trim(),
        phone: normalizePhone(phone),
        startAt: selectedSlot.start.toISOString(),
        endAt: selectedSlot.end.toISOString(),
        durationHours,
        notes: '',
      })
      setBookings((current) => [...current, booking])
      setSuccessId(booking.id)
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Booking gagal disimpan.')
    } finally {
      setSubmitting(false)
    }
  }

  const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) ?? '6282241867026'
  const whatsappMessage = encodeURIComponent(
    `Halo admin, saya ${customerName}. Saya sudah mengirim booking ${selectedStudio?.name ?? ''} pada ${selectedSlot.start.toLocaleString('id-ID')} selama ${durationHours} jam. ID booking: ${successId}.`,
  )

  if (successId) {
    return (
      <section className="page-section">
        <div className="container narrow-container">
          <div className="success-card">
            <span className="success-icon">✓</span>
            <span className="eyebrow">Booking diterima</span>
            <h1>Pesanan masuk sebagai pending.</h1>
            <p>Mohon tunggu konfirmasi dari human admin. ID booking kamu adalah <strong>{successId.slice(0, 8)}</strong>.</p>
            <div className="success-actions">
              <a className="button" href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`} target="_blank" rel="noreferrer">
                Buka WhatsApp
              </a>
              <Link className="button button-secondary" to="/availability">Kembali ke kalender</Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="page-section">
      <div className="container booking-layout">
        <div>
          <div className="page-heading compact">
            <span className="eyebrow">Form booking</span>
            <h1>Kirim permintaan jadwal studio.</h1>
            <p>Permintaan belum otomatis confirmed. Admin akan memeriksa jadwal dan menghubungi nomor WhatsApp kamu.</p>
          </div>
          <form className="form-card" onSubmit={handleSubmit}>
            <div className="form-grid two-columns">
              <label>
                Studio
                <select value={studioId} onChange={(event) => setStudioId(event.target.value)} required>
                  <option value="">Pilih studio</option>
                  {studios.map((studio) => <option key={studio.id} value={studio.id}>{studio.name}</option>)}
                </select>
              </label>
              <label>
                Nama
                <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Nama pemesan" required />
              </label>
              <label>
                Nomor WhatsApp
                <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="08xxxxxxxxxx" inputMode="tel" required />
              </label>
              <label>
                Waktu mulai
                <span className="booking-start-fields">
                  <input
                    aria-label="Tanggal booking"
                    type="date"
                    min={toLocalDateValue(new Date(now))}
                    value={bookingDate}
                    onChange={(event) => setBookingDate(event.target.value)}
                    required
                  />
                  <select
                    aria-label="Jam mulai yang tersedia"
                    value={hourlyAvailability.some((slot) => slot.hour === startHour && slot.available) ? startHour : ''}
                    onChange={(event) => {
                      const nextHour = Number(event.target.value)
                      setStartHour(nextHour)
                      setDurationHours((current) => Math.min(current, getMaximumDuration(nextHour)))
                    }}
                    required
                  >
                    <option value="">Pilih jam tersedia</option>
                    {hourlyAvailability.filter((slot) => slot.available).map((slot) => (
                      <option key={slot.hour} value={slot.hour}>
                        {formatHour(slot.hour)}–{formatHour(slot.hour + durationHours)}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <label>
                Durasi sewa
                <input
                  type="number"
                  min="1"
                  max={maximumDuration || 1}
                  step="1"
                  value={durationHours}
                  onChange={(event) => {
                    const requested = Number(event.target.value)
                    setDurationHours(Math.max(1, Math.min(requested, maximumDuration || 1)))
                  }}
                  required
                />
                <small>Kelipatan 1 jam, maksimal {maximumDuration || 0} jam untuk waktu mulai ini</small>
              </label>
            </div>
            <div className="hour-availability" aria-label="Ketersediaan jam">
              <div className="hour-availability-heading">
                <strong>Ketersediaan {new Date(`${bookingDate}T00:00`).toLocaleDateString('id-ID', { dateStyle: 'full' })}</strong>
                <span><i className="legend-dot available" />Tersedia <i className="legend-dot booked" />Terisi</span>
              </div>
              <div className="hour-slot-grid">
                {hourlyAvailability.map((slot) => (
                  <button
                    className={`hour-slot ${slot.available ? 'available' : 'unavailable'} ${startHour === slot.hour && slot.available ? 'selected' : ''}`}
                    disabled={!slot.available}
                    key={slot.hour}
                    onClick={() => {
                      setStartHour(slot.hour)
                      setDurationHours((current) => Math.min(current, getMaximumDuration(slot.hour)))
                    }}
                    type="button"
                  >
                    {formatHour(slot.hour)}–{formatHour(slot.hour + 1)}
                  </button>
                ))}
              </div>
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <button className="button button-full" disabled={submitting} type="submit">
              {submitting ? 'Menyimpan...' : 'Kirim booking'}
            </button>
          </form>
        </div>
        <aside className="booking-summary">
          <span className="eyebrow">Ringkasan</span>
          <h2>{selectedStudio?.name ?? 'Pilih studio'}</h2>
          <dl>
            <div><dt>Harga per jam</dt><dd>{formatCurrency(selectedStudio?.pricePerHour ?? 0)}</dd></div>
            <div><dt>Durasi</dt><dd>{durationHours || 0} jam</dd></div>
            <div><dt>Waktu</dt><dd>{formatHour(startHour)}–{formatHour(startHour + durationHours)}</dd></div>
            <div><dt>Status awal</dt><dd>Pending</dd></div>
            <div className="summary-total"><dt>Estimasi biaya</dt><dd>{formatCurrency(total)}</dd></div>
          </dl>
          <p>Biaya akhir dapat berubah jika ada alat tambahan atau kebutuhan khusus.</p>
        </aside>
      </div>
    </section>
  )
}
