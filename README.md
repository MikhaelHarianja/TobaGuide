# TobaGuide — React + Vite + Supabase

Aplikasi demonstrasi marketplace pemandu wisata Danau Toba.

## Quick start

```bash
npm install
```

Buat `.env.local` dari `.env.example` dan isi:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Jangan pernah menaruh Supabase Secret/service_role key di browser, `VITE_` variable, atau GitHub.

## Database yang sudah ada

Project Supabase TobaGuide telah menjalankan schema V1 (`supabase/migrations/001_initial_schema.sql`). Jangan jalankan V1 kembali pada project yang sudah memiliki tabel.

Pada project yang sudah ada, jalankan satu kali secara berurutan:

1. `supabase/migrations/002_demo_catalog.sql`
2. `supabase/migrations/003_security_and_public_directory.sql`

Lihat `PANDUAN_SETUP_SUPABASE.md` untuk petunjuk lengkap dan pengaturan Auth/Vercel.

## Jalankan aplikasi

```bash
npm run dev
```

Buka `http://localhost:3000`.

## Build

```bash
npm run build
```

Output Vite adalah `dist/`.

## Fitur backend

- Supabase Auth untuk login/registrasi wisatawan dan Guide.
- Profil Guide dan verifikasi Admin.
- Katalog Guide dan paket wisata.
- Booking melalui RPC dengan validasi role dan status di database.
- Pembayaran simulasi manual dengan bukti di private Supabase Storage.
- Tiket dan ulasan.
- RLS untuk membatasi akses data per pengguna/role.

## Batasan demonstrasi

Data lama dari `localStorage` tidak otomatis dipindahkan. Guide demo adalah katalog, bukan akun login. Belum ada payment gateway. Dokumen verifikasi Guide hanya menyimpan nama dokumen, belum upload file.

## WhatsApp contact

- Wisatawan dapat menghubungi WhatsApp Admin saat booking berstatus `Menunggu Verifikasi Admin`. Nomor publik yang dipakai adalah `6281260666804` (format internasional tanpa `+`).
- Profil Guide menampilkan nomor WhatsApp contoh yang tidak dapat diklik dan bukan nomor kontak sungguhan.
- Untuk mengganti nomor Admin di kemudian hari, ubah konstanta `ADMIN_WHATSAPP_NUMBER` pada `src/lib/whatsapp.ts`, lalu build dan deploy ulang.
