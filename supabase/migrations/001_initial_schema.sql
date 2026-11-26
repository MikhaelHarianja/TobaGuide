-- ================================================================
-- TOBAGUIDE - SUPABASE DATABASE SCHEMA (V1)
-- Disesuaikan dengan src/types/index.ts dan AppContext.tsx
-- Jalankan satu kali melalui Supabase Dashboard > SQL Editor.
-- Jangan pernah memasukkan service_role key ke aplikasi browser.
-- ================================================================

create extension if not exists pgcrypto;

-- ---------- ENUMS ----------
do $$ begin
  create type public.app_role as enum ('wisatawan', 'guide', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.guide_verification_status as enum ('Terverifikasi', 'Menunggu Verifikasi', 'Ditolak');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum (
    'Menunggu Konfirmasi Guide',
    'Diterima · Siap Dibayar',
    'Ditolak · Tidak Ditagih',
    'Menunggu Verifikasi Admin',
    'Perlu Revisi',
    'Tiket Aktif · Lunas',
    'Selesai',
    'Dibatalkan'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum (
    'Transfer Bank BCA',
    'Transfer Bank Mandiri',
    'QRIS',
    'E-Wallet Dana',
    'E-Wallet GoPay',
    'E-Wallet OVO'
  );
exception when duplicate_object then null; end $$;

-- ---------- COMMON HELPERS ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- PROFILES: satu baris untuk setiap akun Supabase Auth ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text not null default '',
  city text not null default '',
  role public.app_role not null default 'wisatawan',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_lower_uidx on public.profiles (lower(email));

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() = 'admin'::public.app_role, false);
$$;

grant usage on type public.app_role, public.guide_verification_status, public.booking_status, public.payment_method to authenticated;

-- ---------- GUIDE PROFILES ----------
create table if not exists public.guide_profiles (
  id text primary key default ('guide-' || gen_random_uuid()::text),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  email text not null,
  phone text not null default '',
  location text not null check (location in ('Samosir', 'Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur')),
  area_label text not null default '',
  bio text not null default '',
  certification text not null default '',
  experience_years integer not null default 0 check (experience_years >= 0),
  specialties text[] not null default '{}',
  languages text[] not null default '{}',
  rating numeric(2,1) not null default 0 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  completed_trips integer not null default 0 check (completed_trips >= 0),
  verification_status public.guide_verification_status not null default 'Menunggu Verifikasi',
  rejection_reason text,
  document_name text,
  unavailable_dates date[] not null default '{}',
  joined_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- TOUR PACKAGES ----------
create table if not exists public.tour_packages (
  id text primary key default ('pkg-' || gen_random_uuid()::text),
  guide_id text not null references public.guide_profiles(id) on delete restrict,
  title text not null,
  location text not null check (location in ('Samosir', 'Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur')),
  category text not null check (category in ('Budaya Batak', 'Kuliner Lokal', 'Wisata Alam', 'Trekking', 'Fotografi')),
  price numeric(14,2) not null check (price >= 0),
  duration_hours numeric(5,2) not null check (duration_hours > 0),
  distance_km numeric(8,2) not null default 0 check (distance_km >= 0),
  max_participants integer not null check (max_participants > 0),
  meeting_point text not null,
  meeting_point_detail text not null default '',
  start_time text not null,
  short_description text not null default '',
  itinerary text[] not null default '{}',
  includes text[] not null default '{}',
  excludes text[] not null default '{}',
  image_url text not null default '',
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tour_packages_guide_id_idx on public.tour_packages(guide_id);
create index if not exists tour_packages_location_idx on public.tour_packages(location);

-- ---------- BOOKINGS ----------
create table if not exists public.bookings (
  id text primary key default ('bkg-' || gen_random_uuid()::text),
  code text not null unique,
  tourist_id uuid not null references public.profiles(id) on delete restrict,
  tourist_name text not null,
  tourist_phone text not null default '',
  tourist_email text not null,
  guide_id text not null references public.guide_profiles(id) on delete restrict,
  package_id text not null references public.tour_packages(id) on delete restrict,
  package_title text not null,
  location text not null,
  travel_date date not null,
  start_time text not null,
  participants integer not null check (participants > 0),
  notes text not null default '',
  package_price numeric(14,2) not null check (package_price >= 0),
  service_fee numeric(14,2) not null default 5000 check (service_fee >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  status public.booking_status not null default 'Menunggu Konfirmasi Guide',
  rejection_reason text,
  revision_note text,
  cancellation_reason text,
  ticket_qr_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_tourist_id_idx on public.bookings(tourist_id);
create index if not exists bookings_guide_id_idx on public.bookings(guide_id);
create index if not exists bookings_status_idx on public.bookings(status);
create index if not exists bookings_travel_date_idx on public.bookings(travel_date);

-- ---------- PAYMENTS: bukti pembayaran disimpan di Storage, bukan sebagai data URL ----------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id text not null references public.bookings(id) on delete restrict,
  method public.payment_method not null,
  file_name text not null,
  storage_path text not null,
  sender_name text not null default '',
  uploaded_at timestamptz not null default now(),
  status text not null default 'Menunggu Verifikasi Admin'
    check (status in ('Menunggu Verifikasi Admin', 'Terverifikasi', 'Perlu Revisi')),
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists payments_booking_id_idx on public.payments(booking_id, uploaded_at desc);

-- ---------- REVIEWS ----------
create table if not exists public.reviews (
  id text primary key default ('rev-' || gen_random_uuid()::text),
  booking_id text not null unique references public.bookings(id) on delete restrict,
  guide_id text not null references public.guide_profiles(id) on delete restrict,
  package_id text not null references public.tour_packages(id) on delete restrict,
  package_title text not null,
  tourist_id uuid not null references public.profiles(id) on delete restrict,
  tourist_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists reviews_guide_id_idx on public.reviews(guide_id);

-- ---------- AUTH TRIGGER: membuat profil saat user mendaftar ----------
-- role admin TIDAK bisa dibuat lewat metadata pendaftaran publik.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.app_role;
  v_name text;
  v_phone text;
  v_city text;
  v_location text;
begin
  v_role := case
    when new.raw_user_meta_data ->> 'role' = 'guide' then 'guide'::public.app_role
    else 'wisatawan'::public.app_role
  end;
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1));
  v_phone := coalesce(new.phone, new.raw_user_meta_data ->> 'phone', '');
  v_city := coalesce(new.raw_user_meta_data ->> 'city', new.raw_user_meta_data ->> 'location', '');

  insert into public.profiles (id, full_name, email, phone, city, role)
  values (new.id, v_name, coalesce(new.email, ''), v_phone, v_city, v_role)
  on conflict (id) do update set
    full_name = excluded.full_name,
    email = excluded.email,
    phone = excluded.phone,
    city = excluded.city;

  if v_role = 'guide'::public.app_role then
    v_location := coalesce(new.raw_user_meta_data ->> 'location', 'Samosir');
    if v_location not in ('Samosir', 'Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur') then
      v_location := 'Samosir';
    end if;

    insert into public.guide_profiles (
      user_id, name, email, phone, location, area_label, bio, certification,
      experience_years, specialties, languages, document_name,
      verification_status, joined_at
    ) values (
      new.id,
      v_name,
      coalesce(new.email, ''),
      v_phone,
      v_location,
      coalesce(new.raw_user_meta_data ->> 'area_label', v_location),
      coalesce(new.raw_user_meta_data ->> 'bio', ''),
      coalesce(new.raw_user_meta_data ->> 'certification', ''),
      greatest(coalesce((new.raw_user_meta_data ->> 'experience_years')::integer, 0), 0),
      case when jsonb_typeof(new.raw_user_meta_data -> 'specialties') = 'array'
        then array(select jsonb_array_elements_text(new.raw_user_meta_data -> 'specialties')) else '{}' end,
      case when jsonb_typeof(new.raw_user_meta_data -> 'languages') = 'array'
        then array(select jsonb_array_elements_text(new.raw_user_meta_data -> 'languages')) else '{}' end,
      new.raw_user_meta_data ->> 'document_name',
      'Menunggu Verifikasi',
      current_date
    ) on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_tobaguide on auth.users;
create trigger on_auth_user_created_tobaguide
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

-- Keep profile email/phone/name in sync if Auth account email changes.
create or replace function public.sync_auth_user_to_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set email = coalesce(new.email, email),
      phone = coalesce(new.phone, phone),
      updated_at = now()
  where id = new.id;
  update public.guide_profiles
  set email = coalesce(new.email, email),
      phone = coalesce(new.phone, phone),
      updated_at = now()
  where user_id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated_tobaguide on auth.users;
create trigger on_auth_user_updated_tobaguide
after update of email, phone on auth.users
for each row execute procedure public.sync_auth_user_to_profile();

-- ---------- SAFEGUARDS ----------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id and (
    new.role is distinct from old.role or new.email is distinct from old.email
  ) then
    raise exception 'Role dan email login tidak dapat diubah langsung di profil. Gunakan proses Admin/Auth.';
  end if;
  if auth.uid() is not null and new.id is distinct from old.id then
    raise exception 'ID profil tidak dapat diubah.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute procedure public.protect_profile_role();

create or replace function public.protect_guide_moderation_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('app.system_update', true) = 'on' then
    return new;
  end if;
  if auth.uid() is not null and public.current_app_role() <> 'admin'::public.app_role then
    if new.user_id is distinct from old.user_id
      or new.verification_status is distinct from old.verification_status
      or new.rejection_reason is distinct from old.rejection_reason
      or new.rating is distinct from old.rating
      or new.review_count is distinct from old.review_count
      or new.completed_trips is distinct from old.completed_trips then
      raise exception 'Status verifikasi dan statistik Guide hanya dapat diubah sistem/Admin.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_guide_moderation_fields_trigger on public.guide_profiles;
create trigger protect_guide_moderation_fields_trigger
before update on public.guide_profiles
for each row execute procedure public.protect_guide_moderation_fields();

-- ---------- BOOKING RPCs: perubahan status dilakukan server-side ----------
create or replace function public.create_booking(
  p_package_id text,
  p_travel_date date,
  p_participants integer,
  p_notes text default '',
  p_tourist_name text default null,
  p_tourist_phone text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_package public.tour_packages%rowtype;
  v_guide_status public.guide_verification_status;
  v_booking public.bookings%rowtype;
  v_id text;
  v_code text;
begin
  if auth.uid() is null or public.current_app_role() <> 'wisatawan'::public.app_role then
    raise exception 'Hanya akun Wisatawan yang dapat membuat pemesanan.';
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  select * into v_package from public.tour_packages where id = p_package_id;
  if not found then raise exception 'Paket wisata tidak ditemukan.'; end if;
  select verification_status into v_guide_status from public.guide_profiles where id = v_package.guide_id;
  if v_guide_status is distinct from 'Terverifikasi'::public.guide_verification_status then
    raise exception 'Guide untuk paket ini belum terverifikasi.';
  end if;
  if p_travel_date < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal perjalanan tidak boleh di masa lalu.';
  end if;
  if p_participants < 1 or p_participants > v_package.max_participants then
    raise exception 'Jumlah peserta melebihi kapasitas paket.';
  end if;

  v_id := 'bkg-' || gen_random_uuid()::text;
  v_code := '#TG-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.bookings (
    id, code, tourist_id, tourist_name, tourist_phone, tourist_email,
    guide_id, package_id, package_title, location, travel_date, start_time,
    participants, notes, package_price, service_fee, total_amount, status
  ) values (
    v_id, v_code, auth.uid(),
    coalesce(nullif(trim(p_tourist_name), ''), v_profile.full_name),
    coalesce(nullif(trim(p_tourist_phone), ''), v_profile.phone),
    v_profile.email, v_package.guide_id, v_package.id, v_package.title,
    v_package.location, p_travel_date, v_package.start_time,
    p_participants, coalesce(trim(p_notes), ''), v_package.price, 5000,
    v_package.price + 5000, 'Menunggu Konfirmasi Guide'
  ) returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.guide_respond_to_booking(
  p_booking_id text,
  p_accept boolean,
  p_reason text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare v_booking public.bookings%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'guide'::public.app_role then
    raise exception 'Hanya akun Guide yang dapat merespons pemesanan.';
  end if;
  select b.* into v_booking
  from public.bookings b
  join public.guide_profiles g on g.id = b.guide_id
  where b.id = p_booking_id and g.user_id = auth.uid()
  for update of b;
  if not found then raise exception 'Pemesanan tidak ditemukan atau bukan milik Guide ini.'; end if;
  if v_booking.status <> 'Menunggu Konfirmasi Guide' then raise exception 'Status pemesanan tidak dapat diubah pada tahap ini.'; end if;
  if not p_accept and length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Alasan penolakan minimal 5 karakter.';
  end if;
  update public.bookings set
    status = case when p_accept then 'Diterima · Siap Dibayar'::public.booking_status else 'Ditolak · Tidak Ditagih'::public.booking_status end,
    rejection_reason = case when p_accept then null else trim(p_reason) end,
    updated_at = now()
  where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.submit_booking_payment(
  p_booking_id text,
  p_method public.payment_method,
  p_file_name text,
  p_storage_path text,
  p_sender_name text default null
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_payment public.payments%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'wisatawan'::public.app_role then
    raise exception 'Hanya akun Wisatawan yang dapat mengirim bukti pembayaran.';
  end if;
  select * into v_booking from public.bookings
  where id = p_booking_id and tourist_id = auth.uid() for update;
  if not found then raise exception 'Pemesanan tidak ditemukan.'; end if;
  if v_booking.status not in ('Diterima · Siap Dibayar', 'Perlu Revisi') then
    raise exception 'Pemesanan belum dapat menerima bukti pembayaran.';
  end if;
  if coalesce(trim(p_file_name), '') = '' or coalesce(trim(p_storage_path), '') = '' then
    raise exception 'File bukti pembayaran belum tersedia.';
  end if;
  insert into public.payments (booking_id, method, file_name, storage_path, sender_name)
  values (p_booking_id, p_method, p_file_name, p_storage_path, coalesce(nullif(trim(p_sender_name), ''), v_booking.tourist_name))
  returning * into v_payment;
  update public.bookings set status = 'Menunggu Verifikasi Admin', revision_note = null, updated_at = now()
  where id = p_booking_id;
  return v_payment;
end;
$$;

create or replace function public.admin_review_booking_payment(
  p_booking_id text,
  p_approve boolean,
  p_note text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_payment public.payments%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'admin'::public.app_role then
    raise exception 'Hanya Admin yang dapat memverifikasi pembayaran.';
  end if;
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Pemesanan tidak ditemukan.'; end if;
  if v_booking.status <> 'Menunggu Verifikasi Admin' then raise exception 'Pemesanan tidak sedang menunggu verifikasi.'; end if;
  select * into v_payment from public.payments
  where booking_id = p_booking_id and status = 'Menunggu Verifikasi Admin'
  order by uploaded_at desc limit 1 for update;
  if not found then raise exception 'Bukti pembayaran yang menunggu verifikasi tidak ditemukan.'; end if;
  if not p_approve and length(trim(coalesce(p_note, ''))) < 5 then
    raise exception 'Catatan revisi minimal 5 karakter.';
  end if;

  update public.payments set
    status = case when p_approve then 'Terverifikasi' else 'Perlu Revisi' end,
    admin_note = case when p_approve then null else trim(p_note) end,
    reviewed_by = auth.uid(), reviewed_at = now()
  where id = v_payment.id;

  update public.bookings set
    status = case when p_approve then 'Tiket Aktif · Lunas'::public.booking_status else 'Perlu Revisi'::public.booking_status end,
    revision_note = case when p_approve then null else trim(p_note) end,
    ticket_qr_token = case when p_approve then 'TG-QR-' || replace(code, '#', '') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4)) else ticket_qr_token end,
    updated_at = now()
  where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.cancel_booking(
  p_booking_id text,
  p_reason text default 'Dibatalkan oleh wisatawan'
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare v_booking public.bookings%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'wisatawan'::public.app_role then
    raise exception 'Hanya pemilik akun Wisatawan yang dapat membatalkan pemesanan.';
  end if;
  select * into v_booking from public.bookings where id = p_booking_id and tourist_id = auth.uid() for update;
  if not found then raise exception 'Pemesanan tidak ditemukan.'; end if;
  if v_booking.status not in ('Menunggu Konfirmasi Guide', 'Diterima · Siap Dibayar', 'Menunggu Verifikasi Admin', 'Perlu Revisi') then
    raise exception 'Pemesanan ini tidak dapat dibatalkan.';
  end if;
  update public.bookings set status = 'Dibatalkan', cancellation_reason = coalesce(nullif(trim(p_reason), ''), 'Dibatalkan oleh wisatawan'), updated_at = now()
  where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.complete_booking_trip(p_booking_id text)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare v_booking public.bookings%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'guide'::public.app_role then
    raise exception 'Hanya Guide yang dapat menyelesaikan perjalanan.';
  end if;
  select b.* into v_booking
  from public.bookings b join public.guide_profiles g on g.id = b.guide_id
  where b.id = p_booking_id and g.user_id = auth.uid()
  for update of b;
  if not found then raise exception 'Pemesanan tidak ditemukan atau bukan milik Guide ini.'; end if;
  if v_booking.status <> 'Tiket Aktif · Lunas' then raise exception 'Hanya tiket aktif dan lunas yang dapat diselesaikan.'; end if;
  update public.bookings set status = 'Selesai', updated_at = now() where id = p_booking_id returning * into v_booking;
  perform set_config('app.system_update', 'on', true);
  update public.guide_profiles set completed_trips = completed_trips + 1 where id = v_booking.guide_id;
  perform set_config('app.system_update', 'off', true);
  return v_booking;
end;
$$;

create or replace function public.submit_booking_review(
  p_booking_id text,
  p_rating integer,
  p_comment text
)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_review public.reviews%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'wisatawan'::public.app_role then
    raise exception 'Hanya Wisatawan yang dapat memberikan ulasan.';
  end if;
  if p_rating < 1 or p_rating > 5 then raise exception 'Rating harus antara 1 sampai 5.'; end if;
  select * into v_booking from public.bookings where id = p_booking_id and tourist_id = auth.uid() for update;
  if not found then raise exception 'Pemesanan tidak ditemukan.'; end if;
  if v_booking.status <> 'Selesai' then raise exception 'Ulasan hanya bisa diberikan setelah perjalanan selesai.'; end if;
  insert into public.reviews (booking_id, guide_id, package_id, package_title, tourist_id, tourist_name, rating, comment)
  values (v_booking.id, v_booking.guide_id, v_booking.package_id, v_booking.package_title, auth.uid(), v_booking.tourist_name, p_rating, trim(coalesce(p_comment, '')))
  returning * into v_review;
  return v_review;
end;
$$;

create or replace function public.admin_set_guide_verification(
  p_guide_id text,
  p_approve boolean,
  p_reason text default null
)
returns public.guide_profiles
language plpgsql
security definer
set search_path = public
as $$
declare v_guide public.guide_profiles%rowtype;
begin
  if auth.uid() is null or public.current_app_role() <> 'admin'::public.app_role then
    raise exception 'Hanya Admin yang dapat memverifikasi pendaftaran Guide.';
  end if;
  if not p_approve and length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Alasan penolakan minimal 5 karakter.';
  end if;
  update public.guide_profiles set
    verification_status = case when p_approve then 'Terverifikasi'::public.guide_verification_status else 'Ditolak'::public.guide_verification_status end,
    rejection_reason = case when p_approve then null else trim(p_reason) end,
    updated_at = now()
  where id = p_guide_id returning * into v_guide;
  if not found then raise exception 'Profil Guide tidak ditemukan.'; end if;
  return v_guide;
end;
$$;

-- Update rating aggregates whenever a new review is saved.
create or replace function public.refresh_guide_rating_after_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_guide_id text;
begin
  v_guide_id := new.guide_id;
  perform set_config('app.system_update', 'on', true);
  update public.guide_profiles gp set
    rating = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.guide_id = v_guide_id), 0),
    review_count = (select count(*)::integer from public.reviews r where r.guide_id = v_guide_id),
    updated_at = now()
  where gp.id = v_guide_id;
  perform set_config('app.system_update', 'off', true);
  return new;
end;
$$;

drop trigger if exists refresh_guide_rating_trigger on public.reviews;
create trigger refresh_guide_rating_trigger
after insert on public.reviews
for each row execute procedure public.refresh_guide_rating_after_review();

-- ---------- UPDATED_AT TRIGGERS ----------
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'profiles_updated_at_trigger') then
    create trigger profiles_updated_at_trigger before update on public.profiles for each row execute procedure public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'guide_profiles_updated_at_trigger') then
    create trigger guide_profiles_updated_at_trigger before update on public.guide_profiles for each row execute procedure public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'tour_packages_updated_at_trigger') then
    create trigger tour_packages_updated_at_trigger before update on public.tour_packages for each row execute procedure public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'bookings_updated_at_trigger') then
    create trigger bookings_updated_at_trigger before update on public.bookings for each row execute procedure public.set_updated_at();
  end if;
end $$;

-- ---------- ROW LEVEL SECURITY ----------
alter table public.profiles enable row level security;
alter table public.guide_profiles enable row level security;
alter table public.tour_packages enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;

-- Profiles: only owner and Admin can read. Owner may update their own non-role fields.
drop policy if exists profiles_read_own_or_admin on public.profiles;
create policy profiles_read_own_or_admin on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

-- Guide profiles: verified guides are public; applicants and Admin see their own/all records.
drop policy if exists guide_profiles_public_read on public.guide_profiles;
create policy guide_profiles_public_read on public.guide_profiles
for select to anon, authenticated
using (verification_status = 'Terverifikasi' or user_id = auth.uid() or public.is_admin());

drop policy if exists guide_profiles_owner_update on public.guide_profiles;
create policy guide_profiles_owner_update on public.guide_profiles
for update to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

-- Packages: public only when their Guide is verified; owner and Admin can see/manage drafts.
drop policy if exists tour_packages_public_read on public.tour_packages;
create policy tour_packages_public_read on public.tour_packages
for select to anon, authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.guide_profiles gp
    where gp.id = guide_id
      and (gp.verification_status = 'Terverifikasi' or gp.user_id = auth.uid())
  )
);

drop policy if exists tour_packages_owner_insert on public.tour_packages;
create policy tour_packages_owner_insert on public.tour_packages
for insert to authenticated
with check (
  exists (select 1 from public.guide_profiles gp where gp.id = guide_id and gp.user_id = auth.uid())
  and public.current_app_role() = 'guide'::public.app_role
);

drop policy if exists tour_packages_owner_update on public.tour_packages;
create policy tour_packages_owner_update on public.tour_packages
for update to authenticated
using (public.is_admin() or exists (select 1 from public.guide_profiles gp where gp.id = guide_id and gp.user_id = auth.uid()))
with check (public.is_admin() or exists (select 1 from public.guide_profiles gp where gp.id = guide_id and gp.user_id = auth.uid()));

drop policy if exists tour_packages_owner_delete on public.tour_packages;
create policy tour_packages_owner_delete on public.tour_packages
for delete to authenticated
using (public.is_admin() or exists (select 1 from public.guide_profiles gp where gp.id = guide_id and gp.user_id = auth.uid()));

-- Bookings: all parties can read only bookings they are involved in; all changes go through RPCs.
drop policy if exists bookings_participant_read on public.bookings;
create policy bookings_participant_read on public.bookings
for select to authenticated
using (
  tourist_id = auth.uid()
  or public.is_admin()
  or exists (select 1 from public.guide_profiles gp where gp.id = guide_id and gp.user_id = auth.uid())
);

-- Payments: only booking participants and Admin can read evidence/verification records.
drop policy if exists payments_participant_read on public.payments;
create policy payments_participant_read on public.payments
for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.bookings b
    left join public.guide_profiles gp on gp.id = b.guide_id
    where b.id = booking_id
      and (b.tourist_id = auth.uid() or gp.user_id = auth.uid())
  )
);

-- Reviews are public for display on Guide profiles. Inserts are made using submit_booking_review().
drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
for select to anon, authenticated
using (true);

-- Explicit table privileges. No direct INSERT/UPDATE/DELETE on bookings/payments/reviews.
grant select, update on public.profiles to authenticated;
grant select, update on public.guide_profiles to authenticated;
grant select on public.guide_profiles to anon;
grant select on public.tour_packages to anon, authenticated;
grant insert, update, delete on public.tour_packages to authenticated;
grant select on public.bookings to authenticated;
grant select on public.payments to authenticated;
grant select on public.reviews to anon, authenticated;

-- RPC access for signed-in users. Each function checks the caller's role and ownership.
revoke all on function public.create_booking(text, date, integer, text, text, text) from public;
revoke all on function public.guide_respond_to_booking(text, boolean, text) from public;
revoke all on function public.submit_booking_payment(text, public.payment_method, text, text, text) from public;
revoke all on function public.admin_review_booking_payment(text, boolean, text) from public;
revoke all on function public.cancel_booking(text, text) from public;
revoke all on function public.complete_booking_trip(text) from public;
revoke all on function public.submit_booking_review(text, integer, text) from public;
revoke all on function public.admin_set_guide_verification(text, boolean, text) from public;

grant execute on function public.create_booking(text, date, integer, text, text, text) to authenticated;
grant execute on function public.guide_respond_to_booking(text, boolean, text) to authenticated;
grant execute on function public.submit_booking_payment(text, public.payment_method, text, text, text) to authenticated;
grant execute on function public.admin_review_booking_payment(text, boolean, text) to authenticated;
grant execute on function public.cancel_booking(text, text) to authenticated;
grant execute on function public.complete_booking_trip(text) to authenticated;
grant execute on function public.submit_booking_review(text, integer, text) to authenticated;
grant execute on function public.admin_set_guide_verification(text, boolean, text) to authenticated;

-- ---------- STORAGE BUCKETS ----------
-- Private buckets: upload files under booking_id/user_id/filename
-- and guide_documents under user_id/filename.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('booking-proofs', 'booking-proofs', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('guide-documents', 'guide-documents', false, 10485760, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

drop policy if exists booking_proofs_upload_own on storage.objects;
create policy booking_proofs_upload_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'booking-proofs'
  and (storage.foldername(name))[2] = auth.uid()::text
  and exists (
    select 1 from public.bookings b
    where b.id = (storage.foldername(name))[1]
      and b.tourist_id = auth.uid()
      and b.status in ('Diterima · Siap Dibayar', 'Perlu Revisi')
  )
);

drop policy if exists booking_proofs_read_participants on storage.objects;
create policy booking_proofs_read_participants on storage.objects
for select to authenticated
using (
  bucket_id = 'booking-proofs'
  and exists (
    select 1 from public.bookings b
    left join public.guide_profiles gp on gp.id = b.guide_id
    where b.id = (storage.foldername(name))[1]
      and (b.tourist_id = auth.uid() or gp.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists guide_documents_upload_own on storage.objects;
create policy guide_documents_upload_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'guide-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.current_app_role() = 'guide'::public.app_role
);

drop policy if exists guide_documents_read_owner_admin on storage.objects;
create policy guide_documents_read_owner_admin on storage.objects
for select to authenticated
using (
  bucket_id = 'guide-documents'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

-- ---------- ADMIN SETUP NOTE ----------
-- 1) Buat akun Admin melalui Supabase Authentication (jangan lewat metadata role=admin).
-- 2) Setelah user muncul di Authentication > Users, jalankan SQL berikut
--    dengan email Admin yang benar melalui SQL Editor:
-- update public.profiles set role = 'admin' where lower(email) = lower('admin@tobaguide.id');
-- 3) Verifikasi hasil:
-- select full_name, email, role from public.profiles where lower(email) = lower('admin@tobaguide.id');

-- END OF TOBAGUIDE V1 SCHEMA
