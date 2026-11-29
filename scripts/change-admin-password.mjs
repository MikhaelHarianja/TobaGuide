/**
 * Change the password for the existing TobaGuide Admin account.
 * Run locally only. Never deploy this script or a Supabase secret key.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const envPath = path.resolve(process.cwd(), '.env.admin.local');
if (!fs.existsSync(envPath)) {
  console.error('File .env.admin.local tidak ditemukan di folder utama proyek.');
  process.exit(1);
}

function readEnv(file) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const s = line.trim();
    if (!s || s.startsWith('#')) continue;
    const i = s.indexOf('=');
    if (i < 1) continue;
    const key = s.slice(0, i).trim();
    let value = s.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

const env = readEnv(envPath);
const supabaseUrl = env.SUPABASE_URL;
const secretKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const newPassword = env.ADMIN_NEW_PASSWORD;
const adminEmail = 'hardestadmin@gmail.com';

if (!supabaseUrl || !secretKey) {
  console.error('SUPABASE_URL atau SUPABASE_SECRET_KEY belum diisi dalam .env.admin.local.');
  process.exit(1);
}
if (!newPassword) {
  console.error('Tambahkan ADMIN_NEW_PASSWORD=... ke .env.admin.local terlebih dahulu.');
  process.exit(1);
}
if (newPassword.length < 12) {
  console.error('Gunakan password Admin minimal 12 karakter.');
  process.exit(1);
}
if (/\s/.test(newPassword)) {
  console.error('Password tidak boleh mengandung spasi.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

async function findUserByEmail(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`Gagal membaca daftar Auth Users: ${error.message}`);
    const user = data.users.find(u => (u.email || '').toLowerCase() === email.toLowerCase());
    if (user) return user;
    if (data.users.length < 1000) return null;
  }
  throw new Error('Terlalu banyak pengguna untuk pencarian otomatis; periksa akun secara manual.');
}

try {
  const user = await findUserByEmail(adminEmail);
  if (!user) {
    throw new Error(`Akun ${adminEmail} tidak ditemukan di Authentication > Users. Pastikan email Admin sudah diganti terlebih dahulu.`);
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, role')
    .eq('id', user.id)
    .single();
  if (profileError) throw new Error(`Gagal memeriksa role Admin: ${profileError.message}`);
  if (profile.role !== 'admin') {
    throw new Error(`Dihentikan demi keamanan: role akun ${adminEmail} adalah "${profile.role}", bukan "admin".`);
  }

  const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
    password: newPassword,
    email_confirm: true,
  });
  if (updateError) throw new Error(`Gagal mengubah password: ${updateError.message}`);

  console.log(`BERHASIL: Password akun Admin ${adminEmail} sudah diperbarui.`);
  console.log('Email, User ID, role admin, serta data profil tidak diubah.');
  console.log('Password tidak ditampilkan. Hapus baris ADMIN_NEW_PASSWORD dari .env.admin.local setelah selesai.');
} catch (error) {
  console.error(`GAGAL: ${error.message}`);
  process.exit(1);
}
