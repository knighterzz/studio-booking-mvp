export type StudioStatus = 'active' | 'inactive'
export type BookingStatus = 'draft' | 'pending' | 'confirmed' | 'completed' | 'rejected' | 'cancelled'
export type BlockStatus = 'maintenance' | 'blocked'

export interface Studio {
  id: string
  name: string
  slug: string
  description: string
  pricePerHour: number
  status: StudioStatus
  capacity: number
  facilities: string[]
  accent: string
}

export interface Booking {
  id: string
  studioId: string
  customerName: string
  phone: string
  startAt: string
  endAt: string
  durationHours: number
  notes: string
  status: BookingStatus
  createdAt: string
}

export interface BookingInput {
  studioId: string
  customerName: string
  phone: string
  startAt: string
  endAt: string
  durationHours: number
  notes: string
}

export interface AvailabilityBlock {
  id: string
  studioId: string
  startAt: string
  endAt: string
  reason: string
  status: BlockStatus
  createdAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  start: string
  end: string
  backgroundColor: string
  borderColor: string
  textColor: string
  extendedProps: {
    kind: 'booking' | 'block'
    studioId: string
    status: BookingStatus | BlockStatus
  }
}
