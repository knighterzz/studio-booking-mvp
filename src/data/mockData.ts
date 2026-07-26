import type { AvailabilityBlock, Booking, Studio } from '../types'

const today = new Date()
const dateAt = (dayOffset: number, hour: number) => {
  const date = new Date(today)
  date.setDate(today.getDate() + dayOffset)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

export const mockStudios: Studio[] = [
  {
    id: 'studio-a',
    name: 'Studio A',
    slug: 'studio-a',
    description: 'Ruang utama untuk foto produk, campaign, dan produksi konten.',
    pricePerHour: 250000,
    status: 'active',
    capacity: 12,
    facilities: ['Backdrop system', '2 studio light', 'Makeup corner', 'AC'],
    accent: 'violet',
  },
  {
    id: 'studio-b',
    name: 'Studio B',
    slug: 'studio-b',
    description: 'Studio compact untuk podcast, interview, dan live streaming.',
    pricePerHour: 180000,
    status: 'active',
    capacity: 6,
    facilities: ['Acoustic panel', '3 microphone', 'Mixer audio', 'AC'],
    accent: 'amber',
  },
  {
    id: 'studio-c',
    name: 'Studio C',
    slug: 'studio-c',
    description: 'Ruang fleksibel untuk workshop kecil, casting, dan meeting kreatif.',
    pricePerHour: 150000,
    status: 'active',
    capacity: 16,
    facilities: ['Projector', 'Whiteboard', '20 chairs', 'Pantry access'],
    accent: 'cyan',
  },
]

export const mockBookings: Booking[] = [
  {
    id: 'booking-demo-1',
    studioId: 'studio-a',
    customerName: 'Demo Customer',
    phone: '628123456789',
    startAt: dateAt(1, 10),
    endAt: dateAt(1, 12),
    durationHours: 2,
    notes: 'Foto katalog',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'booking-demo-2',
    studioId: 'studio-b',
    customerName: 'Pending Customer',
    phone: '628987654321',
    startAt: dateAt(2, 14),
    endAt: dateAt(2, 16),
    durationHours: 2,
    notes: 'Podcast episode',
    status: 'pending',
    createdAt: new Date().toISOString(),
  },
]

export const mockBlocks: AvailabilityBlock[] = [
  {
    id: 'block-demo-1',
    studioId: 'studio-c',
    startAt: dateAt(3, 9),
    endAt: dateAt(3, 13),
    reason: 'Perawatan AC',
    status: 'maintenance',
    createdAt: new Date().toISOString(),
  },
]
