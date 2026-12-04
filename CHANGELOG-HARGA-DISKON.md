# Changelog — Harga & Diskon TobaGuide

## Added
- Kebijakan harga terpusat untuk komisi platform 12%, biaya layanan Rp5.000, loyalty 3%, campaign 2–3%, minimum transaksi Rp350.000, dan diskon maksimum Rp25.000.
- Snapshot harga, diskon, komisi, payout Guide, dan pendapatan bruto platform pada booking baru.
- Tabel `discount_campaigns` dan `discount_redemptions`.
- RPC server-side untuk quote harga dan pembuatan booking dengan validasi promo.
- Menu Admin `Harga & Promo` untuk mengelola campaign.
- Kalkulator estimasi komisi dan hak pendapatan di form paket Guide.
- Rincian harga dan diskon pada checkout dan dashboard.
- Pengujian unit perhitungan diskon dan pembagian transaksi.

## Changed
- Harga paket dijelaskan konsisten sebagai harga per rombongan.
- Dashboard Wisatawan tidak lagi menampilkan janji voucher lama `HORAS50`/Rp50.000; diganti informasi reward 3% sesuai aturan baru.
- Dashboard Guide menampilkan hak pendapatan 88% untuk transaksi baru.
- Dashboard Admin menampilkan komisi, potongan promosi, dan pendapatan bruto platform setelah diskon.

## Preserved
- Booking lama tetap memakai `pricing_version = 1` dan tidak dihitung ulang.
- Tabel, profil, paket, booking, payment, dan review yang sudah ada tidak dihapus.
- Konfigurasi Supabase, GitHub, Vercel, dan environment variables tidak diubah.
- Harga delapan paket yang sudah ada tidak diubah otomatis; nilai usulan hanya menjadi referensi sampai detail fasilitas diverifikasi.
