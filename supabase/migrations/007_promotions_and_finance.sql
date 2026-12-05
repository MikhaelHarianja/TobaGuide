-- TOBAGUIDE V7: welcome promo, early-bird promo, admin campaigns, and finance reporting.
-- Requires V1-V3, privacy migration 005, and platform commission migration 006.
-- Prices remain per group. Tourist total = package price - discount + Rp5,000 service fee.
-- The 10% commission is retained from the package price; it is NOT an extra tourist charge.

begin;

-- 1) Immutable pricing/promo snapshots and payment date on each booking.
alter table public.bookings
  add column if not exists discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  add column if not exists discount_type text check (discount_type in ('welcome', 'early_bird', 'campaign') or discount_type is null),
  add column if not exists discount_code text,
  add column if not exists promo_campaign_id uuid,
  add column if not exists paid_at timestamptz;

-- For legacy paid bookings use updated_at as the best available historical proxy.
update public.bookings
set paid_at = coalesce(paid_at, updated_at)
where paid_at is null
  and status in ('Tiket Aktif · Lunas'::public.booking_status, 'Selesai'::public.booking_status);

-- 2) Admin-managed campaign codes. Campaign discounts are funded by TobaGuide.
create table if not exists public.promo_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  code text not null unique,
  description text not null default '',
  discount_percent numeric(5,2) not null check (discount_percent between 3 and 5),
  maximum_discount numeric(14,2) not null default 25000 check (maximum_discount > 0 and maximum_discount <= 25000),
  minimum_package_price numeric(14,2) not null default 300000 check (minimum_package_price >= 300000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  usage_limit integer not null default 100 check (usage_limit > 0),
  usage_count integer not null default 0 check (usage_count >= 0),
  package_ids text[] not null default '{}',
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_campaign_code_format check (code = upper(code) and code ~ '^[A-Z0-9_-]{4,24}$'),
  constraint promo_campaign_dates check (ends_at > starts_at)
);

create index if not exists promo_campaigns_active_dates_idx
  on public.promo_campaigns(is_active, starts_at, ends_at);

drop trigger if exists promo_campaigns_updated_at_trigger on public.promo_campaigns;
create trigger promo_campaigns_updated_at_trigger
before update on public.promo_campaigns
for each row execute function public.set_updated_at();

create table if not exists public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  booking_id text not null unique references public.bookings(id) on delete restrict,
  tourist_id uuid not null references public.profiles(id) on delete restrict,
  promo_type text not null check (promo_type in ('welcome', 'early_bird', 'campaign')),
  campaign_id uuid references public.promo_campaigns(id) on delete restrict,
  discount_amount numeric(14,2) not null check (discount_amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists promo_redemptions_tourist_idx
  on public.promo_redemptions(tourist_id, created_at desc);
create unique index if not exists promo_welcome_once_per_tourist_idx
  on public.promo_redemptions(tourist_id) where promo_type = 'welcome';
create unique index if not exists promo_campaign_once_per_tourist_idx
  on public.promo_redemptions(tourist_id, campaign_id)
  where promo_type = 'campaign' and campaign_id is not null;

alter table public.bookings
  drop constraint if exists bookings_promo_campaign_fk;
alter table public.bookings
  add constraint bookings_promo_campaign_fk
  foreign key (promo_campaign_id) references public.promo_campaigns(id) on delete restrict;

-- Only Admin can read/manage campaign definitions. Redemption rows are server-only.
alter table public.promo_campaigns enable row level security;
alter table public.promo_redemptions enable row level security;
drop policy if exists promo_campaigns_admin_all on public.promo_campaigns;
create policy promo_campaigns_admin_all on public.promo_campaigns
for all to authenticated
using (public.is_admin())
with check (public.is_admin());
revoke all on table public.promo_campaigns, public.promo_redemptions from public, anon, authenticated;
grant select, insert, update on public.promo_campaigns to authenticated;

-- 3) Paid timestamp is assigned by the database only when Admin confirms payment.
create or replace function public.set_booking_paid_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'Tiket Aktif · Lunas'::public.booking_status
     and old.status is distinct from new.status then
    new.paid_at := coalesce(new.paid_at, now());
  end if;
  return new;
end;
$$;
revoke all on function public.set_booking_paid_at() from public, anon, authenticated;
drop trigger if exists bookings_set_paid_at on public.bookings;
create trigger bookings_set_paid_at
before update of status on public.bookings
for each row execute function public.set_booking_paid_at();

-- 4) Price quote. This is the authoritative eligibility and discount calculation.
-- If a campaign code is entered, it is evaluated alone. Without a code, the best
-- eligible automatic offer (welcome OR early bird) is selected. Offers never stack.
create or replace function public.quote_booking_promo(
  p_package_id text,
  p_travel_date date,
  p_promo_code text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_package public.tour_packages%rowtype;
  v_guide public.guide_profiles%rowtype;
  v_campaign public.promo_campaigns%rowtype;
  v_package_price numeric(14,2);
  v_service_fee numeric(14,2) := 5000;
  v_commission numeric(14,2);
  v_guide_payout numeric(14,2);
  v_discount numeric(14,2) := 0;
  v_safe_discount numeric(14,2);
  v_total numeric(14,2);
  v_platform_contribution numeric(14,2);
  v_discount_type text := null;
  v_discount_code text := null;
  v_discount_title text := null;
  v_discount_description text := null;
  v_days_until_trip integer;
  v_candidate numeric(14,2);
begin
  if auth.uid() is null or public.current_app_role() is distinct from 'wisatawan'::public.app_role then
    raise exception 'Masuk sebagai Wisatawan untuk melihat promo yang tersedia.';
  end if;
  if p_travel_date is null or p_travel_date < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Pilih tanggal perjalanan yang valid.';
  end if;

  select * into v_package from public.tour_packages where id = p_package_id;
  if not found then raise exception 'Paket wisata tidak ditemukan.'; end if;
  select * into v_guide from public.guide_profiles where id = v_package.guide_id;
  if not found or v_guide.user_id is null or coalesce(v_guide.is_demo, false)
     or v_guide.verification_status is distinct from 'Terverifikasi'::public.guide_verification_status then
    raise exception 'Paket ini belum tersedia untuk pemesanan online.';
  end if;

  v_package_price := round(v_package.price, 2);
  v_commission := round(v_package_price * 0.10, 2);
  v_guide_payout := v_package_price - v_commission;
  -- Keep at least Rp10,000 gross platform contribution after funding promo.
  -- Payment-provider and operating costs are not included in this floor.
  v_safe_discount := greatest(0, v_commission + v_service_fee - 10000);
  v_days_until_trip := p_travel_date - (now() at time zone 'Asia/Jakarta')::date;

  if nullif(trim(coalesce(p_promo_code, '')), '') is not null then
    select * into v_campaign
    from public.promo_campaigns
    where code = upper(trim(p_promo_code))
      and is_active = true
      and starts_at <= now()
      and ends_at > now();
    if not found then
      raise exception 'Kode promo tidak ditemukan, belum aktif, atau sudah berakhir.';
    end if;
    if v_campaign.usage_count >= v_campaign.usage_limit then
      raise exception 'Kuota promo sudah habis.';
    end if;
    if v_package_price < v_campaign.minimum_package_price then
      raise exception 'Promo ini berlaku untuk paket minimal Rp %.', to_char(v_campaign.minimum_package_price, 'FM999G999G999G990');
    end if;
    if cardinality(v_campaign.package_ids) > 0 and not (p_package_id = any(v_campaign.package_ids)) then
      raise exception 'Kode promo tidak berlaku untuk paket ini.';
    end if;
    if exists (
      select 1 from public.promo_redemptions r
      where r.tourist_id = auth.uid() and r.promo_type = 'campaign' and r.campaign_id = v_campaign.id
    ) then
      raise exception 'Kode promo ini sudah pernah digunakan oleh akun Anda.';
    end if;
    v_candidate := round(v_package_price * v_campaign.discount_percent / 100, 2);
    v_discount := least(v_candidate, v_campaign.maximum_discount, v_safe_discount, v_package_price);
    v_discount_type := 'campaign';
    v_discount_code := v_campaign.code;
    v_discount_title := v_campaign.title;
    v_discount_description := v_campaign.description;
  else
    -- Welcome offer: one successful first booking per customer, one redemption reserved per account.
    if v_package_price >= 300000
       and not exists (
         select 1 from public.bookings b
         where b.tourist_id = auth.uid()
           and (b.paid_at is not null or b.status in ('Tiket Aktif · Lunas'::public.booking_status, 'Selesai'::public.booking_status))
       )
       and not exists (
         select 1 from public.promo_redemptions r
         where r.tourist_id = auth.uid() and r.promo_type = 'welcome'
       ) then
      v_candidate := round(v_package_price * 0.05, 2);
      v_discount := least(v_candidate, 25000, v_safe_discount, v_package_price);
      v_discount_type := 'welcome';
      v_discount_code := null;
      v_discount_title := 'Diskon Pengguna Baru';
      v_discount_description := 'Selamat datang di TobaGuide! Hemat 5% untuk pemesanan pertamamu, hingga Rp25.000.';
    end if;

    -- Early bird: automatic when the selected trip is at least 14 days away.
    if v_package_price >= 300000 and v_days_until_trip >= 14 then
      v_candidate := least(round(v_package_price * 0.03, 2), 30000, v_safe_discount, v_package_price);
      if v_candidate > v_discount then
        v_discount := v_candidate;
        v_discount_type := 'early_bird';
        v_discount_code := null;
        v_discount_title := 'Promo Early Bird';
        v_discount_description := 'Rencanakan perjalanan lebih awal dan hemat 3% untuk tanggal yang dipilih.';
      end if;
    end if;
  end if;

  v_platform_contribution := v_commission + v_service_fee - v_discount;
  if v_platform_contribution < 10000 then
    raise exception 'Promo tidak dapat diterapkan karena melewati batas biaya promosi.';
  end if;
  v_total := v_package_price - v_discount + v_service_fee;

  return jsonb_build_object(
    'package_price', v_package_price,
    'service_fee', v_service_fee,
    'commission_amount', v_commission,
    'guide_payout_amount', v_guide_payout,
    'discount_amount', v_discount,
    'discount_type', v_discount_type,
    'discount_code', v_discount_code,
    'discount_title', v_discount_title,
    'discount_description', v_discount_description,
    'total_amount', v_total,
    'platform_contribution', v_platform_contribution,
    'message', case
      when v_discount_type = 'welcome' then 'Promo pengguna baru berhasil diterapkan.'
      when v_discount_type = 'early_bird' then 'Promo Early Bird berhasil diterapkan.'
      when v_discount_type = 'campaign' then 'Kode promo berhasil diterapkan.'
      else 'Belum ada promo yang memenuhi syarat. Harga normal tetap berlaku.'
    end
  );
end;
$$;

-- 5) Booking creation with promo. Campaign rows are locked to prevent overspending quota.
create or replace function public.create_booking_with_promo(
  p_package_id text,
  p_travel_date date,
  p_participants integer,
  p_notes text default '',
  p_tourist_name text default null,
  p_tourist_phone text default null,
  p_promo_code text default null,
  p_apply_automatic_promo boolean default true
)
returns public.bookings
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_profile public.profiles%rowtype;
  v_package public.tour_packages%rowtype;
  v_guide public.guide_profiles%rowtype;
  v_campaign public.promo_campaigns%rowtype;
  v_booking public.bookings%rowtype;
  v_quote jsonb;
  v_campaign_id uuid := null;
  v_promo_type text;
  v_promo_code text;
  v_discount numeric(14,2);
  v_id text;
  v_code text;
begin
  if auth.uid() is null or public.current_app_role() is distinct from 'wisatawan'::public.app_role then
    raise exception 'Hanya akun Wisatawan yang dapat membuat pemesanan.';
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  if not found then raise exception 'Profil Wisatawan tidak ditemukan.'; end if;
  select * into v_package from public.tour_packages where id = p_package_id for share;
  if not found then raise exception 'Paket wisata tidak ditemukan.'; end if;
  select * into v_guide from public.guide_profiles where id = v_package.guide_id;
  if not found or v_guide.user_id is null or coalesce(v_guide.is_demo, false)
     or v_guide.verification_status is distinct from 'Terverifikasi'::public.guide_verification_status then
    raise exception 'Paket ini belum tersedia untuk pemesanan online.';
  end if;
  if p_travel_date < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal perjalanan tidak boleh di masa lalu.';
  end if;
  if p_participants < 1 or p_participants > v_package.max_participants then
    raise exception 'Jumlah peserta melebihi kapasitas paket.';
  end if;

  if nullif(trim(coalesce(p_promo_code, '')), '') is not null then
    select * into v_campaign
    from public.promo_campaigns
    where code = upper(trim(p_promo_code))
    for update;
    if not found or not v_campaign.is_active or v_campaign.starts_at > now() or v_campaign.ends_at <= now() then
      raise exception 'Kode promo tidak ditemukan, belum aktif, atau sudah berakhir.';
    end if;
    if v_campaign.usage_count >= v_campaign.usage_limit then
      raise exception 'Kuota promo baru saja habis. Silakan gunakan promo otomatis atau coba lagi.';
    end if;
    v_campaign_id := v_campaign.id;
  end if;

  if nullif(trim(coalesce(p_promo_code, '')), '') is not null or p_apply_automatic_promo then
    v_quote := public.quote_booking_promo(p_package_id, p_travel_date, p_promo_code);
  else
    -- Compatibility path for the currently deployed frontend. Until the new
    -- checkout UI is live, legacy clients continue seeing/charging normal prices.
    v_quote := jsonb_build_object(
      'package_price', round(v_package.price, 2),
      'service_fee', 5000,
      'commission_amount', round(v_package.price * 0.10, 2),
      'guide_payout_amount', round(v_package.price, 2) - round(v_package.price * 0.10, 2),
      'discount_amount', 0,
      'discount_type', null,
      'discount_code', null,
      'discount_title', null,
      'discount_description', null,
      'total_amount', round(v_package.price, 2) + 5000,
      'platform_contribution', round(v_package.price * 0.10, 2) + 5000,
      'message', 'Harga normal (frontend lama).'
    );
  end if;
  v_discount := coalesce((v_quote->>'discount_amount')::numeric, 0);
  v_promo_type := nullif(v_quote->>'discount_type', '');
  v_promo_code := nullif(v_quote->>'discount_code', '');

  v_id := 'bkg-' || gen_random_uuid()::text;
  v_code := '#TG-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.bookings (
    id, code, tourist_id, tourist_name, tourist_phone, tourist_email,
    guide_id, package_id, package_title, location, travel_date, start_time,
    participants, notes, package_price, service_fee, commission_amount,
    guide_payout_amount, discount_amount, discount_type, discount_code,
    promo_campaign_id, total_amount, status
  ) values (
    v_id, v_code, auth.uid(),
    coalesce(nullif(trim(p_tourist_name), ''), v_profile.full_name),
    coalesce(nullif(trim(p_tourist_phone), ''), v_profile.phone),
    v_profile.email, v_package.guide_id, v_package.id, v_package.title,
    v_package.location, p_travel_date, v_package.start_time,
    p_participants, coalesce(trim(p_notes), ''),
    (v_quote->>'package_price')::numeric,
    (v_quote->>'service_fee')::numeric,
    (v_quote->>'commission_amount')::numeric,
    (v_quote->>'guide_payout_amount')::numeric,
    v_discount, v_promo_type, v_promo_code, v_campaign_id,
    (v_quote->>'total_amount')::numeric,
    'Menunggu Konfirmasi Guide'::public.booking_status
  ) returning * into v_booking;

  if v_discount > 0 and v_promo_type is not null then
    begin
      insert into public.promo_redemptions (
        booking_id, tourist_id, promo_type, campaign_id, discount_amount
      ) values (v_id, auth.uid(), v_promo_type, v_campaign_id, v_discount);
    exception when unique_violation then
      if v_promo_type = 'welcome' then
        raise exception 'Promo pengguna baru sudah pernah digunakan atau sedang dipesan.';
      elsif v_promo_type = 'campaign' then
        raise exception 'Kode campaign ini sudah pernah digunakan oleh akun Anda.';
      else
        raise;
      end if;
    end;
    if v_campaign_id is not null then
      update public.promo_campaigns
      set usage_count = usage_count + 1, updated_at = now()
      where id = v_campaign_id;
    end if;
  end if;

  return v_booking;
end;
$$;

-- Keep compatibility for an older front end still calling create_booking(...).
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
set search_path = public, auth
as $$
begin
  return public.create_booking_with_promo(
    p_package_id, p_travel_date, p_participants, p_notes, p_tourist_name, p_tourist_phone, null, false
  );
end;
$$;

-- 6) Release reserved promo for requests declined/cancelled before payment.
create or replace function public.release_promo_reservation_before_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_redemption record;
begin
  if old.status in (
      'Menunggu Konfirmasi Guide'::public.booking_status,
      'Diterima · Siap Dibayar'::public.booking_status,
      'Menunggu Verifikasi Admin'::public.booking_status,
      'Perlu Revisi'::public.booking_status
    )
    and new.status in (
      'Ditolak · Tidak Ditagih'::public.booking_status,
      'Dibatalkan'::public.booking_status
    ) then
    for v_redemption in
      select id, campaign_id from public.promo_redemptions where booking_id = new.id
    loop
      delete from public.promo_redemptions where id = v_redemption.id;
      if v_redemption.campaign_id is not null then
        update public.promo_campaigns
        set usage_count = greatest(usage_count - 1, 0), updated_at = now()
        where id = v_redemption.campaign_id;
      end if;
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function public.release_promo_reservation_before_payment() from public, anon, authenticated;
drop trigger if exists bookings_release_promo_before_payment on public.bookings;
create trigger bookings_release_promo_before_payment
after update of status on public.bookings
for each row execute function public.release_promo_reservation_before_payment();

-- 7) Recommended rates for the eight original DEMO catalogue packages only.
-- Real Guide-created package prices are never overwritten by this migration.
update public.tour_packages tp
set price = case tp.id
  when 'pkg-jelajah-samosir' then 399000
  when 'pkg-sunset-tuktuk' then 329000
  when 'pkg-keliling-samosir' then 649000
  when 'pkg-parapat-tour' then 449000
  when 'pkg-balige-heritage' then 429000
  when 'pkg-ulos-kuliner' then 369000
  when 'pkg-trekking-tele' then 579000
  when 'pkg-efrata-holbung' then 549000
  else tp.price
end
from public.guide_profiles gp
where gp.id = tp.guide_id
  and gp.is_demo = true
  and tp.id in (
    'pkg-jelajah-samosir', 'pkg-sunset-tuktuk', 'pkg-keliling-samosir',
    'pkg-parapat-tour', 'pkg-balige-heritage', 'pkg-ulos-kuliner',
    'pkg-trekking-tele', 'pkg-efrata-holbung'
  );

-- 8) RPC permissions.
revoke all on function public.quote_booking_promo(text, date, text) from public, anon, authenticated;
revoke all on function public.create_booking_with_promo(text, date, integer, text, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.create_booking(text, date, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.quote_booking_promo(text, date, text) to authenticated;
grant execute on function public.create_booking_with_promo(text, date, integer, text, text, text, text, boolean) to authenticated;
grant execute on function public.create_booking(text, date, integer, text, text, text) to authenticated;

comment on column public.bookings.discount_amount is 'Direct promotion funded by TobaGuide; it does not reduce the Guide payout snapshot.';
comment on column public.bookings.paid_at is 'Timestamp assigned by the database when Admin confirms payment.';
comment on table public.promo_campaigns is 'Admin-managed promotional campaigns; public clients use validated quote RPCs.';
comment on table public.promo_redemptions is 'Server-only promo reservations/redemptions. Pending redemptions are released on pre-payment cancellation or Guide rejection.';

commit;
