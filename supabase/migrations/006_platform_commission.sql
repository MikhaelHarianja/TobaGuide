-- TobaGuide business model: package price per group, Rp5,000 service fee,
-- and 10% platform commission retained from the guide's package share.
-- Tourist checkout remains package price + service fee; commission is not an extra tourist charge.

begin;

alter table public.bookings
  add column if not exists commission_amount numeric(14,2) not null default 0
    check (commission_amount >= 0),
  add column if not exists guide_payout_amount numeric(14,2) not null default 0
    check (guide_payout_amount >= 0);

-- Backfill historic bookings using the agreed 10% commission policy.
update public.bookings
set commission_amount = round(package_price * 0.10, 2),
    guide_payout_amount = package_price - round(package_price * 0.10, 2)
where commission_amount = 0 and guide_payout_amount = 0;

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
  v_commission numeric(14,2);
  v_guide_payout numeric(14,2);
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

  v_commission := round(v_package.price * 0.10, 2);
  v_guide_payout := v_package.price - v_commission;
  v_id := 'bkg-' || gen_random_uuid()::text;
  v_code := '#TG-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.bookings (
    id, code, tourist_id, tourist_name, tourist_phone, tourist_email,
    guide_id, package_id, package_title, location, travel_date, start_time,
    participants, notes, package_price, service_fee, commission_amount,
    guide_payout_amount, total_amount, status
  ) values (
    v_id, v_code, auth.uid(),
    coalesce(nullif(trim(p_tourist_name), ''), v_profile.full_name),
    coalesce(nullif(trim(p_tourist_phone), ''), v_profile.phone),
    v_profile.email, v_package.guide_id, v_package.id, v_package.title,
    v_package.location, p_travel_date, v_package.start_time,
    p_participants, coalesce(trim(p_notes), ''), v_package.price, 5000,
    v_commission, v_guide_payout, v_package.price + 5000,
    'Menunggu Konfirmasi Guide'
  ) returning * into v_booking;

  return v_booking;
end;
$$;

revoke all on function public.create_booking(text, date, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.create_booking(text, date, integer, text, text, text) to authenticated;

comment on column public.bookings.package_price is 'Gross package price per group; not multiplied by participant count.';
comment on column public.bookings.commission_amount is '10% platform commission retained from the guide package share.';
comment on column public.bookings.guide_payout_amount is 'Guide payout after platform commission.';
comment on column public.bookings.service_fee is 'Fixed tourist-facing platform service fee; Rp5,000.';

commit;
