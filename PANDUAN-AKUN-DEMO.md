# Membuat semua akun demo TobaGuide sekaligus

Skrip ini membuat akun login Supabase Auth untuk semua profil Guide yang saat ini ada di `public.guide_profiles` dengan `is_demo=true`, menautkannya ke profil dan paket lama, serta membuat dua akun Wisatawan demo. Akun Admin yang sudah ada tidak diubah.

## Sebelum menjalankan

1. Pastikan migration katalog dan keamanan (002 dan 003) sudah selesai.
2. Pastikan `Confirm Email` OFF dan Email Provider serta signups ON.
3. Di folder utama proyek TobaGuide, pastikan `npm install` sudah berhasil.
4. Buka Supabase Dashboard > Project Settings > API Keys. Salin **Secret key** (`sb_secret_...`) atau legacy `service_role` key. Ini adalah kredensial sangat sensitif.
5. Salin `.env.admin.local.example` menjadi `.env.admin.local` di folder utama proyek. Isi `SUPABASE_URL` dan `SUPABASE_SECRET_KEY`. Atur `DEMO_PASSWORD` bila ingin password selain `demo1234`.

**Jangan pernah** memasukkan Secret/service_role key ke `.env.local`, variabel `VITE_`, kode frontend, Vercel, GitHub, chat, atau screenshot. Simpan hanya di `.env.admin.local` pada komputer lokal. Pastikan `.gitignore` mengabaikan `.env.*`; jangan pernah commit file `.env.admin.local`.

## Jalankan sekali

Buka terminal pada folder utama TobaGuide, lalu jalankan:

```powershell
node scripts/bootstrap-demo-accounts.mjs
```

Skrip akan:

- Membaca semua profil Guide demo langsung dari database, bukan mengasumsikan daftar email Guide.
- Membuat akun Auth terkonfirmasi untuk setiap Guide dengan email profil yang sama.
- Menyelaraskan `public.profiles` dan menghubungkan `guide_profiles.user_id` ke Auth user.
- Menghapus profil Guide kosong otomatis yang dibuat trigger saat akun dibuat, hanya jika tidak memiliki paket atau booking. Jika ada transaksi, skrip berhenti tanpa menghapus profil tersebut.
- Mempertahankan `guide_id` paket wisata yang sudah ada.
- Membuat dua akun wisatawan contoh: `sari@wisatawan.id` dan `budi@wisatawan.id`.
- Tidak mengubah akun Admin yang sudah ada.

Jika akun demo Guide/Wisatawan sudah ada, skrip menyetel ulang password akun demo tersebut ke `DEMO_PASSWORD`. Ini hanya untuk identitas demo yang tercantum, bukan akun Admin.

## Akun Wisatawan demo

Nama/email contoh yang dipakai skrip:

- Sari — `sari@wisatawan.id`
- Budi — `budi@wisatawan.id`

Edit array `demoTourists` di `scripts/bootstrap-demo-accounts.mjs` jika email atau nama default pada bahan presentasi berbeda.

## Setelah sukses

1. Buka Supabase > Authentication > Users dan pastikan akun-akun muncul.
2. Buka SQL Editor dan periksa:

```sql
select name, email, user_id, is_demo, verification_status
from public.guide_profiles
order by name;
```

3. Login sebagai Admin dan verifikasi Guide yang masih `Menunggu Verifikasi`.
4. Uji dengan Wisatawan: pilih paket Guide yang sudah disetujui dan buat booking.
5. Logout, login sebagai Guide pemilik paket itu, lalu terima booking.
6. Lanjutkan pembayaran, verifikasi Admin, penyelesaian perjalanan, dan ulasan.

## Penting tentang password dan keamanan

Password `demo1234` hanya untuk akun presentasi. Ganti sebelum penggunaan di luar demonstrasi. Jangan gunakan akun demo untuk data pribadi atau produksi. Admin API memerlukan Secret/service_role key dan hanya boleh berjalan pada lingkungan tepercaya; dokumentasi Supabase melarang penggunaannya di browser.
