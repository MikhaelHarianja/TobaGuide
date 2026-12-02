# TobaGuide — Patch Privasi Direktori Guide

Patch ini dibuat untuk ZIP redesign TobaGuide yang memakai Supabase. Tujuannya menyembunyikan nomor telepon dan daftar tanggal tidak tersedia dari pengunjung publik tanpa mengubah struktur tabel atau menghapus data.

## File dalam patch

- `supabase/migrations/005_public_guide_privacy.sql`: mengganti nilai `phone` menjadi `NULL` dan `unavailable_dates` menjadi array kosong pada view publik, sambil mempertahankan nama/urutan/tipe kolom. Juga menambahkan pemeriksaan tanggal tidak tersedia di database sebelum booking dibuat/diubah.
- `src/components/GuideProfilePage.tsx`: mengganti daftar tanggal privat dengan keterangan netral.
- `src/components/BookingFlowPage.tsx`: menghapus tampilan nomor privat dari tiket pelanggan dan menandai panel chat sebagai simulasi browser.

## Cara menerapkan dengan aman

1. Buat backup branch GitHub dan backup database terlebih dahulu.
2. Terapkan SQL `005_public_guide_privacy.sql` melalui Supabase SQL Editor pada proyek TobaGuide yang benar. Jalankan satu kali. SQL ini tidak menghapus/mengubah baris profil Guide atau pemesanan yang sudah ada.
3. Salin dua file TSX pada patch ke lokasi yang sama di root proyek lokal, dengan menimpa file lama.
4. Jalankan `npm run lint` dan `npm run build`.
5. Uji halaman direktori Guide, halaman profil Guide, form booking, halaman tiket, kalender pada dashboard Guide, dan tampilan Admin.
6. Push ke branch preview terlebih dahulu. Jangan gabungkan ke `main` sebelum semua uji lolos.

## Dampak akses yang diharapkan

- `anon` tetap dapat membaca direktori publik, tetapi kolom `phone` bernilai NULL dan `unavailable_dates` kosong.
- Pengunjung tidak dapat membaca tabel `guide_profiles` langsung berdasarkan grant/policy yang sudah diterapkan.
- Guide pemilik dan Admin tetap mengambil data privat dari `guide_profiles` melalui query authenticated yang dibatasi RLS, jadi profil pribadi dan kalender pada dashboard tetap berfungsi.
- Booking pada tanggal yang diblokir akan ditolak oleh trigger database, meskipun tanggal tersebut tidak lagi ditampilkan pada direktori publik.

## Catatan

- Chat pada halaman booking di ZIP ini adalah simulasi frontend, bukan pesan yang benar-benar dikirim atau disimpan untuk Guide. Patch ini memberi label yang jelas agar pengguna tidak mengira pesan sudah terkirim.
- Migration ini mempertahankan kontrak kolom view. Ia tidak mengubah tabel, role, Auth, Storage, kredensial, atau environment variables.
- Patch ini belum dapat dijamin kompatibel 100% dengan proyek aktual sampai lint/build dan pengujian browser dijalankan pada salinan repository Anda.
