# Sistem Website Penyewaan Studio

## Tujuan

Menyediakan website profil studio yang terintegrasi dengan kalender
ketersediaan, chatbot WhatsApp, dan dashboard admin.

## Flow

``` text
Customer
    │
    ▼
Landing Page
    │
    ├─ Lihat Studio
    ├─ Lihat Harga
    ├─ Lihat Galeri
    └─ Lihat Kalender Ketersediaan
    │
    ▼
Klik Booking
    │
    ▼
WhatsApp Chatbot
    │
    ├─ Nama
    ├─ Nomor HP
    ├─ Studio
    ├─ Tanggal
    ├─ Jam
    ├─ Durasi
    └─ Catatan
    │
    ▼
Konfirmasi Data
    │
    ▼
Simpan Booking (Pending)
    │
    ├─ Customer menerima:
    │  "Pesanan diterima, mohon tunggu konfirmasi dari admin."
    │
    └─ Admin menerima notifikasi ke beberapa nomor WhatsApp
          │
          ▼
     Admin Review
          │
      ┌───┴────┐
      ▼        ▼
 Confirm    Reject
      │        │
      ▼        ▼
 Update Kalender dan kirim hasil ke customer
```

## Halaman Website

-   Landing Page
-   Tentang Studio
-   Daftar Studio
-   Galeri
-   Harga
-   FAQ
-   Kontak
-   Kalender Ketersediaan
-   Booking

## Kalender

Status: - Hijau: Tersedia - Kuning: Pending - Merah: Terbooking - Abu:
Maintenance

Tampilan: - Per hari - Per minggu - Per bulan

## Dashboard Admin

-   Login
-   Kelola studio
-   Kelola jadwal
-   Tambah booking manual
-   Konfirmasi / tolak booking
-   Blok jadwal
-   Kalender seluruh studio
-   Riwayat booking

## Database Awal

### studios

-   id
-   nama
-   deskripsi
-   harga_per_jam
-   status

### bookings

-   id
-   studio_id
-   nama
-   nomor_hp
-   tanggal
-   jam_mulai
-   jam_selesai
-   durasi
-   catatan
-   status
-   created_at

### admins

-   id
-   nama
-   nomor_hp

## Integrasi

-   Website
-   Backend API
-   PostgreSQL
-   WhatsApp Chatbot
-   WhatsApp Notification Bot

## Alur Status

Draft → Pending → Confirmed → Completed ↘ Rejected ↘ Cancelled

## Pengembangan Selanjutnya

-   Payment Gateway
-   Reminder H-1
-   Google Calendar Sync
-   Promo/Voucher
-   Laporan okupansi
-   Statistik pendapatan
-   Multi cabang
