# Perbaikan lint TobaGuide — file pendukung yang tertinggal

Patch ini disusun berdasarkan `lint-errors.txt` dan source ZIP redesign TobaGuide yang diberikan sebelumnya.

## Penyebab error yang cocok dengan lint-errors.txt

1. `GuideDashboard.tsx` meminta konstanta gambar dari `src/data/seedData.ts`, tetapi file di folder proyek lokal belum berisi export tersebut.
2. `HomePage.tsx` dan `PackageDetailPage.tsx` mengirim prop `loading` ke `ImageWithFallback`, sedangkan versi komponen di folder lokal belum menerima prop itu.
3. `AppContext.tsx` mengimpor `src/lib/demoStore.ts` dan `src/data/additionalGuides.ts`, tetapi kedua modul tersebut tidak ada di lokasi yang diharapkan.
4. Sebagian error `TS7006` (`implicit any`) adalah efek lanjutan karena TypeScript tidak dapat membaca tipe dari dua modul yang hilang.

## Isi patch

- `src/data/seedData.ts`
- `src/data/additionalGuides.ts`
- `src/lib/demoStore.ts`
- `src/components/ImageWithFallback.tsx`

## Cara memasang

1. Pastikan GitHub Desktop sedang berada di branch `redesign-tobaguide-review`.
2. Buat salinan cadangan folder proyek sebelum menimpa file.
3. Ekstrak ZIP ini.
4. Salin folder `src` dari patch ke root repository TobaGuide yang sudah di-redesign.
5. Pilih Merge/Replace bila Windows meminta konfirmasi. Pastikan hasil akhirnya tidak menjadi `src/src`.
6. File `seedData.ts` memang perlu diganti dengan versi redesign, karena pada aplikasi redesign file ini hanya mengekspor konstanta aset gambar.
7. Jangan menyalin file `.env`, `node_modules`, `dist`, `.git`, atau konfigurasi deployment dari patch ini (patch tidak menyertakannya).

## Setelah dipasang

Dari root folder proyek jalankan:

```powershell
npm.cmd run lint
npm.cmd run build
```

Jika keduanya berhasil, jalankan `npm.cmd run dev` dan periksa homepage, detail paket, dashboard Guide, dan pemesanan.

## Catatan

- `demoStore.ts` adalah fallback penyimpanan demo berbasis browser ketika Supabase tidak dikonfigurasi. Untuk penggunaan online lintas perangkat, Vercel Preview/Production tetap harus memiliki `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` yang benar.
- `additionalGuides.ts` berisi katalog tambahan demo yang digunakan oleh AppContext; data demo ini bukan akun Supabase sungguhan dan tetap harus dianggap sebagai data contoh.
- Patch ini tidak mengubah SQL, tabel Supabase, migration, environment variables, package.json, package-lock.json, atau setting Vercel.
- Lint harus dijalankan ulang di komputer Anda. Saya tidak dapat membaca filesystem lokal Anda secara langsung, jadi keberhasilan pada mesin Anda belum dapat saya klaim sebelum hasil lint/build terbaru diperoleh.
