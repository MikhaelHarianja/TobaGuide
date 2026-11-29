/**
 * TobaGuide: change the existing Admin email without creating a new account.
 * Run locally only with the Supabase Secret/service_role key in .env.admin.local.
 * Keeps the same Auth user ID, password, role, and all related data.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { createClient } from '@supabase/supabase-js';

const TARGET_EMAIL = 'hardestadmin@gmail.com';
const envPath = path.resolve(process.cwd(), '.env.admin.local');

function readEnv(file) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const s = line.trim();
    if (!s || s.startsWith('#')) continue;
    const i = s.indexOf('=');
    if (i < 1) continue;
    let value = s.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    env[s.slice(0, i).trim()] = value;
  }
  return env;
}

function assertOk(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

async function listAllUsers(client) {
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const result = assertOk(await client.auth.admin.listUsers({ page, perPage: 1000 }), 'Gagal membaca daftar Supabase Auth');
    all.push(...result.users);
    if (result.users.length < 1000) return all;
  }
  throw new Error('Daftar Auth melebihi 20.000 pengguna; pemeriksaan dihentikan.');
}

async function main() {
  if (!fs.existsSync(envPath)) throw new Error('.env.admin.local tidak ditemukan di folder utama proyek.');
  const env = readEnv(envPath);
  const url = env.SUPABASE_URL;
  const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !/^https:\/\/.+\.supabase\.co$/.test(url)) throw new Error('SUPABASE_URL tidak valid. Gunakan Project URL tanpa /rest/v1/.');
  if (!secret || (!secret.startsWith('sb_secret_') && !secret.startsWith('eyJ'))) throw new Error('SUPABASE_SECRET_KEY tidak ditemukan atau tidak valid.');

  const client = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const adminRows = assertOk(
    await client.from('profiles').select('id,email,full_name,role').eq('role', 'admin'),
    'Gagal membaca profil Admin'
  );
  if (!adminRows || adminRows.length !== 1) {
    throw new Error(`Diharapkan tepat satu profil Admin, ditemukan ${adminRows?.length ?? 0}. Tidak ada perubahan dilakukan.`);
  }
  const adminProfile = adminRows[0];
  if (!adminProfile.email) throw new Error('Email Admin saat ini kosong. Hentikan dan periksa akun secara manual.');

  const users = await listAllUsers(client);
  const authAdmin = users.find(u => u.id === adminProfile.id);
  if (!authAdmin) throw new Error('User ID pada profiles tidak ditemukan di auth.users. Tidak ada perubahan dilakukan.');

  const collision = users.find(u => (u.email || '').toLowerCase() === TARGET_EMAIL.toLowerCase() && u.id !== authAdmin.id);
  if (collision) throw new Error(`Email ${TARGET_EMAIL} sudah dipakai akun Auth lain. Tidak ada perubahan dilakukan.`);

  if ((authAdmin.email || '').toLowerCase() === TARGET_EMAIL.toLowerCase()) {
    console.log(`Email Admin sudah ${TARGET_EMAIL}. Tidak ada perubahan diperlukan.`);
    console.log(`User ID tetap: ${authAdmin.id}`);
    return;
  }

  console.log(`Admin yang akan diubah: ${adminProfile.full_name || '(tanpa nama)'}`);
  console.log(`Email sekarang: ${authAdmin.email}`);
  console.log(`Email baru: ${TARGET_EMAIL}`);
  console.log('Password, role admin, user ID, dan data transaksi tidak akan diubah.');
  console.log('Email baru akan ditandai terkonfirmasi oleh Admin API; lanjutkan hanya jika inbox ini milik kamu dan bisa diakses.');

  const rl = readline.createInterface({ input, output });
  const confirmation = await rl.question(`Ketik ${TARGET_EMAIL} untuk mengonfirmasi perubahan: `);
  rl.close();
  if (confirmation.trim().toLowerCase() !== TARGET_EMAIL.toLowerCase()) {
    throw new Error('Konfirmasi tidak cocok. Tidak ada perubahan dilakukan.');
  }

  const oldEmail = authAdmin.email;
  assertOk(
    await client.auth.admin.updateUserById(authAdmin.id, {
      email: TARGET_EMAIL,
      email_confirm: true,
    }),
    'Gagal mengubah email di Supabase Auth'
  );

  const profileUpdate = await client.from('profiles')
    .update({ email: TARGET_EMAIL })
    .eq('id', authAdmin.id)
    .eq('role', 'admin');

  if (profileUpdate.error) {
    // Best-effort rollback to keep Auth and public.profiles consistent.
    const rollback = await client.auth.admin.updateUserById(authAdmin.id, {
      email: oldEmail,
      email_confirm: Boolean(authAdmin.email_confirmed_at),
    });
    const suffix = rollback.error ? ` Rollback juga gagal: ${rollback.error.message}. Periksa Auth dan profiles secara manual.` : ' Email Auth dikembalikan ke alamat lama.';
    throw new Error(`Email Auth berhasil diubah, tetapi public.profiles gagal diperbarui: ${profileUpdate.error.message}.${suffix}`);
  }

  const verify = assertOk(
    await client.from('profiles').select('id,email,full_name,role').eq('id', authAdmin.id).maybeSingle(),
    'Gagal memverifikasi profil Admin'
  );
  if (!verify || verify.email.toLowerCase() !== TARGET_EMAIL.toLowerCase() || verify.role !== 'admin') {
    throw new Error('Email Auth sudah diperbarui, tetapi verifikasi profiles belum cocok. Periksa tabel profiles sebelum login.');
  }

  console.log('\nBERHASIL: Email Admin TobaGuide sudah diganti.');
  console.log(`Email login baru: ${TARGET_EMAIL}`);
  console.log('Password lama tetap berlaku.');
  console.log(`User ID tetap: ${authAdmin.id}`);
  console.log('Role tetap: admin');
  console.log('Semua data yang terhubung ke User ID ini tetap dipertahankan.');
  console.log('Catatan: logout dari sesi lama, lalu login kembali dengan email baru.');
}

main().catch(error => {
  console.error(`\nGAGAL: ${error.message}`);
  process.exit(1);
});
