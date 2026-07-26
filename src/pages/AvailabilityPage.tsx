import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AvailabilityCalendar } from '../components/AvailabilityCalendar'
import { LoadingState } from '../components/LoadingState'
import { blockService } from '../services/blockService'
import { bookingService } from '../services/bookingService'
import { toCalendarEvents } from '../services/calendarService'
import { studioService } from '../services/studioService'
import { DATA_CHANGED_EVENT } from '../services/dataEvents'
import type { AvailabilityBlock, Booking, Studio } from '../types'

export function AvailabilityPage() {
  const navigate = useNavigate()
  const [studios, setStudios] = useState<Studio[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([])
  const [selectedStudio, setSelectedStudio] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadAvailability = () => {
      void Promise.all([studioService.list(), bookingService.list(), blockService.list()])
        .then(([studioData, bookingData, blockData]) => {
        setStudios(studioData)
        setBookings(bookingData)
        setBlocks(blockData)
        setSelectedStudio((current) => current || studioData[0]?.id || '')
      })
      .finally(() => setLoading(false))
    }

    loadAvailability()
    window.addEventListener(DATA_CHANGED_EVENT, loadAvailability)
    window.addEventListener('focus', loadAvailability)
    const refreshInterval = window.setInterval(loadAvailability, 10_000)

    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, loadAvailability)
      window.removeEventListener('focus', loadAvailability)
      window.clearInterval(refreshInterval)
    }
  }, [])

  const events = useMemo(() => toCalendarEvents(bookings, blocks), [bookings, blocks])

  const handleSlotSelect = (start: Date, end: Date) => {
    const normalizedStart = new Date(start)
    const selectedHours = (end.getTime() - start.getTime()) / 3_600_000

    if (selectedHours >= 24 || normalizedStart.getHours() < 9) {
      normalizedStart.setHours(9, 0, 0, 0)
    }
    const normalizedEnd = new Date(normalizedStart.getTime() + 3_600_000)

    const params = new URLSearchParams({
      studio: selectedStudio,
      start: normalizedStart.toISOString(),
      end: normalizedEnd.toISOString(),
    })
    navigate(`/booking?${params.toString()}`)
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading compact">
          <span className="eyebrow">Kalender ketersediaan</span>
          <h1>Cari jadwal kosong sebelum booking.</h1>
          <p>Klik atau tarik slot pada tampilan minggu dan hari untuk membuka form booking.</p>
        </div>
        <div className="filter-bar">
          <label>
            Studio
            <select value={selectedStudio} onChange={(event) => setSelectedStudio(event.target.value)}>
              {studios.map((studio) => <option key={studio.id} value={studio.id}>{studio.name}</option>)}
            </select>
          </label>
        </div>
        {loading ? <LoadingState /> : (
          <AvailabilityCalendar events={events} studioId={selectedStudio} onSlotSelect={handleSlotSelect} />
        )}
      </div>
    </section>
  )
}
