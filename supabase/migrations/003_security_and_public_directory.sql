-- TOBAGUIDE V3 - API permissions, public guide directory, demo booking guard
-- Run once AFTER 002_demo_catalog.sql in an existing project that already has V1.
-- This migration intentionally limits direct table access and exposes a safe public view.

begin;

-- 1) Guide contact information and internal fields must not be exposed by selecting
--    the base table. Public pages use the restricted view below instead.
drop policy if exists guide_profiles_public_read on public.guide_profiles;
drop policy if exists guide_profiles_owner_admin_read on public.guide_profiles;
create policy guide_profiles_owner_admin_read on public.guide_profiles
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

create or replace view public.public_guide_directory
with (security_barrier = true)
as
select
  id,
  name,
  phone,
  location,
  area_label,
  bio,
  certification,
  experience_years,
  specialties,
  languages,
  rating,
  review_count,
  completed_trips,
  verification_status,
  is_demo,
  unavailable_dates,
  joined_at,
  created_at,
  (user_id is not null and not is_demo and verification_status = 'Terverifikasi') as is_bookable
from public.guide_profiles
where verification_status = 'Terverifikasi';

comment on view public.public_guide_directory is
  'Public guide listing. Exposes the guide business contact phone and availability dates; hides email, auth user ID, and document filename.';

-- 2) Packages can be read publicly only when their guide appears in the verified
--    public directory. Signed-in owners can also see their own draft packages.
drop policy if exists tour_packages_public_read on public.tour_packages;
drop policy if exists tour_packages_read_anon on public.tour_packages;
drop policy if exists tour_packages_read_authenticated on public.tour_packages;
create policy tour_packages_read_anon on public.tour_packages
for select to anon
using (exists (
  select 1 from public.public_guide_directory d where d.id = guide_id
));
create policy tour_packages_read_authenticated on public.tour_packages
for select to authenticated
using (
  public.is_admin()
  or exists (select 1 from public.public_guide_directory d where d.id = guide_id)
  or exists (select 1 from public.guide_profiles gp where gp.id = guide_id and gp.user_id = auth.uid())
);

-- 3) Remove any broad/default grants that may otherwise bypass the intended
--    RLS + RPC design. Re-grant only what the frontend actually needs.
revoke all on table
  public.profiles,
  public.guide_profiles,
  public.tour_packages,
  public.bookings,
  public.payments,
  public.reviews
from public, anon, authenticated;

revoke all on table public.public_guide_directory from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone, city) on public.profiles to authenticated;

grant select on public.guide_profiles to authenticated;
grant update (name, phone, area_label, bio, certification, specialties, languages, unavailable_dates, document_name)
  on public.guide_profiles to authenticated;
grant select on public.public_guide_directory to anon, authenticated;

grant select on public.tour_packages to anon, authenticated;
grant insert, update, delete on public.tour_packages to authenticated;

grant select on public.bookings to authenticated;
grant select on public.payments to authenticated;
grant select on public.reviews to anon, authenticated;

-- 4) Ensure security-definer business functions are callable only by authenticated
--    users. Each RPC performs its own role, ownership, and status checks.
revoke all on function public.create_booking(text, date, integer, text, text, text) from public, anon, authenticated;
revoke all on function public.guide_respond_to_booking(text, boolean, text) from public, anon, authenticated;
revoke all on function public.submit_booking_payment(text, public.payment_method, text, text, text) from public, anon, authenticated;
revoke all on function public.admin_review_booking_payment(text, boolean, text) from public, anon, authenticated;
revoke all on function public.cancel_booking(text, text) from public, anon, authenticated;
revoke all on function public.complete_booking_trip(text) from public, anon, authenticated;
revoke all on function public.submit_booking_review(text, integer, text) from public, anon, authenticated;
revoke all on function public.admin_set_guide_verification(text, boolean, text) from public, anon, authenticated;

grant execute on function public.create_booking(text, date, integer, text, text, text) to authenticated;
grant execute on function public.guide_respond_to_booking(text, boolean, text) to authenticated;
grant execute on function public.submit_booking_payment(text, public.payment_method, text, text, text) to authenticated;
grant execute on function public.admin_review_booking_payment(text, boolean, text) to authenticated;
grant execute on function public.cancel_booking(text, text) to authenticated;
grant execute on function public.complete_booking_trip(text) to authenticated;
grant execute on function public.submit_booking_review(text, integer, text) to authenticated;
grant execute on function public.admin_set_guide_verification(text, boolean, text) to authenticated;

-- RLS policies call these helpers for both anon and authenticated requests.
revoke all on function public.current_app_role() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- 5) Database-level booking guard: demo catalogue guides have no Auth account and
--    must never receive real bookings, even if someone bypasses the UI.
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
  v_guide public.guide_profiles%rowtype;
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

  select * into v_guide from public.guide_profiles where id = v_package.guide_id;
  if not found then raise exception 'Profil Guide tidak ditemukan.'; end if;
  if v_guide.user_id is null or v_guide.is_demo then
    raise exception 'Paket katalog demonstrasi tidak dapat dipesan. Pilih paket dari Guide yang sudah mendaftar.';
  end if;
  if v_guide.verification_status <> 'Terverifikasi'::public.guide_verification_status then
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

-- Re-apply execute grants after replacing the function.
revoke all on function public.create_booking(text, date, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.create_booking(text, date, integer, text, text, text) to authenticated;

commit;
