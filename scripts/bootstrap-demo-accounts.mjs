/**
 * TobaGuide demo account setup (local only).
 *
 * Based on the latest verification result:
 * - Seven built-in guide profiles already have Auth user IDs.
 * - Their Auth accounts, email confirmation, role=guide and package links exist.
 * - This script ONLY resets those seven demo-guide passwords and provisions two
 *   demo-tourist accounts. It does NOT recreate/relink guides, modify packages,
 *   change guide verification statuses, or modify any Admin account.
 *
 * Run locally only. Never deploy this file/key to the browser or Vercel.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const envFile = path.resolve(process.cwd(), '.env.admin.local');
if (!fs.existsSync(envFile)) {
  console.error('File .env.admin.local tidak ditemukan di folder utama TobaGuide.');
  process.exit(1);
}

function loadEnv(file) {
  const vars = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const s = line.trim();
    if (!s || s.startsWith('#')) continue;
    const ix = s.indexOf('=');
    if (ix < 1) continue;
    const k = s.slice(0, ix).trim();
    let v = s.slice(ix + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    vars[k] = v;
  }
  return vars;
}

const env = loadEnv(envFile);
const supabaseUrl = env.SUPABASE_URL;
const secretKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const demoPassword = env.DEMO_PASSWORD || 'demo123';

if (!supabaseUrl || !/^https:\/\/.+\.supabase\.co$/.test(supabaseUrl)) {
  console.error('SUPABASE_URL tidak valid. Isi dengan Project URL tanpa /rest/v1/.');
  process.exit(1);
}
if (!secretKey || (!secretKey.startsWith('sb_secret_') && !secretKey.startsWith('eyJ'))) {
  console.error('SUPABASE_SECRET_KEY tidak valid/tidak ditemukan. Gunakan Secret key atau legacy service_role key.');
  process.exit(1);
}
if (demoPassword.length < 6) {
  console.error('DEMO_PASSWORD minimal 6 karakter sesuai batas minimum default Supabase Auth.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

// Explicit IDs from the seven seeded TobaGuide guide profiles. This prevents
// accidental password resets for other guides who register in the future.
const BUILT_IN_GUIDE_IDS = [
  'guide-bonar',
  'guide-grace',
  'guide-lamhot',
  'guide-marlina',
  'guide-natalia',
  'guide-ramos',
  'guide-togar',
];

const demoTourists = [
  { name: 'Sari', email: 'sari@wisatawan.id', phone: '', city: 'Danau Toba' },
  { name: 'Budi', email: 'budi@wisatawan.id', phone: '', city: 'Danau Toba' },
];

function failIfError(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

async function getProfile(userId) {
  const res = await supabase.from('profiles')
    .select('id,email,full_name,role')
    .eq('id', userId)
    .maybeSingle();
  return failIfError(res, `Gagal membaca profiles untuk ${userId}`);
}

async function getAuthUser(userId) {
  const res = await supabase.auth.admin.getUserById(userId);
  return failIfError(res, `Gagal membaca Auth user ${userId}`)?.user ?? null;
}

async function findAuthUserByEmail(email) {
  // Seven seeded guides + two demo tourists: a single page is sufficient here.
  const res = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const data = failIfError(res, 'Gagal membaca daftar Supabase Auth Users');
  return data.users.find(u => (u.email || '').toLowerCase() === email.toLowerCase()) || null;
}

async function resetBuiltInGuidePasswords() {
  console.log('Memeriksa tujuh akun Guide bawaan...');
  const res = await supabase.from('guide_profiles')
    .select('id,name,email,user_id,verification_status')
    .in('id', BUILT_IN_GUIDE_IDS)
    .order('name');
  const guides = failIfError(res, 'Gagal membaca profil Guide. Pastikan Secret Key terbaru benar dan service_role punya akses tabel.');

  const byId = new Map((guides || []).map(g => [g.id, g]));
  const missing = BUILT_IN_GUIDE_IDS.filter(id => !byId.has(id));
  if (missing.length) {
    throw new Error(`Profil Guide bawaan tidak ditemukan: ${missing.join(', ')}. Tidak ada password yang diubah.`);
  }

  for (const guideId of BUILT_IN_GUIDE_IDS) {
    const guide = byId.get(guideId);
    if (!guide.user_id || !guide.email) {
      throw new Error(`Guide ${guide.name} belum memiliki user_id/email. Tidak ada proses lanjutan.`);
    }

    const authUser = await getAuthUser(guide.user_id);
    if (!authUser) throw new Error(`Auth user untuk ${guide.name} tidak ditemukan.`);
    if ((authUser.email || '').toLowerCase() !== guide.email.toLowerCase()) {
      throw new Error(`Email Auth tidak cocok dengan profil ${guide.name}. Profil: ${guide.email}, Auth: ${authUser.email}.`);
    }
    if (!authUser.email_confirmed_at) {
      throw new Error(`Email Auth ${guide.email} belum terkonfirmasi. Periksa Authentication > Users.`);
    }

    const profile = await getProfile(guide.user_id);
    if (!profile || profile.role !== 'guide') {
      throw new Error(`Role profiles untuk ${guide.email} bukan guide. Ditemukan: ${profile?.role || 'tidak ada'}.`);
    }
    if ((profile.email || '').toLowerCase() !== guide.email.toLowerCase()) {
      throw new Error(`Email public.profiles tidak cocok untuk ${guide.email}.`);
    }

    const update = await supabase.auth.admin.updateUserById(guide.user_id, { password: demoPassword });
    failIfError(update, `Gagal mengatur password Guide ${guide.name}`);
    console.log(`PASSWORD DIPERBARUI  ${guide.name} <${guide.email}> — status verifikasi: ${guide.verification_status}`);
  }
}

async function ensureTourist(tourist) {
  let authUser = await findAuthUserByEmail(tourist.email);
  if (authUser) {
    const profile = await getProfile(authUser.id);
    if (profile && profile.role !== 'wisatawan') {
      throw new Error(`Email ${tourist.email} sudah digunakan role ${profile.role}; tidak diubah menjadi wisatawan.`);
    }
    const upd = await supabase.auth.admin.updateUserById(authUser.id, {
      password: demoPassword,
      email_confirm: true,
      user_metadata: { ...(authUser.user_metadata || {}), full_name: tourist.name, name: tourist.name, role: 'wisatawan' },
    });
    authUser = failIfError(upd, `Gagal memperbarui akun Wisatawan ${tourist.email}`).user;
    console.log(`WISATAWAN DIPERBARUI  ${tourist.name} <${tourist.email}>`);
  } else {
    const create = await supabase.auth.admin.createUser({
      email: tourist.email,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: tourist.name, name: tourist.name, role: 'wisatawan', phone: tourist.phone, city: tourist.city },
    });
    authUser = failIfError(create, `Gagal membuat akun Wisatawan ${tourist.email}`).user;
    console.log(`WISATAWAN DIBUAT  ${tourist.name} <${tourist.email}>`);
  }

  // The auth.users trigger normally creates this row. Upsert as a safe fallback.
  const existing = await getProfile(authUser.id);
  if (existing && existing.role !== 'wisatawan') {
    throw new Error(`Profil ${tourist.email} memiliki role ${existing.role}, bukan wisatawan.`);
  }
  const upsert = await supabase.from('profiles').upsert({
    id: authUser.id,
    email: tourist.email,
    full_name: tourist.name,
    phone: tourist.phone,
    city: tourist.city,
    role: 'wisatawan',
  }, { onConflict: 'id' });
  failIfError(upsert, `Gagal memastikan profiles untuk ${tourist.email}`);
}

async function main() {
  console.log('Mulai menyiapkan akun demo TobaGuide...');
  console.log('Tidak ada profil Guide, paket, booking, atau akun Admin yang akan dihapus/diubah.');

  await resetBuiltInGuidePasswords();
  for (const tourist of demoTourists) await ensureTourist(tourist);

  const adminRows = await supabase.from('profiles').select('id,email,full_name').eq('role', 'admin');
  const admins = failIfError(adminRows, 'Gagal memeriksa akun Admin');
  console.log('\nAkun Admin tidak diubah:');
  for (const admin of admins || []) console.log(`ADMIN DIPERTAHANKAN  ${admin.full_name || '(tanpa nama)'} <${admin.email}>`);

  console.log('\nSELESAI. Akun demo:');
  console.log(`Semua 7 Guide bawaan: password ${demoPassword}`);
  for (const tourist of demoTourists) console.log(`Wisatawan ${tourist.name}: ${tourist.email} | ${demoPassword}`);
  console.log('Admin: tetap gunakan email dan password Admin yang sudah ada.');
  console.log('Status verifikasi Guide tidak diubah; Admin harus menyetujui Guide yang masih Menunggu Verifikasi.');
  console.log('Paket wisata dan hubungan guide_id tidak diubah.');
}

main().catch(err => {
  console.error('\nGAGAL:', err.message);
  console.error('Proses dihentikan. Tidak ada upaya menghapus paket atau profil Guide. Periksa error sebelum mencoba ulang.');
  process.exit(1);
});
