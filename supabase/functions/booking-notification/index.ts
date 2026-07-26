const graphVersion = Deno.env.get('WHATSAPP_API_VERSION')
const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN')
const webhookSecret = Deno.env.get('DATABASE_WEBHOOK_SECRET')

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
  if (request.headers.get('x-webhook-secret') !== webhookSecret) return new Response('Forbidden', { status: 403 })
  const payload = await request.json()
  const booking = payload.record
  const previous = payload.old_record
  if (!booking?.phone || booking.status === previous?.status) return Response.json({ ok: true })

  const messages: Record<string, string> = {
    confirmed: `Booking kamu sudah dikonfirmasi.\nID: ${String(booking.id).slice(0, 8)}\nJadwal: ${new Date(booking.start_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`,
    rejected: `Booking kamu belum dapat disetujui.\nID: ${String(booking.id).slice(0, 8)}\nSilakan pilih jadwal lain atau hubungi admin.`,
    cancelled: `Booking kamu telah dibatalkan.\nID: ${String(booking.id).slice(0, 8)}`,
    completed: `Booking kamu telah selesai. Terima kasih telah menggunakan studio kami.`,
  }
  const message = messages[booking.status]
  if (message) await sendText(String(booking.phone), message)
  return Response.json({ ok: true })
})
