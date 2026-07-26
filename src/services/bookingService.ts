import { mockBookings } from '../data/mockData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { Booking, BookingInput, BookingStatus } from '../types'
import { storage } from './storage'
import { notifyDataChanged } from './dataEvents'

const KEY = 'studio-booking.bookings'

const mapBooking = (row: Record<string, unknown>): Booking => ({
  id: String(row.id),
  studioId: String(row.studio_id),
  customerName: String(row.customer_name),
  phone: String(row.phone),
  startAt: String(row.start_at),
  endAt: String(row.end_at),
  durationHours: Number(row.duration_hours),
  notes: String(row.notes ?? ''),
  status: String(row.status) as BookingStatus,
  createdAt: String(row.created_at),
})

export const bookingService = {
  async list(includeCustomer = false): Promise<Booking[]> {
    if (isSupabaseConfigured && supabase) {
      if (includeCustomer) {
        const { data, error } = await supabase.from('bookings').select('*').order('start_at')
        if (error) throw error
        return (data ?? []).map((row: Record<string, unknown>) => mapBooking(row))
      }

      const { data, error } = await supabase.rpc('get_booking_calendar')
      if (error) throw error
      return (data ?? []).map((row: Record<string, unknown>) => mapBooking({
        ...row,
        customer_name: '',
        phone: '',
        notes: '',
        created_at: row.created_at ?? row.start_at,
      }))
    }

    const current = storage.get<Booking[]>(KEY, [])
    if (storage.has(KEY)) return current
    storage.set(KEY, mockBookings)
    return mockBookings
  },

  async create(input: BookingInput, initialStatus: BookingStatus = 'pending', source = 'website'): Promise<Booking> {
    if (isSupabaseConfigured && supabase) {
      if (source === 'website' && initialStatus === 'pending') {
        const { data, error } = await supabase
          .rpc('create_public_booking', {
            p_studio_id: input.studioId,
            p_customer_name: input.customerName,
            p_phone: input.phone,
            p_start_at: input.startAt,
            p_end_at: input.endAt,
            p_notes: input.notes,
          })
          .single()
        if (error) throw error
        const booking = mapBooking(data as Record<string, unknown>)
        notifyDataChanged()
        return booking
      }

      const { data, error } = await supabase
        .from('bookings')
        .insert({
          studio_id: input.studioId,
          customer_name: input.customerName,
          phone: input.phone,
          start_at: input.startAt,
          end_at: input.endAt,
          notes: input.notes,
          status: initialStatus,
          source,
        })
        .select()
        .single()
      if (error) throw error
      const booking = mapBooking(data as Record<string, unknown>)
      notifyDataChanged()
      return booking
    }

    const booking: Booking = {
      ...input,
      id: crypto.randomUUID(),
      status: initialStatus,
      createdAt: new Date().toISOString(),
    }
    const items = await this.list()
    storage.set(KEY, [...items, booking])
    notifyDataChanged()
    return booking
  },

  async updateStatus(id: string, status: BookingStatus): Promise<Booking> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      const booking = mapBooking(data as Record<string, unknown>)
      notifyDataChanged()
      return booking
    }

    const items = await this.list()
    const current = items.find((item) => item.id === id)
    if (!current) throw new Error('Booking tidak ditemukan.')
    const updated = { ...current, status }
    storage.set(KEY, items.map((item) => (item.id === id ? updated : item)))
    notifyDataChanged()
    return updated
  },

  async removeByStudio(studioId: string): Promise<void> {
    if (isSupabaseConfigured) return
    const items = await this.list()
    storage.set(KEY, items.filter((booking) => booking.studioId !== studioId))
    notifyDataChanged()
  },
}
