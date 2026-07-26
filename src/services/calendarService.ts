import type { AvailabilityBlock, Booking, CalendarEvent } from '../types'

const COLORS = {
  pending: '#f59e0b',
  confirmed: '#ef4444',
  completed: '#64748b',
  rejected: '#94a3b8',
  cancelled: '#94a3b8',
  draft: '#cbd5e1',
  maintenance: '#64748b',
  blocked: '#334155',
}

export const toCalendarEvents = (bookings: Booking[], blocks: AvailabilityBlock[]): CalendarEvent[] => {
  const bookingEvents = bookings
    .filter((booking) => !['rejected', 'cancelled'].includes(booking.status))
    .map<CalendarEvent>((booking) => ({
      id: booking.id,
      title: booking.status === 'pending' ? 'Pending' : 'Terbooking',
      start: booking.startAt,
      end: booking.endAt,
      backgroundColor: COLORS[booking.status],
      borderColor: COLORS[booking.status],
      textColor: '#ffffff',
      extendedProps: {
        kind: 'booking',
        studioId: booking.studioId,
        status: booking.status,
      },
    }))

  const blockEvents = blocks.map<CalendarEvent>((block) => ({
    id: block.id,
    title: block.status === 'maintenance' ? 'Maintenance' : 'Diblokir',
    start: block.startAt,
    end: block.endAt,
    backgroundColor: COLORS[block.status],
    borderColor: COLORS[block.status],
    textColor: '#ffffff',
    extendedProps: {
      kind: 'block',
      studioId: block.studioId,
      status: block.status,
    },
  }))

  return [...bookingEvents, ...blockEvents]
}
