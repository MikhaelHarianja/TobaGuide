# TobaGuide — Promo, Harga Katalog, dan Dashboard Keuangan

## Kebijakan yang diterapkan

- Harga paket tetap **per rombongan**. Jumlah peserta hanya dibatasi oleh kapasitas paket.
- Biaya layanan yang dibayar wisatawan: **Rp5.000 per pemesanan**.
- Komisi platform: **10% dari harga paket**, dipotong dari bagian harga paket (bukan biaya tambahan kepada wisatawan).
- Hak pendapatan Guide: **90% dari harga paket**.
- Total pelanggan: harga paket − diskon + Rp5.000.
- Promo langsung hanya satu per transaksi; promo otomatis memilih diskon terbaik antara Welcome dan Early Bird. Kode Campaign yang dimasukkan pelanggan menggantikan promo otomatis.
- Welcome: 5%, maksimal Rp25.000, paket minimal Rp300.000, satu kali untuk akun yang belum pernah memiliki transaksi lunas.
- Early Bird: 3%, maksimal Rp30.000, tanggal perjalanan minimal 14 hari setelah pemesanan, paket minimal Rp300.000.
- Campaign Admin: diskon 3–5%, maksimal Rp25.000, minimum paket Rp300.000, kuota, waktu aktif, dan cakupan paket ditentukan Admin.
- Diskon ditanggung TobaGuide. Bagian Guide tetap 90% dari harga paket.
- Sistem menjaga kontribusi platform kotor setelah promo minimal Rp10.000 per transaksi, sebelum payment provider, pajak, refund, dan overhead.
- Penggunaan promo dicadangkan ketika booking dibuat. Jika Guide menolak atau booking dibatalkan sebelum pembayaran, redemption dan kuota campaign dilepas kembali.
- RPC lama `create_booking` tetap tersedia sebagai compatibility wrapper dan memakai harga normal tanpa promo agar frontend lama tidak menagih potongan yang belum ditampilkan. Frontend baru menggunakan `create_booking_with_promo` dan menampilkan quote server sebelum request.

## Pendapatan & laporan Admin

Dashboard Keuangan menggunakan booking berstatus `Tiket Aktif · Lunas` atau `Selesai`.

- Pembayaran pelanggan = harga paket − diskon + biaya layanan.
- Hak Guide = 90% harga paket.
- Komisi platform = 10% harga paket.
- Pendapatan biaya layanan = Rp5.000.
- Biaya promo = total diskon yang ditanggung TobaGuide.
- Kontribusi platform setelah promo = komisi + biaya layanan − diskon.

Kontribusi platform **bukan laba bersih**. Biaya payment provider, pajak, refund, pemasaran, dan operasional lain belum dipotong.

Dashboard menampilkan alokasi pembayaran, tren enam bulan berdasarkan `paid_at`, pengeluaran per jenis promo, form campaign, dan daftar kode promo.

## Penyesuaian harga katalog

Migration 007 memperbarui delapan ID paket katalog demo ke harga rekomendasi per rombongan. Update dibatasi ke paket dengan Guide `is_demo = true`. Paket milik Guide nyata tidak diubah otomatis karena harga harus tetap berdasarkan persetujuan mitra dan fasilitas aktual.

## File perubahan

### File baru
- `src/components/AdminFinancePromotions.tsx`
- `supabase/migrations/007_promotions_and_finance.sql`
- `supabase/verify_promotions_finance.sql`
- `README-PROMO-KEUANGAN-TOBAGUIDE.md`

### File diperbarui
- `src/types/index.ts`
- `src/context/AppContext.tsx`
- `src/components/BookingFlowPage.tsx`
- `src/components/PackagesPage.tsx`
- `src/components/TouristDashboard.tsx`
- `src/components/GuideDashboard.tsx`
- `src/components/AdminDashboard.tsx`

## Urutan penerapan

1. Pastikan migration komisi 006 telah berhasil diterapkan sebelumnya. Jangan jalankan ulang migration 006.
2. Backup database.
3. Jalankan `supabase/migrations/007_promotions_and_finance.sql` satu kali pada project Supabase TobaGuide.
4. Jalankan `supabase/verify_promotions_finance.sql` dan periksa tabel, kolom, RPC, hak akses, serta harga katalog demo.
5. Di Windows lokal, jalankan `npm.cmd ci`, `npm.cmd run lint`, dan `npm.cmd run build`. Gunakan `npm.cmd` jika PowerShell memblokir `npm.ps1`.
6. Uji dengan akun Wisatawan dan Admin sebelum deploy.
7. Push ke branch review, uji Vercel Preview, baru merge ke `main`.

## Batasan dan catatan

- Sistem pembayaran masih mengikuti alur transfer/QRIS/e-wallet dan konfirmasi manual Admin; tidak ada payment gateway otomatis baru.
- Campaign tersedia untuk kode yang dibuat Admin. Welcome dan Early Bird diterapkan otomatis bila memenuhi syarat.
- Welcome ditentukan dari riwayat transaksi lunas, bukan tanggal registrasi semata.
- Tidak ada cashback atau diskon kelompok otomatis karena harga sudah per rombongan dan wallet cashback belum tersedia.
- Harga Guide nyata tidak diubah otomatis; Admin dan Guide perlu menyepakati fasilitas/rute sebelum mengubah harga mitra.
