# Studio Booking MVP

Website penyewaan studio berbasis React, TypeScript, FullCalendar, Supabase, dan WhatsApp Cloud API.

Project ini mengikuti flow berikut:

1. Customer melihat profil, harga, dan kalender studio.
2. Customer memilih jadwal atau mengirim form melalui WhatsApp.
3. Booking disimpan dengan status `pending`.
4. Admin menerima notifikasi dan melakukan review.
5. Admin mengubah status menjadi `confirmed`, `rejected`, `completed`, atau `cancelled`.
6. Kalender dan notifikasi customer mengikuti perubahan status.

Dokumen konsep awal tersedia di `docs/Studio_Booking_System_Concept.md`.

## Fitur

### Website customer

- Landing page responsif.
- Daftar studio, fasilitas, kapasitas, dan harga.
- Kalender ketersediaan per bulan, minggu, dan hari.
- Status kalender: tersedia, pending, terbooking, dan maintenance.
- Pemilihan slot dari kalender.
- Validasi bentrok jadwal.
- Form booking dengan estimasi biaya.
- Tombol konfirmasi lanjutan melalui WhatsApp.

### Dashboard admin

- Login menggunakan Supabase Auth.
- Login demo saat Supabase belum dikonfigurasi.
- Ringkasan pending, confirmed, studio aktif, dan estimasi revenue.
- Review dan perubahan status booking.
- Tambah booking manual.
- Blok jadwal maintenance atau kebutuhan internal.
- Kelola nama, deskripsi, harga, fasilitas, kapasitas, dan status studio.
- Riwayat booking tersedia melalui filter status.

### Backend

- PostgreSQL melalui Supabase.
- Row Level Security.
- Data customer tidak dibuka melalui kalender publik.
- Pencegahan jadwal booking yang tumpang tindih pada level database.
- Pencegahan booking pada jadwal maintenance.
- Riwayat perubahan status.
- WhatsApp webhook untuk menerima form booking berbentuk teks.
- Notifikasi WhatsApp saat status booking berubah.

## Menjalankan project dalam mode demo

Persyaratan:

- Node.js 20.19 atau lebih baru.
- npm.

Jalankan:

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite.

Tanpa file `.env`, aplikasi otomatis menggunakan localStorage. Semua halaman publik tetap berfungsi.

Login admin demo:

```text
Email: admin@studio.local
Password: admin123
```

Data demo dapat direset dengan menghapus localStorage dan sessionStorage browser.

## Menghubungkan Supabase

### 1. Buat project Supabase

Buat project baru melalui dashboard Supabase.

### 2. Jalankan migration

Buka SQL Editor, lalu jalankan:

```text
supabase/migrations/001_initial_schema.sql
```

Migration membuat tabel:

- `studios`
- `bookings`
- `admins`
- `availability_blocks`
- `booking_status_history`
- `admin_notification_targets`

Migration juga membuat fungsi kalender publik, trigger validasi konflik, RLS, dan tiga studio awal.

### 3. Buat akun admin

Buat user melalui Authentication > Users. Salin UUID user tersebut.

Tambahkan user ke tabel admin:

```sql
insert into public.admins (user_id, name, phone)
values ('UUID_USER_AUTH', 'Admin Studio', '6281234567890');
```

### 4. Buat environment file

Salin `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Isi nilainya:

```env
VITE_SUPABASE_URL=https://PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=SUPABASE_PUBLISHABLE_KEY
VITE_WHATSAPP_NUMBER=6281234567890
VITE_STUDIO_NAME=Ruang Reka Studio
```

Jangan menaruh service role key di frontend.

## WhatsApp chatbot

Webhook menerima kata apa pun lalu mengirim format berikut:

```text
BOOKING
Nama: Nama Anda
Studio: Studio A
Tanggal: 2026-08-01
Jam: 10:00
Durasi: 2
Catatan: Foto produk
```

Customer mengirim form tersebut dalam satu pesan. Webhook memvalidasi studio, tanggal, dan konflik jadwal. Booking yang valid masuk sebagai `pending`.

### Deploy Edge Functions

Pasang Supabase CLI, login, dan hubungkan project. Kemudian jalankan:

```bash
supabase functions deploy whatsapp-webhook --no-verify-jwt
supabase functions deploy booking-notification --no-verify-jwt
```

Tambahkan secrets:

```bash
supabase secrets set WHATSAPP_API_VERSION=VERSI_GRAPH_API
supabase secrets set WHATSAPP_PHONE_NUMBER_ID=PHONE_NUMBER_ID
supabase secrets set WHATSAPP_ACCESS_TOKEN=ACCESS_TOKEN
supabase secrets set WHATSAPP_VERIFY_TOKEN=VERIFY_TOKEN_BEBAS
supabase secrets set ADMIN_PHONE_NUMBERS=628111111111,628222222222
supabase secrets set DATABASE_WEBHOOK_SECRET=SECRET_RANDOM
```

`WHATSAPP_API_VERSION` harus diisi dengan versi Graph API yang aktif pada akun Meta kamu, misalnya format `vXX.X`.

### Hubungkan Meta webhook

Gunakan URL berikut sebagai callback URL:

```text
https://PROJECT_REF.supabase.co/functions/v1/whatsapp-webhook
```

Gunakan nilai `WHATSAPP_VERIFY_TOKEN` sebagai verify token. Subscribe ke event `messages`.

### Notifikasi perubahan status

Buat Database Webhook pada tabel `bookings` untuk event `UPDATE`.

URL:

```text
https://PROJECT_REF.supabase.co/functions/v1/booking-notification
```

Tambahkan header:

```text
x-webhook-secret: nilai DATABASE_WEBHOOK_SECRET
```

Saat admin mengubah status, customer akan menerima pesan untuk `confirmed`, `rejected`, `cancelled`, atau `completed`.

## Struktur folder

```text
src/
├── components/          Komponen UI dan kalender
├── contexts/            Auth context
├── data/                Data demo
├── lib/                 Supabase dan formatter
├── pages/               Halaman publik
├── pages/admin/         Dashboard admin
├── services/            Akses Supabase dan localStorage
├── types/               TypeScript types
├── App.tsx              Routing
└── styles.css           Seluruh styling

supabase/
├── functions/
│   ├── booking-notification/
│   └── whatsapp-webhook/
└── migrations/
    └── 001_initial_schema.sql
```

## Status booking

```text
Draft -> Pending -> Confirmed -> Completed
                  -> Rejected
                  -> Cancelled
```

## Scripts

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

## Deployment frontend

Build command:

```bash
npm run build
```

Output directory:

```text
dist
```

Atur rewrite seluruh route ke `/index.html` agar React Router tetap berfungsi saat halaman dibuka langsung.

## Pengembangan berikutnya

- Payment gateway.
- Reminder H-1.
- Google Calendar sync.
- Upload galeri melalui Supabase Storage.
- Promo dan voucher.
- Laporan okupansi dan pendapatan.
- Multi cabang.
- Rate limiting dan CAPTCHA pada form publik.
