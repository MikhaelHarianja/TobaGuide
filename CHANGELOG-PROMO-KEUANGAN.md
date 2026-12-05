# Changelog — Promo, Harga Katalog & Dashboard Keuangan

## Added
- Promo otomatis pengguna baru: 5%, maksimum Rp25.000, minimum harga paket Rp300.000, satu kali per akun.
- Early Bird otomatis: 3%, maksimum Rp30.000 untuk perjalanan minimal 14 hari dari tanggal pemesanan.
- Campaign voucher Admin: 3–5%, maksimum Rp25.000, minimum Rp300.000, dengan kode, kuota, masa berlaku, dan filter paket.
- Validasi promo di Supabase; promo tidak dapat ditumpuk dan dibatasi agar kontribusi platform kotor setelah promo minimal Rp10.000 sebelum biaya eksternal.
- Reservasi pemakaian promo dilepas saat booking ditolak atau dibatalkan sebelum pembayaran.
- `paid_at` untuk laporan keuangan dan trigger timestamp campaign.
- Dashboard Admin dengan alokasi pembayaran, rincian per transaksi, tren 6 bulan, biaya promo berdasarkan jenis, serta pengelolaan campaign.
- Rekomendasi harga baru untuk 8 paket katalog demo; harga Guide sungguhan tidak ditimpa.

## Changed
- Checkout menampilkan harga per rombongan, diskon, biaya layanan, dan total dari quote server.
- Dashboard Guide menampilkan hak pendapatan 90% harga paket.
- Dashboard Wisatawan menampilkan potongan promo pada detail booking.
- Halaman paket dan beranda menampilkan keterangan harga per rombongan dan copy promosi.
- `create_booking` lama dipertahankan sebagai compatibility wrapper harga normal agar frontend produksi lama tidak menerapkan promo tersembunyi sebelum frontend baru live.

## Preserved
- Komisi platform 10% dan service fee Rp5.000 yang sudah berjalan.
- Skema autentikasi, roles, booking/payment manual, data pelanggan, guide, dan foto asli.
- Tidak ada perubahan font, aset gambar, `package.json`, lockfile, Vercel config, atau environment variables.
