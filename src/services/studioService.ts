import { mockStudios } from '../data/mockData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { Studio } from '../types'
import { blockService } from './blockService'
import { bookingService } from './bookingService'
import { storage } from './storage'
import { notifyDataChanged } from './dataEvents'

const KEY = 'studio-booking.studios'

const mapStudio = (row: Record<string, unknown>): Studio => ({
  id: String(row.id),
  name: String(row.name),
  slug: String(row.slug),
  description: String(row.description ?? ''),
  pricePerHour: Number(row.price_per_hour ?? 0),
  status: row.status === 'inactive' ? 'inactive' : 'active',
  capacity: Number(row.capacity ?? 0),
  facilities: Array.isArray(row.facilities) ? row.facilities.map(String) : [],
  accent: String(row.accent ?? 'violet'),
})

export const studioService = {
  async list(): Promise<Studio[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('studios').select('*').order('name')
      if (error) throw error
      return (data ?? []).map((row: Record<string, unknown>) => mapStudio(row))
    }

    const current = storage.get<Studio[]>(KEY, [])
    if (storage.has(KEY)) return current
    storage.set(KEY, mockStudios)
    return mockStudios
  },

  async save(studio: Studio): Promise<Studio> {
    if (isSupabaseConfigured && supabase) {
      const payload = {
        id: studio.id,
        name: studio.name,
        slug: studio.slug,
        description: studio.description,
        price_per_hour: studio.pricePerHour,
        status: studio.status,
        capacity: studio.capacity,
        facilities: studio.facilities,
        accent: studio.accent,
      }
      const { data, error } = await supabase.from('studios').upsert(payload).select().single()
      if (error) throw error
      const saved = mapStudio(data as Record<string, unknown>)
      notifyDataChanged()
      return saved
    }

    const items = await this.list()
    const next = items.some((item) => item.id === studio.id)
      ? items.map((item) => (item.id === studio.id ? studio : item))
      : [...items, studio]
    storage.set(KEY, next)
    notifyDataChanged()
    return studio
  },

  async remove(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('delete_studio_with_related_data', { p_studio_id: id })
      if (error) throw error
      notifyDataChanged()
      return
    }

    const items = await this.list()
    if (!items.some((studio) => studio.id === id)) throw new Error('Studio tidak ditemukan.')
    await bookingService.removeByStudio(id)
    await blockService.removeByStudio(id)
    storage.set(KEY, items.filter((studio) => studio.id !== id))
    notifyDataChanged()
  },
}
