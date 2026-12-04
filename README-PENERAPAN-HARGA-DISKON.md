# Patch Harga, Komisi, dan Diskon TobaGuide

Patch ini menambahkan sistem harga marketplace dan promosi ke redesign TobaGuide. Komponen visual mengikuti desain yang sudah ada: deep lake `#153B46`, teal `#2F7774`, warm ivory `#FCFBF8` / `#F6F3EC`, border sand `#E2D9C8`, dan warna sukses `#315B48`.

## Kebijakan yang diterapkan

- Harga paket tetap **per rombongan** sesuai kapasitas paket. Harga tidak dikalikan otomatis dengan jumlah peserta.
- Komisi platform: **12% dari harga dasar paket**.
- Hak pendapatan Guide: **88% dari harga dasar paket**, sebelum biaya pribadi Guide.
- Biaya layanan pelanggan: **Rp5.000 per pemesanan**.
- Loyalty reward: **3%**, maksimal **Rp25.000**, minimal harga paket **Rp350.000**, berlaku bila ada perjalanan selesai dalam **30 hari terakhir** dan reward terkait belum dipakai.
- Campaign voucher Admin: **2–3%**, maksimal **Rp25.000**, minimal transaksi **Rp350.000**, dengan tanggal, kuota global, dan cakupan paket yang dapat ditentukan Admin.
- Campaign dan loyalty tidak dapat digabung.
- Diskon pada tahap ini didanai TobaGuide dan **tidak mengurangi hak pendapatan Guide**.
- Pendapatan bruto platform per transaksi baru = komisi 12% + biaya layanan Rp5.000 − diskon yang ditanggung TobaGuide. Ini belum laba bersih setelah biaya payment gateway, operasional, pajak, dan pemasaran.

## Sangat penting sebelum pemasangan

1. Gunakan branch pengembangan `redesign-tobaguide-review`, bukan `main`.
2. Buat backup branch dan backup database sebelum perubahan.
3. Patch ini mengasumsikan migration V1–V3 dan privacy patch **005_public_guide_privacy.sql** sudah diterapkan seperti yang sudah diperiksa pada proyek Anda.
4. Jalankan migration **006_pricing_and_promotions.sql satu kali saja** pada Supabase TobaGuide Project yang benar.
5. Migration 006 bersifat additive: menambah kolom snapshot harga pada `bookings`, membuat tabel campaign/redemption, dan menambahkan RPC harga/pemesanan. Baris pemesanan lama tidak diperbarui; nilai `pricing_version` default `1` mempertahankan transaksi lama sebagai transaksi legacy.
6. Jangan menjalankan ulang migration 001, 002, 003, atau 005.
7. Jangan menimpa file `.env.local`, `.env.admin.local`, `.git`, `node_modules`, atau `dist`.
8. Tidak ada dependency baru dan tidak ada environment variable baru. Tetap gunakan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` yang sudah disiapkan.

## Daftar file dalam patch

### File baru

- `src/utils/pricing.ts`
- `src/utils/pricing.test.ts`
- `supabase/migrations/006_pricing_and_promotions.sql`
- `supabase/verify_pricing_setup.sql`

### File yang diubah

- `src/types/index.ts`
- `src/utils/bookingLogic.ts`
- `src/context/AppContext.tsx`
- `src/components/BookingFlowPage.tsx`
- `src/components/TouristDashboard.tsx`
- `src/components/GuideDashboard.tsx`
- `src/components/AdminDashboard.tsx`
- `src/components/PackagesPage.tsx`
- `src/components/ExploreGuidesPage.tsx`
- `src/components/PackageDetailPage.tsx`
- `src/components/HomePage.tsx`
- `src/components/GuideProfilePage.tsx`

`GuideProfilePage.tsx` dan `BookingFlowPage.tsx` di patch ini juga mempertahankan perbaikan privasi sebelumnya: nomor telepon dan tanggal tidak tersedia tidak ditampilkan pada halaman publik/pelanggan.

## Apa yang berubah di setiap POV?

### Wisatawan

- Rincian checkout menampilkan harga paket per rombongan, diskon, biaya layanan, dan total.
- Loyalty reward diperiksa otomatis oleh database saat checkout.
- Wisatawan dapat menerapkan kode campaign.
- Harga dan diskon dihitung ulang di server saat pemesanan dibuat, bukan dipercaya dari browser.
- Ringkasan pemesanan menampilkan potongan diskon.

### Guide

- Harga paket dijelaskan sebagai harga per rombongan.
- Form harga paket menampilkan estimasi komisi 12% dan hak pendapatan Guide 88% sebelum menyimpan.
- Dashboard menunjukkan hak pendapatan Guide untuk transaksi baru; transaksi lama tetap ditampilkan dengan aturan legacy.
- Promo yang didanai TobaGuide tidak memotong hak pendapatan Guide.

### Admin

- Menu baru **Harga & Promo**.
- Ringkasan komisi, biaya layanan, dan batas diskon.
- Referensi harga Guide-only untuk delapan paket awal. Angka referensi ini **tidak mengubah harga aktual di database**. Harga paket yang sekarang tetap berlaku sampai Guide/Admin memeriksa durasi, kapasitas, transportasi, tiket, ferry, dan makanan.
- Form membuat campaign 2–3% dengan tanggal, kuota, kode, dan pilihan paket.
- Admin dapat menonaktifkan/mengaktifkan campaign.
- Rincian pembayaran menampilkan komisi, hak Guide, biaya diskon, dan pendapatan bruto platform.

## Rumus transaksi

Misalnya harga paket Rp649.000 dan loyalty reward 3%:

- Komisi platform 12%: Rp77.880
- Hak pendapatan Guide 88%: Rp571.120
- Diskon pelanggan 3%: Rp19.470
- Biaya layanan: Rp5.000
- Total pelanggan: Rp634.530
- Pendapatan bruto platform setelah diskon: Rp63.410

Angka pendapatan bruto platform belum dikurangi biaya pembayaran dan operasional lain.

## Cara memasang di repository lokal

1. Ekstrak ZIP patch ke folder sementara.
2. Buka folder repository lokal TobaGuide yang terhubung ke GitHub Desktop. Pastikan branch aktif `redesign-tobaguide-review`.
3. Salin isi folder patch ke root repository, dengan mempertahankan struktur `src/` dan `supabase/`. Izinkan Windows menggabungkan folder dan mengganti file yang memang tercantum di daftar perubahan.
4. Jangan menyalin seluruh proyek baru dan jangan mengganti `package.json`, lockfile, konfigurasi Vercel, atau file `.env`.
5. Jalankan perintah berikut di terminal VS Code (Windows PowerShell):

```powershell
npm.cmd run lint
npm.cmd run build
```

6. Jalankan `npm.cmd run dev` untuk uji lokal. Periksa halaman checkout, login tiap role, menu Admin **Harga & Promo**, dan harga/pendapatan Guide.

## Cara menerapkan migration database

1. Pastikan backup database dan pastikan proyek Supabase yang terbuka adalah **TobaGuide Project**.
2. Buka `supabase/migrations/006_pricing_and_promotions.sql` dari repository lokal.
3. Salin seluruh isi file ke Supabase SQL Editor dan jalankan **satu kali**.
4. Jika SQL menghasilkan error, hentikan proses dan simpan pesan error. Jangan jalankan berulang kali tanpa memeriksa status transaksi.
5. Setelah berhasil, buka `supabase/verify_pricing_setup.sql`, jalankan query-nya untuk memastikan tabel, kolom, RPC, policy dan RLS tersedia.
6. Tidak perlu mengubah Environment Variables: gunakan URL dan publishable key Supabase yang sudah dipakai aplikasi.

## Uji wajib sebelum production

- Admin dapat membuka menu Harga & Promo dan membuat campaign.
- Wisatawan tanpa riwayat perjalanan tidak mendapat loyalty reward.
- Wisatawan dengan perjalanan selesai dalam 30 hari mendapat loyalty 3% bila memenuhi minimum dan belum menggunakan reward tersebut.
- Campaign 2%, 2,5%, dan 3% hanya berlaku saat aktif, belum kedaluwarsa, kuota tersedia, serta paket memenuhi cakupan.
- Voucher tidak dapat digabung.
- Paket di bawah Rp350.000 tidak mendapat diskon.
- Harga total sama dengan harga paket − diskon + Rp5.000.
- Hak pendapatan Guide tetap 88% dari harga paket dasar.
- Penolakan Guide atau pembatalan sebelum pembayaran melepas reservasi voucher.
- Pemesanan lama tetap menampilkan nilai historisnya; tidak dihitung ulang dengan komisi 12%.
- Data 7 Guide, 8 paket, dan 15 pemesanan lama tetap ada.

Setelah uji lokal dan Supabase berhasil, commit dan push ke branch `redesign-tobaguide-review`, lalu uji Vercel Preview. Gabungkan ke `main` hanya setelah pengujian Preview lulus.

## Batasan yang perlu diketahui

- Harga referensi delapan paket hanya saran untuk paket Guide-only; bukan tarif resmi dan tidak otomatis disimpan ke database.
- Komisi 12%, biaya layanan Rp5.000, dan batas promosi saat ini ditetapkan dalam source code dan migration. Perubahan kebijakan di masa depan memerlukan perubahan kode/migration yang terkontrol.
- Laba bersih TobaGuide belum dapat ditentukan dari komisi saja; perlu memasukkan biaya payment gateway, refund, operasional, pajak, dan pemasaran.
- Sistem ini bukan sistem pembayaran otomatis. Admin tetap memverifikasi bukti pembayaran sesuai alur aplikasi saat ini.
- Jalankan pengujian Preview secara menyeluruh sebelum mengubah branch produksi.
