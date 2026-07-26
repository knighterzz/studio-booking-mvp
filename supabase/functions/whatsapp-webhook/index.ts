import { createClient } from 'npm:@supabase/supabase-js@2.110.8'

const corsHeaders = { 'Content-Type': 'application/json' }
const graphVersion = Deno.env.get('WHATSAPP_API_VERSION')
const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN')
const verifyToken = Deno.env.get('WHATSAPP_VERIFY_TOKEN')
const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const adminPhones = (Deno.env.get('ADMIN_PHONE_NUMBERS') ?? '').split(',').map((item) => item.trim()).filter(Boolean)
const supabase = createClient(supabaseUrl, serviceRoleKey)

const bookingTemplate = `Silakan balas dengan format berikut:\n\nBOOKING\nNama: Nama Anda\nStudio: Studio A\nTanggal: 2026-08-01\nJam: 10:00\nDurasi: 2\nCatatan: Foto produk\n\nDurasi ditulis dalam jam.`

function parseBooking(text: string) {
  const values: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const index = line.indexOf(':')
    if (index === -1) continue
    values[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim()
  }
  const duration = Number(values.durasi)
  if (!values.nama || !values.studio || !values.tanggal || !values.jam || !Number.isFinite(duration) || duration < 1) return null
  return {
    customerName: values.nama,
    studioName: values.studio,
    date: values.tanggal,
    time: values.jam,
    duration,
    notes: values.catatan ?? '',
  }
}

async function sendText(to: string, body: string) {
  if (!graphVersion || !phoneNumberId || !accessToken) throw new Error('Konfigurasi WhatsApp belum lengkap.')
  const response = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
  })
  if (!response.ok) throw new Error(await response.text())
}

Deno.serve(async (request) => {
  const url = new URL(request.url)
  if (request.method === 'GET') {
    const mode = url.searchParams.get('hub.mode')
    const token = url.searchParams.get('hub.verify_token')
    const challenge = url.searchParams.get('hub.challenge')
    if (mode === 'subscribe' && token === verifyToken) return new Response(challenge ?? '', { status: 200 })
    return new Response('Forbidden', { status: 403 })
  }

  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  try {
    const payload = await request.json()
    const message = payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]
    if (!message?.from || message?.type !== 'text') return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders })

    const from = String(message.from)
    const text = String(message.text?.body ?? '').trim()
    if (!text.toUpperCase().startsWith('BOOKING')) {
      await sendText(from, bookingTemplate)
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders })
    }

    const form = parseBooking(text)
    if (!form) {
      await sendText(from, `Format belum lengkap.\n\n${bookingTemplate}`)
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders })
    }

    const slug = form.studioName.toLowerCase().trim().replace(/\s+/g, '-')
    const { data: studio } = await supabase.from('studios').select('id,name').or(`slug.eq.${slug},name.ilike.${form.studioName}`).eq('status', 'active').maybeSingle()
    if (!studio) {
      await sendText(from, 'Studio tidak ditemukan. Gunakan nama seperti Studio A, Studio B, atau Studio C.')
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders })
    }

    const startAt = new Date(`${form.date}T${form.time}:00+07:00`)
    const endAt = new Date(startAt.getTime() + form.duration * 3_600_000)
    if (Number.isNaN(startAt.getTime()) || startAt.getTime() < Date.now()) {
      await sendText(from, 'Tanggal atau jam tidak valid. Gunakan format tanggal YYYY-MM-DD dan jam HH:MM.')
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders })
    }

    const { data: booking, error } = await supabase.from('bookings').insert({
      studio_id: studio.id,
      customer_name: form.customerName,
      phone: from,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      notes: form.notes,
      status: 'pending',
      source: 'whatsapp',
    }).select('id').single()

    if (error) {
      await sendText(from, error.message.includes('overlap') || error.message.includes('bertumbuk') || error.message.includes('diblokir')
        ? 'Slot tersebut tidak tersedia. Silakan kirim ulang form dengan waktu lain.'
        : 'Booking belum dapat disimpan. Silakan hubungi admin.')
      return new Response(JSON.stringify({ ok: false, error: error.message }), { headers: corsHeaders })
    }

    await sendText(from, `Pesanan diterima, mohon tunggu konfirmasi dari human admin.\nID booking: ${String(booking.id).slice(0, 8)}`)
    const adminMessage = `Booking baru pending\nNama: ${form.customerName}\nWhatsApp: ${from}\nStudio: ${studio.name}\nMulai: ${startAt.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}\nDurasi: ${form.duration} jam\nCatatan: ${form.notes || '-'}`
    await Promise.allSettled(adminPhones.map((phone) => sendText(phone, adminMessage)))
    return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders })
  } catch (error) {
    console.error(error)
    return new Response(JSON.stringify({ ok: false }), { status: 200, headers: corsHeaders })
  }
})
