# Panduan Memasang Perbaikan Visual dan Gambar TobaGuide

Patch ini ditujukan untuk repository lokal TobaGuide yang saat ini sudah berisi redesign, Supabase, privacy patch, dan fitur harga/diskon.

## Sebelum mulai
1. Pastikan GitHub Desktop sedang berada di branch `redesign-tobaguide-review`, bukan `main`.
2. Pastikan perubahan lokal penting sudah di-commit atau dicadangkan.
3. Buat backup branch jika belum ada.

## Cara memasang
1. Ekstrak ZIP patch ke folder sementara.
2. Salin isi ZIP (folder `src`, `index.html`, `vite.config.ts`, dan dua dokumen panduan) ke root repository lokal `TobaGuide`.
3. Pilih Merge/Replace ketika Windows meminta konfirmasi.
4. Jangan mengganti `package.json`, `package-lock.json`, `.env.local`, `.env.admin.local`, `.git`, `node_modules`, atau folder `dist`.
5. Pastikan folder `public/images` dari proyek yang sekarang tetap ada. Patch ini memperbaiki rujukan gambar dan sengaja tidak menggandakan aset gambar.

## Uji di Windows / VS Code
Dari root proyek, jalankan:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run dev
```

Pastikan halaman utama, katalog paket, profil Guide, login/registrasi, dashboard, booking, dan halaman Admin tampil dengan gambar. Jika build berhasil, buka halaman lokal pada alamat yang ditampilkan Vite.

## Push aman
1. Buka GitHub Desktop.
2. Periksa Changes. Pastikan `.env.local`, `.env.admin.local`, `node_modules`, dan `dist` tidak ikut.
3. Commit perubahan ke `redesign-tobaguide-review`.
4. Push Origin ke branch review.
5. Uji Vercel Preview. Pastikan Environment Variables Preview (`VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`) tersedia.
6. Gabungkan ke `main` hanya setelah Preview lulus. Domain Vercel yang sekarang tetap dipakai karena proyek Vercel tidak diganti.

## Database dan fitur harga/diskon
Patch ini tidak membawa atau menjalankan SQL migration baru. Jangan jalankan ulang migration 001–006 hanya karena memasang patch visual ini. Untuk fitur harga/diskon, gunakan `verify_pricing_setup.sql` untuk memastikan migration 006 sudah diterapkan sebelum menjalankan migration tersebut. Jangan menjalankan migration 006 dua kali.
