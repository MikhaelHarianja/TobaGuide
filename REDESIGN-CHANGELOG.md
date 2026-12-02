# TobaGuide Full-App Visual Redesign & UX/UI Upgrade — Changelog

Dokumen ini mencatat seluruh pembaruan desain visual, tata letak, sistem interaksi & animasi, fotografi asli Danau Toba, dan peningkatan UX/UI menyeluruh pada **TobaGuide** (*"Satu Langkah, Beribu Keajaiban Toba"*), sambil melindungi penuh database Supabase, skema migrasi SQL, autentikasi, role pengguna, kontrak data, logika pemesanan, dan konfigurasi deployment Vercel.

---

## 1. Sistem Desain Editorial Danau Toba & Budaya Batak

### Palet Warna
- **Background utama (Warm Ivory)**: `#F6F3EC`
- **Surface kartu & panel**: `#FCFBF8`
- **Soft neutral surface / Sand**: `#E7DDCC`
- **Border hairline halus**: `#E2D9C8` & `#D8CEB8`
- **Primary Brand (Deep Lake Toba)**: `#153B46`
- **Interactive Accent (Lake Teal)**: `#2F7774` (hover `#245F5C`)
- **Available / Pine Green**: `#315B48` (surface `#EAF2ED`, text `#224D3A`)
- **Terracotta Earth Accent**: `#B96D52`
- **Muted Gold (Ulos / Gorga accent)**: `#B99A62`
- **Body Charcoal & Muted Slate**: `#202A2C` & `#526063`

### Tipografi
- **Editorial Serif (`Fraunces`)**: Judul hero, section heading, judul paket utama, dan angka statistik penting.
- **UI Sans (`Plus Jakarta Sans`)**: Navigasi, kartu ringkas, form, tabel admin, dan copywriting deskriptif.
- **Monospace (`JetBrains Mono`)**: Kode booking/tiket, tarif tabular, nomor rekening, dan referensi pembayaran.
- Seluruh angka harga, durasi, rating, dan statistik memakai `tabular-nums`.

### Identitas Visual, Motion & Micro-Interactions
Diimplementasikan di `src/index.css` dan `src/components/MotionPrimitives.tsx`:
- **Ornamen Gorga Geometris (`GorgaDivider`)**: Pembatas SVG terinspirasi ukiran tradisional Batak di trust bar, detail paket, form/ringkasan booking, profil, dan E-Ticket resmi.
- **Cursor Tracking & Radial Glow (`HeroInteractiveBackdrop`, `CursorSpotlightCard`)**: Cahaya radial lembut mengikuti kursor (`pointermove` via `requestAnimationFrame` & CSS vars `--mx`/`--my`) dan efek angkat kartu `.card-lift` pada perangkat pointer presisi.
- **Mouse Parallax (`ParallaxFrame`)**: Efek kedalaman kamera lembut untuk foto hero, penjelajah kawasan, halaman detail paket, dan ringkasan booking.
- **Transisi Halaman & Tab (`PageTransitionShell`)**: Animasi masuk halus berbasis transform + opacity (`page-enter`) untuk perpindahan halaman utama dan tab internal di Dashboard Wisatawan, Guide, dan Admin serta alur Booking 3 tahap.
- **Scroll Reveal (`ScrollReveal`)**: Kemunculan bertahap berbasis `IntersectionObserver` saat menggulir daftar kartu.
- **Modal & Empty State Konsisten (`EditorialModal`, `EmptyStateCard`)**: Seluruh dialog/modal mendukung klik backdrop, tombol `Escape`, animasi `modal-panel-enter`, dan tampilan empty state editorial seragam.
- Mendukung penuh `@media (prefers-reduced-motion: reduce)`.

---

## 2. Fotografi Asli Danau Toba (Pengganti Gambar AI)

Seluruh foto preview paket dan hero menggunakan **fotografi nyata kawasan Danau Toba & Samosir** (rasio lanskap HD) yang sesuai dengan judul masing-masing paket, disimpan di `public/images/real-*.jpg`:

1. `public/images/real-hero-toba.jpg` — Panorama luas Kaldera Danau Toba & perbukitan hijau.
2. `public/images/real-tomok-culture.jpg` — *Jejak Budaya Batak — Desa Tomok & Batu Persidangan Ambarita*.
3. `public/images/real-tuktuk-sunset.jpg` — *Sunset Photography Tepi Danau — Semenanjung Tuktuk*.
4. `public/images/real-samosir-sidihoni.jpg` — *Keliling Pulau Samosir Full Day — Sidihoni, Lumban Suhi & Tano Ponggol*.
5. `public/images/real-parapat-lake.jpg` — *Pesona Kota & Tepian Danau — Parapat & Pesanggrahan Bung Karno*.
6. `public/images/real-balige-heritage.jpg` — *Balige Heritage & Tepian Pasir Putih — Museum TB Silalahi & Lumban Bulbul*.
7. `public/images/real-ulos-kuliner.jpg` — *Wisata Wastra Ulos & Kuliner Pasar Balerong — Balige*.
8. `public/images/real-tele-morning.jpg` — *Trekking Hutan Pinus & Kaldera — Menara Pandang Tele ke Sipinsur*.
9. `public/images/real-efrata-holbung.jpg` — *Eksplorasi Air Terjun Efrata & Sabana Bukit Holbung — Samosir*.

Helper `resolvePackageImageUrl(pkg)` di `src/utils/packageDisplay.ts` otomatis meng-upgrade URL foto lama ke foto `real-*.jpg` yang sesuai termasuk baris data dari Supabase tanpa mengubah skema database apa pun.

---

## 3. Audit & Daftar Lengkap Halaman serta Komponen yang Dirombak

### Halaman Publik & Navigasi
- `index.html` — Warna dasar `#F6F3EC` / `#202A2C` & font Google (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`).
- `src/index.css` — Token tema Danau Toba, keyframes `pageEnter`, `modalPanelEnter`, `toastSlideIn`, `.cursor-spotlight`, `.card-lift`, dan `prefers-reduced-motion`.
- `src/App.tsx` — `PageTransitionShell` antar halaman, loading skeleton editorial + `GorgaDivider`, dan toast notification beranimasi.
- `src/components/Navbar.tsx` & `src/components/TobaGuideLogo.tsx` — Navbar elevasi saat scroll, underline micro-interaction, menu dropdown beranimasi + `Escape` close, drawer mobile halus.
- `src/components/Footer.tsx` — Navigasi cepat 6 kawasan Toba (`goToArea`) + tautan informasi dengan micro-interaction konsisten.
- `src/components/HomePage.tsx` — Hero editorial 12 kolom dengan `HeroInteractiveBackdrop` & `ParallaxFrame`, search bar terangkat, kartu paket & pemandu `CursorSpotlightCard`, dan penjelajah 6 kawasan Kaldera Toba interaktif.
- `src/components/PackagesPage.tsx` & `src/components/PackageDetailPage.tsx` — Filter lokasi/kategori segmented bar, kartu `4:3` `CursorSpotlightCard`, hero `16:9` ber-`ParallaxFrame`, timeline itinerary terhubung vertikal, kartu harga sticky berornamen Gorga.
- `src/components/ExploreGuidesPage.tsx` & `src/components/GuideProfilePage.tsx` — Direktori pemandu terverifikasi (12 pemandu lokal di seluruh kawasan Toba), filter sidebar, tanggal penuh terdekat, portofolio paket, dan ulasan wisatawan.
- `src/components/InfoPages.tsx` — Halaman Cara Kerja dengan kartu langkah `CursorSpotlightCard`, dan Pusat Bantuan dengan akordeon FAQ interaktif.

### Pelanggan (`wisatawan`) & Alur Pemesanan
- `src/components/AuthPage.tsx` — Tab Masuk / Daftar Wisatawan / Daftar Pemandu dengan transisi halus, kartu kepercayaan `CursorSpotlightCard`, pilihan spesialisasi/bahasa berikon centang aktif, dan unggah dokumen pendaftaran guide.
- `src/components/BookingFlowPage.tsx` — Progress stepper 3 tahap (*1. Data Pemesanan → 2. Pembayaran & Verifikasi → 3. Tiket Digital*), ringkasan biaya ber-`ParallaxFrame`, salin kode booking 1-klik, kartu metode bayar interaktif, E-Ticket QR resmi dengan Gorga divider, serta modal Batal & Chat Guide berbasis `EditorialModal`.
- `src/components/TouristDashboard.tsx` — Workspace 2-zona (sidebar sticky + 3 KPI `CursorSpotlightCard`), transisi tab `PageTransitionShell`, 6 filter status, stepper 4 tahap perjalanan, `EmptyStateCard`, serta modal Ulasan & Pembatalan berbasis `EditorialModal`.

### Pemandu (`guide`) & Operasional (`admin`)
- `src/components/GuideDashboard.tsx` — Workspace 2-zona (status verifikasi, jadwal blokir, 4 KPI `CursorSpotlightCard`), transisi tab `PageTransitionShell`, manajemen pesanan, paket `16:9` dengan 9 preset foto asli, kalender ketersediaan interaktif, serta modal Tolak Pesanan, Tambah/Ubah Paket, dan Hapus Paket berbasis `EditorialModal`.
- `src/components/AdminDashboard.tsx` — Workspace 2-zona (antrean prioritas & ringkasan transaksi lunas), 4 KPI `CursorSpotlightCard`, `PageTransitionShell`, review bukti transfer + Lightbox perbesar, verifikasi pemandu, tabel pencarian Guide/Wisatawan/Pesanan dengan empty-row state, serta modal Lightbox, Revisi, dan Tolak Guide berbasis `EditorialModal`.

### Komponen Pendukung
- `src/components/MotionPrimitives.tsx` — Kumpulan komponen motion, spotlight kursor, parallax, modal aksesibel, Gorga divider, dan empty state.
- `src/components/QrCodeSvg.tsx`, `src/components/StatusBadge.tsx`, `src/components/GuideAvatar.tsx`, `src/components/ImageWithFallback.tsx`, `src/components/GuideWhatsAppPreview.tsx` — Komponen atomik selaras palet Danau Toba.

---

## 4. File Inti yang Tidak Disentuh (Protected)

Seluruh file berikut dipertahankan 100% utuh agar database Supabase, autentikasi, skema SQL, RLS, dan deployment Vercel tetap berjalan normal:
- Database & Migrasi: `supabase/migrations/*`, `supabase/verify_setup.sql`
- Skrip Admin/Seed: `scripts/bootstrap-demo-accounts.mjs`, `scripts/change-admin-email.mjs`, `scripts/change-admin-password.mjs`
- Backend Client & Logika Bisnis Inti: `src/lib/supabase.ts`, `src/lib/whatsapp.ts`, `src/utils/bookingLogic.ts`, `src/utils/validation.ts`, `src/types/index.ts`
- Konfigurasi & Environment: `.env.example`, `package.json`, `vite.config.ts`, `tsconfig.json`, `metadata.json`

---

## 5. Cara Menempel ZIP ke Repo Lama & Sinkronisasi GitHub / Vercel

1. Ekstrak seluruh isi file ZIP hasil redesign ke folder root repository `TobaGuide` Anda (timpa file lama yang bernama sama; struktur folder di dalam ZIP sudah sama persis dengan struktur repo asli).
2. Jalankan pemeriksaan lokal sebelum commit:
   ```bash
   npm run lint
   npm run build
   npx --yes tsx --test src/utils/bookingLogic.test.ts src/utils/validation.test.ts src/utils/packageDisplay.test.ts src/data/additionalGuides.test.ts
   ```
3. Commit dan push seluruh perubahan ke GitHub (jangan sertakan `.env` atau `node_modules`):
   ```bash
   git add index.html REDESIGN-CHANGELOG.md public/images/real-*.jpg src/
   git commit -m "feat(ui): complete frontend redesign across all pages & dashboards"
   git push origin main
   ```
4. Vercel akan otomatis menjalankan `npm run build` dan memperbarui `https://tobaguide-tecno.vercel.app` tanpa mengubah database Supabase atau environment variables.
