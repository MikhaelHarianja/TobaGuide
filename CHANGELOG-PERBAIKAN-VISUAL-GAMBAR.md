# TobaGuide — Perbaikan Konsistensi Visual dan Gambar

## Tujuan
Menyelaraskan tampilan seluruh halaman dengan identitas visual TobaGuide yang sudah digunakan oleh halaman redesign, memperbaiki URL gambar yang 404 di Vercel, dan mempertahankan fitur harga/diskon serta integrasi Supabase yang sudah ada.

## Temuan dari ZIP TobaGuide terbaru
1. Source code memanggil beberapa nama gambar `/images/real-*.jpg`, tetapi file dengan nama tersebut tidak ada di `public/images`.
2. Aset gambar yang benar-benar ada di proyek adalah lima file di `public/images`: foto hero Danau Toba, budaya Samosir, panorama Tele/Sipinsur, Air Terjun Efrata, dan Ulos/Balige.
3. Sebagian halaman masih memakai palet biru/slate lama, sementara beranda/dashboard redesign memakai deep lake, teal, warm ivory, dan sand. Hal ini menyebabkan aplikasi tampak seperti campuran dua desain.
4. Konfigurasi Vite memakai pola path berbasis `__dirname` yang memunculkan warning dalam mode ESM.

## Perubahan
- Semua referensi gambar dari katalog dan fallback diarahkan ke file yang benar-benar tersedia di `public/images`.
- Ditambahkan normalisasi URL gambar lama dari data paket Supabase di `src/utils/packageDisplay.ts`, sehingga nilai URL lama tidak lagi menghasilkan path yang hilang.
- `AppContext` menggunakan resolver gambar saat memetakan paket dari database.
- Warna komponen Navbar, Auth, Footer, halaman informasi, badge status, avatar Guide, dashboard, QR/WhatsApp preview, serta halaman aplikasi diselaraskan dengan palet TobaGuide:
  - Deep Lake: `#153B46`
  - Lake Teal: `#2F7774`
  - Warm Ivory: `#F6F3EC`
  - Off-white: `#FCFBF8`
  - Sand: `#E2D9C8`
  - Charcoal: `#202A2C`
- CSS global diperbarui untuk menggunakan palet dan font aplikasi yang konsisten.
- Konfigurasi root Vite menggunakan `fileURLToPath(import.meta.url)` agar sesuai dengan ESM dan menghindari warning `__dirname`.

## Yang sengaja tidak diubah
- Tidak ada perubahan skema database atau data Supabase.
- Tidak ada perubahan Auth, role, RLS, RPC, booking, payment, review, atau API.
- Tidak ada perubahan migration `001` sampai `006`.
- Tidak ada perubahan aturan harga/komisi/diskon yang sudah ada dalam branch.
- Tidak ada perubahan domain, project Vercel, Environment Variables, package.json, atau package-lock.json.
- File `.env*`, `.git`, `node_modules`, `dist`, dan artefak `.aistudio` tidak disertakan dalam patch.

## Catatan aset
Proyek saat ini memiliki lima foto lokal. Beberapa kartu lokasi memakai foto terdekat yang tersedia (misalnya foto panorama danau untuk lebih dari satu area). Ini mencegah gambar rusak, tetapi bukan pengganti foto khusus setiap destinasi. Jika tersedia foto asli Tuktuk, Parapat, atau lokasi lain, aset khusus dapat ditambahkan kemudian tanpa mengubah database.

## Validasi yang dilakukan pada salinan ZIP
- TypeScript strict check: lulus (`tsc --noEmit --strict --skipLibCheck`, exit code 0).
- Resolver gambar diuji pada delapan ID paket utama: seluruh hasil mengarah ke file yang tersedia di `public/images`.
- Pencarian warna lama biru/slate yang menjadi sumber tampilan campuran: tidak ditemukan pada source TSX/CSS/HTML yang diperiksa.
- Vite production build tidak dapat diverifikasi dalam lingkungan audit ini karena instalasi dependency Linux tidak lengkap/timeout. Jalankan build pada Windows lokal sebelum push.

## File yang diubah
- `index.html`
- `vite.config.ts`
- `src/App.tsx`
- `src/index.css`
- `src/components/AdminDashboard.tsx`
- `src/components/AuthPage.tsx`
- `src/components/BookingFlowPage.tsx`
- `src/components/Footer.tsx`
- `src/components/GuideAvatar.tsx`
- `src/components/GuideDashboard.tsx`
- `src/components/GuideWhatsAppPreview.tsx`
- `src/components/InfoPages.tsx`
- `src/components/Navbar.tsx`
- `src/components/QrCodeSvg.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/TouristDashboard.tsx`
- `src/context/AppContext.tsx`
- `src/data/additionalGuides.ts`
- `src/data/seedData.ts`
- `src/lib/demoStore.ts`
- `src/utils/packageDisplay.ts`
