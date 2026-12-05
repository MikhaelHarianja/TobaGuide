# Panduan memasang Promo & Dashboard Keuangan TobaGuide

Patch ini dibuat dari source ZIP GitHub `main` yang berisi model komisi 10% (`006_platform_commission.sql`). Migration 006 **sudah pernah diterapkan** pada Supabase TobaGuide. Patch ini menambahkan migration baru 007; jangan jalankan ulang 006.

## Isi perubahan

- Promo otomatis pengguna baru: 5%, maksimum Rp25.000, minimum harga paket Rp300.000, satu kali per akun.
- Early Bird otomatis: 3%, maksimum Rp30.000, untuk perjalanan sekurang-kurangnya 14 hari setelah tanggal pemesanan, minimum harga paket Rp300.000.
- Campaign kode voucher Admin: 3–5%, maksimum Rp25.000, minimum Rp300.000, kuota, periode, dan paket yang dipilih Admin.
- Satu promo langsung per transaksi; kode campaign menggantikan promo otomatis.
- Diskon didanai TobaGuide dan hak Guide tetap 90% dari harga paket.
- Sistem menjaga kontribusi platform sebelum biaya eksternal minimal Rp10.000 per transaksi promo. Ini bukan jaminan laba bersih setelah payment provider, pajak, refund, dan overhead.
- Dashboard Admin menampilkan alokasi total dan per transaksi, biaya promo per jenis, grafik tren 6 bulan, dan pengelolaan campaign.
- Harga 8 paket katalog demo diperbarui di migration 007. Harga paket milik Guide sungguhan tidak ditimpa; perubahan harga mitra perlu persetujuan Guide.

## File patch

### File baru
- `src/components/AdminFinancePromotions.tsx`
- `supabase/migrations/007_promotions_and_finance.sql`
- `supabase/verify_promotions_finance.sql`
- `README-PROMO-KEUANGAN-TOBAGUIDE.md`
- `PANDUAN-PASANG-PROMO-KEUANGAN.md`
- `CHANGELOG-PROMO-KEUANGAN.md`

### File yang diganti
- `src/types/index.ts`
- `src/context/AppContext.tsx`
- `src/components/BookingFlowPage.tsx`
- `src/components/PackagesPage.tsx`
- `src/components/TouristDashboard.tsx`
- `src/components/GuideDashboard.tsx`
- `src/components/AdminDashboard.tsx`
- `src/components/HomePage.tsx`
- `src/components/ExploreGuidesPage.tsx`
- `src/components/PackageDetailPage.tsx`
- `src/utils/bookingLogic.test.ts`
- `src/lib/demoStore.ts`

Tidak ada perubahan pada font, foto, aset, Vercel config, `package.json`, `package-lock.json`, atau environment variables.

## A. Siapkan branch review

1. Buka GitHub Desktop dan pilih repository TobaGuide.
2. Pastikan branch saat ini `main`, dan sudah sinkron dengan `origin/main`.
3. Buat backup folder proyek lokal.
4. Di GitHub Desktop pilih **Current Branch → New Branch**.
5. Buat branch `promo-keuangan-review` dari `main`.
6. Jangan mengerjakan langsung pada `main`.

## B. Tempel patch ke folder proyek

1. Ekstrak ZIP patch ke folder sementara.
2. Buka folder repository TobaGuide yang aktif di VS Code.
3. Salin folder `src` dan `supabase` dari patch ke root repository. Pilih **Merge** dan **Replace** hanya untuk file dengan nama sama yang tercantum di daftar patch.
4. Salin tiga file Markdown di root (README, panduan, changelog).
5. Jangan mengganti `.git`, `.env*`, `node_modules`, `dist`, `package.json`, atau `package-lock.json`.
6. Pastikan folder tidak menjadi `src/src` atau `supabase/supabase`.

## C. Periksa kode di Windows

Pastikan terminal berada di root repository, sejajar dengan `package.json`. Gunakan Node versi yang didukung proyek (`.nvmrc`, Node >=22.12).

```powershell
node -v
npm.cmd ci
npm.cmd run lint
npm.cmd run build
```

Jika `npm.cmd ci` gagal, jangan push. Simpan seluruh pesan error. Lint harus berakhir tanpa TypeScript error; build harus menampilkan hasil Vite sukses dan membuat `dist`.

## D. Backup dan jalankan migration Supabase 007

1. Buka Supabase Dashboard dan pilih project TobaGuide yang dipakai website online.
2. Pastikan backup database tersedia.
3. Buka file `supabase/migrations/007_promotions_and_finance.sql` dari repository lokal.
4. Salin seluruh isi file ke Supabase **SQL Editor → New query**.
5. Jalankan **satu kali**.
6. Bila SQL error, berhenti; jangan jalankan ulang tanpa memeriksa error dan status database.
7. Migration 007 bergantung pada schema 001–005 dan komisi 006 yang sudah ada. Jangan jalankan ulang 001–006.

Compatibility note: migration 007 mempertahankan RPC lama `create_booking`. Frontend lama akan tetap membuat booking dengan harga normal tanpa promo, sehingga tidak ada diskon tersembunyi yang tidak terlihat di checkout lama. Frontend baru memakai RPC `create_booking_with_promo` dan menampilkan quote promo.

## E. Verifikasi database

1. Buka `supabase/verify_promotions_finance.sql`.
2. Jalankan isinya di SQL Editor.
3. Pastikan:
   - `promo_campaigns_exists` = true.
   - `promo_redemptions_exists` = true.
   - Kolom `discount_amount`, `discount_type`, `discount_code`, `promo_campaign_id`, dan `paid_at` tersedia.
   - RPC quote, create booking dengan promo, dan compatibility RPC tersedia.
   - `anon_can_quote` dan `anon_can_create_booking` = false.
   - `authenticated_can_quote` dan `authenticated_can_create_booking` = true.
   - Trigger `bookings_set_paid_at` dan `promo_campaigns_updated_at_trigger` tersedia.
   - Kolom rekonsiliasi booking promo bernilai true untuk setiap booking yang punya diskon.
4. Harga 8 paket demo akan disesuaikan oleh migration 007 hanya jika guide terkait `is_demo = true`. Paket mitra asli tidak diubah.

## F. Uji di lokal / Preview

Gunakan akun test dan paket milik Guide terverifikasi (`is_demo = false`) dengan harga minimal Rp300.000. Paket demo katalog tidak dapat dipesan.

1. Login sebagai wisatawan baru. Pilih paket yang memenuhi syarat; checkout harus menampilkan promo pengguna baru 5% maksimum Rp25.000 atau promo otomatis terbaik yang memenuhi syarat.
2. Login sebagai wisatawan lama. Pilih tanggal perjalanan minimal 14 hari; Early Bird 3% maksimum Rp30.000 akan ditawarkan bila lebih menguntungkan dan memenuhi batas margin.
3. Login sebagai Admin. Buka menu **Keuangan & Promo**, buat kode campaign 3%, 4%, atau 5%, pilih tanggal, kuota, dan paket (atau semua paket eligible).
4. Kembali sebagai wisatawan dan masukkan kode campaign. Pastikan kode menggantikan promo otomatis, bukan menumpuk.
5. Uji kode tidak valid, tanggal kedaluwarsa, kuota habis, paket di bawah minimum, dan penggunaan ulang campaign oleh akun sama.
6. Untuk tes request, jangan upload bukti pembayaran sungguhan. Batalkan request sebelum bayar setelah tes selesai. Migration akan melepas reservasi voucher dan kuota jika booking ditolak atau dibatalkan sebelum pembayaran.
7. Di Dashboard Guide, pastikan hak pembayaran = 90% harga paket.
8. Di Dashboard Admin, pastikan rincian transaksi menunjukkan harga paket, diskon, biaya layanan, komisi, hak Guide, dan kontribusi platform.

Jika Vercel Preview memakai Supabase Production yang sama, transaksi test tetap masuk ke database yang sama. Gunakan akun test dan jangan melakukan pembayaran sungguhan. Idealnya gunakan Supabase staging untuk uji penuh.

## G. Commit, Push, dan Vercel

1. Buka GitHub Desktop; branch harus `promo-keuangan-review`.
2. Pastikan `.env*`, `node_modules`, dan `dist` tidak muncul di Changes.
3. Commit dengan pesan `Add TobaGuide promotions and finance dashboard`.
4. Klik **Push origin** untuk branch review.
5. Buka Vercel → proyek TobaGuide → Deployments. Tunggu Preview deployment untuk `promo-keuangan-review` berstatus **Ready**.
6. Buka URL Preview; cek beranda, paket, login, checkout, dashboard Guide, dan Admin.
7. Setelah Preview lulus, buat Pull Request / merge `promo-keuangan-review` ke `main`.
8. Vercel akan membangun ulang Production. Pastikan deployment Production berstatus **Ready** dan uji URL lama `https://tobaguide-tecno.vercel.app/`.

## Batasan yang wajib dipahami

- Migration 007 menambah backend promo dan memperbarui harga 8 paket katalog demo; harga Guide asli perlu persetujuan mitra.
- Promo langsung dibayar dari komisi dan biaya layanan TobaGuide; hak Guide tetap 90% harga paket.
- Dashboard memakai transaksi `Tiket Aktif · Lunas` atau `Selesai`. Grafik 6 bulan menggunakan `paid_at`.
- Nilai kontribusi platform = komisi + biaya layanan − diskon. Ini bukan laba bersih karena biaya payment gateway, pajak, refund, pemasaran, dan operasional belum dikurangi.
- Tidak ada cashback atau diskon kelompok otomatis pada versi ini.
- Sistem pembayaran tetap mengikuti alur konfirmasi manual yang sudah ada; tidak menambah payment gateway.
