# Panduan Integrasi Supabase — TobaGuide

Panduan ini untuk ZIP TobaGuide yang sudah menggunakan Supabase. Project Supabase `TobaGuide` di Singapore dan schema V1 sudah dibuat sebelumnya.

## 1. Urutan migrasi database (penting)

Karena schema V1 sudah dijalankan pada project Supabase Anda:

- **JANGAN jalankan ulang** `001_initial_schema.sql` pada database yang sudah berisi tabel.
- Jalankan `002_demo_catalog.sql` satu kali.
- Setelah 002 berhasil, jalankan `003_security_and_public_directory.sql` satu kali.

Kedua file lanjutan berada di `supabase/migrations/`.

### Menjalankan V2 — katalog demonstrasi

1. Supabase Dashboard → SQL Editor → New query.
2. Buka `supabase/migrations/002_demo_catalog.sql` dari folder proyek.
3. Salin seluruh isi file dan tempel ke SQL Editor.
4. Klik Run satu kali.
5. Periksa hasil query terakhir dan Table Editor. Migrasi ini membuat 7 profil Guide katalog dan 8 paket wisata contoh.

Guide contoh tersebut bukan akun login. Untuk menguji pemesanan sebenarnya, daftarkan Guide baru dari website dan minta Admin memverifikasinya.

### Menjalankan V3 — keamanan dan direktori publik

1. Di SQL Editor, klik New query lagi.
2. Buka `supabase/migrations/003_security_and_public_directory.sql`.
3. Salin seluruh isi dan tempel ke SQL Editor.
4. Klik Run satu kali.

V3 membatasi izin tabel agar operasi penting hanya melalui RPC yang memeriksa role/pemilik, membuat view direktori publik yang tidak mengirim email, ID Auth, atau nama dokumen Guide (nomor telepon diperlakukan sebagai kontak publik), dan menolak booking ke profil Guide demo pada tingkat database.

Jangan jalankan V3 sebelum V2 karena V3 menggunakan kolom `is_demo` yang dibuat pada V2.

Setelah kedua migrasi selesai, opsional jalankan `supabase/verify_setup.sql` untuk memeriksa jumlah katalog dan status RLS.

## 2. Pastikan akun Admin

Akun Admin yang disiapkan sebelumnya sudah ada di `auth.users`, email sudah terkonfirmasi, dan `public.profiles.role` sudah `admin`. Tidak perlu membuat undangan baru.

Setelah website versi Supabase online, gunakan **Lupa kata sandi?** pada halaman login untuk mengatur kata sandi Admin. Tautan harus diarahkan ke domain Vercel yang benar. Jangan menyimpan password di source code.

## 3. URL Auth Supabase

Supabase Dashboard → Authentication → URL Configuration:

- **Site URL**: alamat production TobaGuide, misalnya `https://nama-proyek.vercel.app` (ganti dengan URL Vercel Anda yang sebenarnya).
- **Redirect URL lokal**: `http://localhost:3000/**`.
- **Redirect URL production**: `https://nama-proyek.vercel.app/**` (ganti dengan URL sebenarnya).
- Tambahkan URL Preview Vercel yang benar-benar dipakai jika tim menggunakan Preview Deployment.

Vite di proyek ini berjalan pada port **3000**. Email konfirmasi/undangan/pemulihan akan kembali ke origin website yang sedang digunakan. Jangan arahkan tautan ke localhost ketika dev server tidak berjalan.

## 4. Konfigurasi aplikasi lokal

1. Instal Node.js 22.12 atau lebih baru.
2. Buka folder proyek yang berisi `package.json`.
3. Salin `.env.example` menjadi `.env.local`.
4. Isi nilai dari Supabase Dashboard → Project Settings → API Keys / Connect:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxx
```

Jika dashboard project menampilkan legacy anon/public key, key itu juga dapat dipakai pada variabel `VITE_SUPABASE_PUBLISHABLE_KEY`.

**JANGAN** gunakan `service_role` atau Secret key pada browser, `VITE_` variable, atau GitHub. Publishable/anon key memang terlihat di browser dan aman hanya jika RLS sudah diaktifkan serta kebijakan di database benar.

Jalankan di terminal pada folder proyek:

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Untuk memeriksa produksi lokal:

```bash
npm run build
```

## 5. Konfigurasi Vercel

1. Buka Vercel → project TobaGuide → Settings → Environment Variables.
2. Tambahkan variabel berikut untuk Production, Preview, dan Development:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Pastikan Root Directory adalah folder yang berisi `package.json`.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. Simpan variabel dan lakukan Redeploy.

Setelah tersambung ke GitHub, push ke production branch (biasanya `main`) akan memicu deployment otomatis.

## 6. Alur aplikasi

- Wisatawan membuat akun melalui Supabase Auth.
- Guide mendaftar melalui Supabase Auth; trigger database membuat `profiles` dan `guide_profiles` dengan status `Menunggu Verifikasi`.
- Admin login menggunakan akun Supabase yang role-nya `admin`.
- Admin memverifikasi Guide.
- Guide terverifikasi membuat paket.
- Wisatawan memesan paket Guide terverifikasi.
- Guide menerima/menolak permintaan.
- Wisatawan mengunggah bukti pembayaran ke private Storage.
- Admin memverifikasi atau meminta revisi pembayaran.
- Guide menandai perjalanan selesai.
- Wisatawan menulis ulasan.

Data dari perangkat berbeda tersimpan dalam PostgreSQL yang sama. Aplikasi melakukan refresh data berkala sekitar 20 detik; pembaruan tidak selalu instan seperti sistem realtime push.

## 7. Batasan versi demonstrasi

- Data akun dan booking lama yang hanya ada di `localStorage` tidak otomatis dipindahkan. Akun harus dibuat melalui Supabase Auth. Jangan memindahkan password demo lama sebagai teks biasa.
- V2 menambahkan 7 profil Guide contoh dan 8 paket contoh. Profil contoh hanya untuk katalog; tidak dapat menerima booking.
- Pembayaran adalah simulasi verifikasi manual, belum terhubung ke payment gateway.
- Bukti pembayaran disimpan di private bucket `booking-proofs` dan dibaca menggunakan signed URL.
- Form pendaftaran Guide saat ini menyimpan nama dokumen sebagai informasi, tetapi belum mengunggah file dokumen pendaftaran ke `guide-documents`.
- Sebelum dipakai untuk kegiatan komersial atau data pengguna sungguhan, lakukan audit keamanan, privasi, backup, dan pengujian end-to-end tambahan.

## 8. Troubleshooting

- `Supabase belum dikonfigurasi`: cek `.env.local` lokal atau Environment Variables Vercel; setelah mengubah env di Vercel, lakukan Redeploy.
- `relation public.public_guide_directory does not exist`: V3 belum dijalankan.
- `column is_demo does not exist`: V2 belum dijalankan; jalankan V2 sebelum V3.
- Login Admin gagal: pastikan email ada di Authentication → Users dan profilnya memiliki role `admin`.
- Tautan email menuju localhost: periksa Authentication → URL Configuration dan pastikan redirect yang diminta sesuai domain Vercel atau localhost aktif.
- Email rate limit: jangan mengirim undangan/reset berulang kali. Tunggu batas pulih atau siapkan SMTP khusus pada Authentication → SMTP Settings.

## WhatsApp Admin TobaGuide

Tombol WhatsApp Admin muncul pada detail booking Wisatawan hanya saat status `Menunggu Verifikasi Admin` setelah bukti pembayaran dikirim. Tombol membuka WhatsApp dengan pesan yang sudah berisi kode booking, nama wisatawan, paket, nominal, dan metode pembayaran. Pengguna masih harus menekan tombol Kirim di aplikasi WhatsApp.

Nomor Admin saat ini `+62 812-6066-6804`. Nomor ini adalah kontak publik. Jika berubah, perbarui konstanta `ADMIN_WHATSAPP_NUMBER` pada `src/lib/whatsapp.ts`, kemudian jalankan `npm run build` dan deploy ulang. Nomor ini merupakan kontak publik sehingga tidak memerlukan Secret Key atau konfigurasi SMTP.

Halaman profil Guide hanya memperlihatkan nomor contoh `+62 812-XXX-XXXX` dengan label demonstrasi; tidak ada tautan WhatsApp aktif untuk Guide.
