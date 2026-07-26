import FullCalendar from '@fullcalendar/react'
import themePlugin from '@fullcalendar/react/themes/pulse'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import interactionPlugin from '@fullcalendar/react/interaction'
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/pulse/theme.css'
import '@fullcalendar/react/themes/pulse/palettes/purple.css'
import type { CalendarEvent } from '../types'

interface AvailabilityCalendarProps {
  events: CalendarEvent[]
  studioId?: string
  onSlotSelect?: (start: Date, end: Date) => void
  height?: number | 'auto'
}

const createAvailableBackground = (studioId?: string) => {
  const events = []
  const start = new Date()
  start.setDate(start.getDate() - 35)
  start.setHours(9, 0, 0, 0)

  for (let day = 0; day < 180; day += 1) {
    const slotStart = new Date(start)
    slotStart.setDate(start.getDate() + day)
    const slotEnd = new Date(slotStart)
    slotEnd.setHours(24, 0, 0, 0)
    events.push({
      id: `available-${studioId ?? 'all'}-${day}`,
      start: slotStart.toISOString(),
      end: slotEnd.toISOString(),
      display: 'background',
      backgroundColor: 'rgba(34, 197, 94, 0.12)',
      borderColor: 'transparent',
      extendedProps: { kind: 'available', studioId },
    })
  }

  return events
}

export function AvailabilityCalendar({
  events,
  studioId,
  onSlotSelect,
  height = 'auto',
}: AvailabilityCalendarProps) {
  const filtered = studioId ? events.filter((event) => event.extendedProps.studioId === studioId) : events
  const calendarEvents = [...createAvailableBackground(studioId), ...filtered]
  const eventRevision = filtered
    .map((event) => `${event.id}:${event.start}:${event.end}:${event.extendedProps.status}`)
    .sort()
    .join('|')

  return (
    <div className="calendar-shell">
      <div className="calendar-legend" aria-label="Legenda status kalender">
        <span><i className="legend-dot available" />Tersedia</span>
        <span><i className="legend-dot pending" />Pending</span>
        <span><i className="legend-dot booked" />Terbooking</span>
        <span><i className="legend-dot maintenance" />Maintenance</span>
      </div>
      <FullCalendar
        key={`${studioId ?? 'all'}:${eventRevision}`}
        plugins={[themePlugin, dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay',
        }}
        todayText="Hari ini"
        monthText="Bulan"
        weekTextLong="Minggu"
        dayText="Hari"
        allDaySlot={false}
        slotMinTime="09:00:00"
        slotMaxTime="24:00:00"
        slotDuration="01:00:00"
        slotHeaderFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        displayEventEnd
        businessHours={{ daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startTime: '09:00', endTime: '24:00' }}
        selectable={Boolean(onSlotSelect)}
        selectMirror
        selectOverlap={(event: { display?: string }) => event.display === 'background'}
        select={(info: { start: Date; end: Date }) => onSlotSelect?.(info.start, info.end)}
        events={calendarEvents}
        eventDisplay="block"
        height={height}
        nowIndicator
        dayMaxEvents
      />
    </div>
  )
}
