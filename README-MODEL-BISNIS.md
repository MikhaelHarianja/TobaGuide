# Model bisnis TobaGuide

## Kebijakan transaksi
- Harga paket adalah harga tetap **per rombongan**. Jumlah peserta hanya divalidasi terhadap kapasitas paket dan tidak mengalikan harga.
- Wisatawan membayar harga paket + biaya layanan tetap Rp5.000.
- Komisi platform 10% dihitung dari harga paket (gross), dicatat terpisah, dan menjadi potongan dari bagian guide.
- Bagian guide adalah 90% dari harga paket.
- Komisi tidak ditambahkan sebagai biaya baru di checkout wisatawan.

Contoh paket Rp350.000:
- Wisatawan membayar Rp355.000.
- Komisi platform Rp35.000.
- Biaya layanan platform Rp5.000.
- Total pendapatan platform Rp40.000.
- Bagian guide Rp315.000.

## Penerapan
- Perhitungan frontend dan mode demo: `src/utils/bookingLogic.ts`.
- Pemetaan transaksi Supabase: `src/context/AppContext.tsx`.
- Ringkasan pendapatan Admin: `src/components/AdminDashboard.tsx`.
- Pendapatan bersih Guide: `src/components/GuideDashboard.tsx`.
- Perhitungan otoritatif database: `supabase/migrations/006_platform_commission.sql`.

Jalankan migration 006 di Supabase setelah meninjau SQL dan membuat backup database. Jangan jalankan ulang migration lama. Build produksi harus dilakukan setelah dependensi diinstal ulang pada OS target (`npm ci`); arsip sumber sebelumnya membawa `node_modules` Windows sehingga binary Vite/esbuild tidak dapat dijalankan pada Linux.
