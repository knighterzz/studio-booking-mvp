import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AvailabilityCalendar } from '../../components/AvailabilityCalendar'
import { LoadingState } from '../../components/LoadingState'
import { formatDateTime } from '../../lib/format'
import { blockService } from '../../services/blockService'
import { bookingService } from '../../services/bookingService'
import { toCalendarEvents } from '../../services/calendarService'
import { studioService } from '../../services/studioService'
import type { AvailabilityBlock, BlockStatus, Booking, Studio } from '../../types'

const nextHour = () => {
  const date = new Date()
  date.setMinutes(0, 0, 0)
  date.setHours(date.getHours() + 1)
  return date
}

const toLocalDateValue = (date: Date) => {
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

const addDays = (dateValue: string, days: number) => {
  const date = new Date(`${dateValue}T12:00:00`)
  date.setDate(date.getDate() + days)
  return toLocalDateValue(date)
}

const hourOptions = Array.from({ length: 24 }, (_, hour) => hour)

export function SchedulePage() {
  const initialStart = nextHour()
  const initialEnd = new Date(initialStart.getTime() + 3_600_000)
  const [minimumDate] = useState(() => toLocalDateValue(new Date()))
  const [studios, setStudios] = useState<Studio[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([])
  const [selectedStudio, setSelectedStudio] = useState('')
  const [startDate, setStartDate] = useState(toLocalDateValue(initialStart))
  const [startHour, setStartHour] = useState(initialStart.getHours())
  const [endDate, setEndDate] = useState(toLocalDateValue(initialEnd))
  const [endHour, setEndHour] = useState(initialEnd.getHours())
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState<BlockStatus>('maintenance')
  const [editingBlockId, setEditingBlockId] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    Promise.all([studioService.list(), bookingService.list(true), blockService.list()])
      .then(([studioData, bookingData, blockData]) => {
        setStudios(studioData)
        setBookings(bookingData)
        setBlocks(blockData)
        setSelectedStudio(studioData[0]?.id ?? '')
      })
      .finally(() => setLoading(false))
  }, [])

  const events = useMemo(() => toCalendarEvents(bookings, blocks), [bookings, blocks])

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    setMessage('')
    const startAt = new Date(`${startDate}T${String(startHour).padStart(2, '0')}:00`)
    const endAt = new Date(`${endDate}T${String(endHour).padStart(2, '0')}:00`)
    if (startDate < minimumDate) {
      setMessage('Tanggal mulai tidak boleh berada di masa lampau.')
      return
    }
    if (endAt <= startAt) {
      setMessage('Waktu selesai harus setelah waktu mulai.')
      return
    }

    const overlapsBooking = bookings.some((booking) =>
      booking.studioId === selectedStudio
      && ['pending', 'confirmed'].includes(booking.status)
      && startAt.getTime() < new Date(booking.endAt).getTime()
      && endAt.getTime() > new Date(booking.startAt).getTime(),
    )
    if (overlapsBooking) {
      setMessage('Jadwal bertabrakan dengan booking pending atau confirmed.')
      return
    }

    try {
      const input = {
        studioId: selectedStudio,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        reason: reason.trim() || (status === 'maintenance' ? 'Maintenance' : 'Diblokir admin'),
        status,
      }
      const block = editingBlockId
        ? await blockService.update(editingBlockId, input)
        : await blockService.create(input)
      setBlocks((current) => editingBlockId
        ? current.map((item) => item.id === editingBlockId ? block : item)
        : [...current, block])
      setReason('')
      setEditingBlockId('')
      setMessage(editingBlockId ? 'Jadwal berhasil diperbarui.' : 'Jadwal berhasil diblokir.')
    } catch (creationError) {
      setMessage(creationError instanceof Error ? creationError.message : 'Jadwal gagal diblokir.')
    }
  }

  const editBlock = (block: AvailabilityBlock) => {
    const start = new Date(block.startAt)
    const end = new Date(block.endAt)
    setSelectedStudio(block.studioId)
    setStartDate(toLocalDateValue(start))
    setStartHour(start.getHours())
    setEndDate(toLocalDateValue(end))
    setEndHour(end.getHours())
    setReason(block.reason)
    setStatus(block.status)
    setEditingBlockId(block.id)
    setMessage('')
  }

  const cancelEdit = () => {
    setEditingBlockId('')
    setReason('')
    setMessage('')
  }

  const removeBlock = async (block: AvailabilityBlock) => {
    if (!window.confirm(`Batalkan jadwal "${block.reason || 'Tanpa alasan'}"? Slot akan kembali tersedia.`)) return
    try {
      await blockService.remove(block.id)
      setBlocks((current) => current.filter((item) => item.id !== block.id))
      if (editingBlockId === block.id) cancelEdit()
      setMessage('Jadwal berhasil dibatalkan dan slot kembali tersedia.')
    } catch (removalError) {
      setMessage(removalError instanceof Error ? removalError.message : 'Jadwal gagal dibatalkan.')
    }
  }

  return (
    <div>
      <div className="admin-heading">
        <div><span className="eyebrow">Jadwal</span><h1>Kalender seluruh studio</h1></div>
      </div>
      <div className="admin-split">
        <section className="admin-card form-panel">
          <div className="card-heading">
            <div><h2>{editingBlockId ? 'Edit jadwal' : 'Blok jadwal'}</h2><p>Gunakan untuk maintenance atau kebutuhan internal.</p></div>
            {editingBlockId && <button className="button button-small button-secondary" type="button" onClick={cancelEdit}>Batal edit</button>}
          </div>
          <form onSubmit={handleCreate}>
            <label>Studio
              <select value={selectedStudio} onChange={(event) => setSelectedStudio(event.target.value)} required>
                {studios.map((studio) => <option key={studio.id} value={studio.id}>{studio.name}</option>)}
              </select>
            </label>
            <label>Jenis
              <select value={status} onChange={(event) => setStatus(event.target.value as BlockStatus)}>
                <option value="maintenance">Maintenance</option>
                <option value="blocked">Blok internal</option>
              </select>
            </label>
            <label>Mulai
              <span className="booking-start-fields">
                <input
                  aria-label="Tanggal mulai"
                  type="date"
                  min={minimumDate}
                  value={startDate}
                  onChange={(event) => {
                    const nextStartDate = event.target.value
                    setStartDate(nextStartDate)
                    setEndDate((current) => {
                      if (current < nextStartDate) return startHour === 23 ? addDays(nextStartDate, 1) : nextStartDate
                      if (current === nextStartDate && startHour === 23) return addDays(nextStartDate, 1)
                      return current
                    })
                    if (endDate <= nextStartDate && endHour <= startHour && startHour < 23) {
                      setEndHour(startHour + 1)
                    }
                  }}
                  required
                />
                <select
                  aria-label="Jam mulai"
                  value={startHour}
                  onChange={(event) => {
                    const nextStartHour = Number(event.target.value)
                    setStartHour(nextStartHour)
                    if (endDate === startDate && nextStartHour === 23) {
                      setEndDate(addDays(startDate, 1))
                      setEndHour(0)
                    } else if (endDate === startDate && endHour <= nextStartHour) {
                      setEndHour(nextStartHour + 1)
                    }
                  }}
                >
                  {hourOptions.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
                </select>
              </span>
            </label>
            <label>Selesai
              <span className="booking-start-fields">
                <input
                  aria-label="Tanggal selesai"
                  type="date"
                  min={startHour === 23 ? addDays(startDate, 1) : startDate}
                  value={endDate}
                  onChange={(event) => {
                    const nextEndDate = event.target.value
                    setEndDate(nextEndDate)
                    if (nextEndDate === startDate && endHour <= startHour) setEndHour(startHour + 1)
                  }}
                  required
                />
                <select aria-label="Jam selesai" value={endHour} onChange={(event) => setEndHour(Number(event.target.value))}>
                  {hourOptions
                    .filter((hour) => endDate > startDate || hour > startHour)
                    .map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
                </select>
              </span>
            </label>
            <label>Alasan<textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
            {message && <div className="alert alert-info">{message}</div>}
            <button className="button button-full" type="submit">{editingBlockId ? 'Simpan perubahan' : 'Simpan blok'}</button>
          </form>
        </section>
        <section className="admin-card calendar-panel">
          <div className="filter-bar compact-filter">
            <label>Filter studio
              <select value={selectedStudio} onChange={(event) => setSelectedStudio(event.target.value)}>
                {studios.map((studio) => <option key={studio.id} value={studio.id}>{studio.name}</option>)}
              </select>
            </label>
          </div>
          {loading ? <LoadingState /> : <AvailabilityCalendar events={events} studioId={selectedStudio} height={680} />}
        </section>
      </div>
      <section className="admin-card schedule-block-list">
        <div className="card-heading">
          <div><h2>Maintenance dan blok terjadwal</h2><p>Edit jadwal atau batalkan agar slot kembali tersedia.</p></div>
        </div>
        <div className="booking-admin-list">
          {blocks
            .filter((block) => block.studioId === selectedStudio)
            .sort((a, b) => a.startAt.localeCompare(b.startAt))
            .map((block) => (
              <article className="booking-admin-card" key={block.id}>
                <div className="booking-admin-top">
                  <div><strong>{block.reason || 'Tanpa alasan'}</strong><span>{block.status === 'maintenance' ? 'Maintenance' : 'Blok internal'}</span></div>
                </div>
                <div className="booking-admin-detail">
                  <div><span>Mulai</span><strong>{formatDateTime(block.startAt)}</strong></div>
                  <div><span>Selesai</span><strong>{formatDateTime(block.endAt)}</strong></div>
                </div>
                <div className="booking-actions">
                  <button className="button button-small button-secondary" type="button" onClick={() => editBlock(block)}>Edit</button>
                  <button className="button button-small button-secondary" type="button" onClick={() => void removeBlock(block)}>Batalkan</button>
                </div>
              </article>
            ))}
          {!blocks.some((block) => block.studioId === selectedStudio) && <p>Belum ada maintenance atau blok untuk studio ini.</p>}
        </div>
      </section>
    </div>
  )
}
