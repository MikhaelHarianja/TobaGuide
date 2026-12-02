# TobaGuide Full Redesign — Overlay Aman

Paket ini berisi overlay frontend hasil redesign penuh Google AI Studio (halaman publik, login/registrasi, dashboard wisatawan, dashboard Guide, dashboard Admin, halaman paket, komponen motion, dan foto), dengan dua penyesuaian privasi pada komponen Guide/booking.

## Jangan gunakan ZIP luar Google AI Studio langsung

ZIP hasil AI Studio memiliki artefak preview `.aistudio` dan sebuah ZIP bersarang. Paket ini disusun dari ZIP bersarang `tobaguide-full-redesign.zip`, yaitu overlay file proyek yang ditujukan untuk dipasang ke repository lama.

## Cara memasang

1. Pastikan repository lokal TobaGuide sudah di-fetch/pull ke commit `main` terbaru, dan buat branch baru dari `main`, misalnya `redesign-full-ui`.
2. Ekstrak ZIP ini ke folder sementara.
3. Salin isi folder hasil ekstraksi ke root repository lokal TobaGuide. Izinkan Windows menggabungkan folder dan mengganti file bernama sama.
4. Jangan mengganti atau menghapus `.git`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `.gitignore`, file `.env*`, folder `supabase/migrations`, atau skrip admin.
5. Migration privasi `005_public_guide_privacy.sql` tidak disertakan karena sudah dibuat dalam PR privasi sebelumnya. Pastikan file itu masih ada di repository utama dan SQL-nya sudah diterapkan satu kali ke proyek Supabase. Jangan menjalankannya ulang bila sudah diterapkan.
6. Pastikan `.env.local` dan `.env.admin.local` tetap diabaikan Git dan tidak muncul pada GitHub Desktop Changes.
7. Di root repository, jalankan:
   - `npm.cmd run lint`
   - `npm.cmd run build`
   - `npx --yes tsx --test src/utils/bookingLogic.test.ts src/utils/validation.test.ts src/utils/packageDisplay.test.ts src/data/additionalGuides.test.ts`
8. Jalankan `npm.cmd run dev` dan uji tiap role. Commit/push hanya ke branch review, lalu periksa Preview Vercel. Merge ke `main` hanya setelah pengujian berhasil.

## File yang tidak disertakan / jangan ditimpa

- `package.json` dan `package-lock.json`
- `vite.config.ts`, `tsconfig.json`, `.gitignore`
- `.env.local`, `.env.admin.local`, secret, Supabase credentials
- `supabase/migrations/*` dan `supabase/verify_setup.sql`
- `.git/`, `node_modules/`, `dist/`, `.vercel/`

## Catatan hasil audit

- Overlay berisi halaman dan komponen frontend yang dirombak serta 9 foto di `public/images/`.
- File `src/context/AppContext.tsx`, `src/lib/supabase.ts`, `src/lib/whatsapp.ts`, `src/utils/bookingLogic.ts`, `src/utils/validation.ts`, dan `src/types/index.ts` tetap cocok dengan versi dasar ZIP yang diaudit; jangan ubah kontraknya secara terpisah.
- Dua komponen privasi disesuaikan agar profil publik tidak menyatakan tanggal kosong sebagai ketersediaan dan tidak menampilkan nomor pribadi Guide. Panel chat di halaman booking diberi label simulasi karena pesannya hanya disimpan pada state browser, bukan dikirim ke Guide.
- Migration 005 harus menyamarkan `phone` dan `unavailable_dates` dari view publik serta menolak tanggal yang diblokir di sisi database. Verifikasi view sebelum deployment.
- Build penuh belum diverifikasi di lingkungan audit ini; instalasi dependensi mengalami timeout. Sintaks 36 file TypeScript/TSX lolos pemeriksaan, import relatif tidak ada yang hilang, dan 22 unit test lulus. Tetap jalankan lint dan build di komputer Anda.
- Sumber/lisensi fotografi harus diperiksa sendiri sebelum penggunaan komersial; ZIP hanya mencantumkan aset sebagai foto Danau Toba yang autentik, tanpa bukti lisensi/atribusi yang lengkap.
