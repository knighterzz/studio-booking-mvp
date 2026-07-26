import { mockBlocks } from '../data/mockData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AvailabilityBlock, BlockStatus } from '../types'
import { storage } from './storage'
import { notifyDataChanged } from './dataEvents'
import { bookingService } from './bookingService'

const KEY = 'studio-booking.blocks'

const mapBlock = (row: Record<string, unknown>): AvailabilityBlock => ({
  id: String(row.id),
  studioId: String(row.studio_id),
  startAt: String(row.start_at),
  endAt: String(row.end_at),
  reason: String(row.reason),
  status: String(row.status) as BlockStatus,
  createdAt: String(row.created_at),
})

export const blockService = {
  async list(): Promise<AvailabilityBlock[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('availability_blocks').select('*').order('start_at')
      if (error) throw error
      return (data ?? []).map((row: Record<string, unknown>) => mapBlock(row))
    }

    const current = storage.get<AvailabilityBlock[]>(KEY, [])
    if (storage.has(KEY)) return current
    storage.set(KEY, mockBlocks)
    return mockBlocks
  },

  async create(input: Omit<AvailabilityBlock, 'id' | 'createdAt'>): Promise<AvailabilityBlock> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('availability_blocks')
        .insert({
          studio_id: input.studioId,
          start_at: input.startAt,
          end_at: input.endAt,
          reason: input.reason,
          status: input.status,
        })
        .select()
        .single()
      if (error) throw error
      const block = mapBlock(data as Record<string, unknown>)
      notifyDataChanged()
      return block
    }

    const bookings = await bookingService.list()
    const startTime = new Date(input.startAt).getTime()
    const endTime = new Date(input.endAt).getTime()
    const overlapsBooking = bookings.some((booking) =>
      booking.studioId === input.studioId
      && ['pending', 'confirmed'].includes(booking.status)
      && startTime < new Date(booking.endAt).getTime()
      && endTime > new Date(booking.startAt).getTime(),
    )
    if (overlapsBooking) {
      throw new Error('Jadwal maintenance bertabrakan dengan booking pending atau confirmed.')
    }

    const block: AvailabilityBlock = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }
    const items = await this.list()
    storage.set(KEY, [...items, block])
    notifyDataChanged()
    return block
  },

  async update(id: string, input: Omit<AvailabilityBlock, 'id' | 'createdAt'>): Promise<AvailabilityBlock> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('availability_blocks')
        .update({
          studio_id: input.studioId,
          start_at: input.startAt,
          end_at: input.endAt,
          reason: input.reason,
          status: input.status,
        })
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      const block = mapBlock(data as Record<string, unknown>)
      notifyDataChanged()
      return block
    }

    const bookings = await bookingService.list()
    const startTime = new Date(input.startAt).getTime()
    const endTime = new Date(input.endAt).getTime()
    const overlapsBooking = bookings.some((booking) =>
      booking.studioId === input.studioId
      && ['pending', 'confirmed'].includes(booking.status)
      && startTime < new Date(booking.endAt).getTime()
      && endTime > new Date(booking.startAt).getTime(),
    )
    if (overlapsBooking) {
      throw new Error('Jadwal maintenance bertabrakan dengan booking pending atau confirmed.')
    }

    const items = await this.list()
    const current = items.find((block) => block.id === id)
    if (!current) throw new Error('Jadwal maintenance tidak ditemukan.')
    const updated = { ...current, ...input }
    storage.set(KEY, items.map((block) => block.id === id ? updated : block))
    notifyDataChanged()
    return updated
  },

  async remove(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('availability_blocks').delete().eq('id', id)
      if (error) throw error
      notifyDataChanged()
      return
    }

    const items = await this.list()
    if (!items.some((block) => block.id === id)) throw new Error('Jadwal maintenance tidak ditemukan.')
    storage.set(KEY, items.filter((block) => block.id !== id))
    notifyDataChanged()
  },

  async removeByStudio(studioId: string): Promise<void> {
    if (isSupabaseConfigured) return
    const items = await this.list()
    storage.set(KEY, items.filter((block) => block.studioId !== studioId))
    notifyDataChanged()
  },
}
