-- TOBAGUIDE V6 - Pricing, commission, and platform-funded promotions
-- Additive migration: preserves all existing profiles, packages, bookings, payments, and reviews.
-- Apply only after V1-V3 and the local privacy patch V5 have been verified.

begin;

-- 1) Immutable pricing snapshots on each new booking.
alter table public.bookings
  add column if not exists discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  add column if not exists discount_code text,
  add column if not exists discount_type text check (discount_type in ('loyalty', 'campaign') or discount_type is null),
  add column if not exists discount_campaign_id uuid,
  add column if not exists commission_rate numeric(5,2),
  add column if not exists platform_commission_amount numeric(14,2),
  add column if not exists guide_payout_amount numeric(14,2),
  add column if not exists platform_net_amount numeric(14,2),
  add column if not exists pricing_version integer not null default 1;

-- 2) Admin-managed campaign vouchers. All campaign discounts in this phase are funded by TobaGuide.
create table if not exists public.discount_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  description text not null default '',
  discount_percent numeric(5,2) not null check (discount_percent >= 2 and discount_percent <= 3),
  max_discount numeric(14,2) not null default 25000 check (max_discount > 0 and max_discount <= 25000),
  min_order_amount numeric(14,2) not null default 350000 check (min_order_amount >= 350000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  usage_limit integer not null default 100 check (usage_limit >= 0),
  usage_count integer not null default 0 check (usage_count >= 0),
  package_ids text[] not null default '{}',
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint discount_campaign_code_format check (code = upper(code) and code ~ '^[A-Z0-9_-]{4,24}$'),
  constraint discount_campaign_dates check (ends_at > starts_at)
);

create index if not exists discount_campaigns_active_dates_idx
  on public.discount_campaigns(is_active, starts_at, ends_at);

create table if not exists public.discount_redemptions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.discount_campaigns(id) on delete restrict,
  booking_id text not null unique references public.bookings(id) on delete restrict,
  tourist_id uuid not null references public.profiles(id) on delete restrict,
  promotion_key text not null,
  discount_amount numeric(14,2) not null check (discount_amount >= 0),
  created_at timestamptz not null default now(),
  unique (tourist_id, promotion_key)
);

create index if not exists discount_redemptions_tourist_idx
  on public.discount_redemptions(tourist_id, created_at desc);

do $$ begin
  alter table public.bookings
    add constraint bookings_discount_campaign_fk
    foreign key (discount_campaign_id) references public.discount_campaigns(id) on delete set null;
exception when duplicate_object then null; end $$;

alter table public.discount_campaigns enable row level security;
alter table public.discount_redemptions enable row level security;

-- Only Admin can view and manage campaigns. Customers use quote_booking_price RPC.
drop policy if exists discount_campaigns_admin_all on public.discount_campaigns;
create policy discount_campaigns_admin_all on public.discount_campaigns
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- No direct access to redemption records; they are read/written only by security-definer functions.
revoke all on table public.discount_campaigns, public.discount_redemptions from public, anon, authenticated;
grant select, insert, update, delete on public.discount_campaigns to authenticated;

-- 3) Authoritative price quote. The browser may show a preview, but this RPC validates every condition.
create or replace function public.quote_booking_price(
  p_package_id text,
  p_promo_code text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_package public.tour_packages%rowtype;
  v_guide public.guide_profiles%rowtype;
  v_campaign public.discount_campaigns%rowtype;
  v_last_completed_id text;
  v_promotion_key text;
  v_discount_type text;
  v_discount_code text;
  v_discount_name text;
  v_discount numeric(14,2) := 0;
  v_base numeric(14,2);
  v_service_fee numeric(14,2) := 5000;
  v_commission_rate numeric(5,2) := 12;
  v_commission numeric(14,2);
  v_guide_payout numeric(14,2);
  v_platform_net numeric(14,2);
begin
  if auth.uid() is null or public.current_app_role() is distinct from 'wisatawan'::public.app_role then
    raise exception 'Masuk sebagai Wisatawan untuk melihat penawaran harga.';
  end if;

  select * into v_package from public.tour_packages where id = p_package_id;
  if not found then raise exception 'Paket wisata tidak ditemukan.'; end if;

  select * into v_guide from public.guide_profiles where id = v_package.guide_id;
  if not found or v_guide.user_id is null or coalesce(v_guide.is_demo, false)
     or v_guide.verification_status is distinct from 'Terverifikasi'::public.guide_verification_status then
    raise exception 'Paket hanya dapat dipesan dari Guide yang telah terverifikasi.';
  end if;

  v_base := round(v_package.price, 2);

  if nullif(trim(coalesce(p_promo_code, '')), '') is not null then
    select * into v_campaign
    from public.discount_campaigns
    where code = upper(trim(p_promo_code))
      and is_active = true
      and starts_at <= now()
      and ends_at >= now();

    if not found then raise exception 'Kode promo tidak ditemukan, belum aktif, atau sudah berakhir.'; end if;
    if v_base < v_campaign.min_order_amount then
      raise exception 'Minimal nilai paket untuk promo ini adalah Rp %.', to_char(v_campaign.min_order_amount, 'FM999G999G999G990');
    end if;
    if v_campaign.usage_limit > 0 and v_campaign.usage_count >= v_campaign.usage_limit then
      raise exception 'Kuota kode promo sudah habis.';
    end if;
    if cardinality(v_campaign.package_ids) > 0 and not (p_package_id = any(v_campaign.package_ids)) then
      raise exception 'Kode promo tidak berlaku untuk paket wisata ini.';
    end if;
    if exists (
      select 1 from public.discount_redemptions r
      where r.tourist_id = auth.uid()
        and r.promotion_key = 'campaign:' || v_campaign.id::text
    ) then
      raise exception 'Kode promo ini sudah pernah digunakan oleh akun Anda.';
    end if;

    v_discount := least(round(v_base * v_campaign.discount_percent / 100), v_campaign.max_discount, v_base);
    v_discount_type := 'campaign';
    v_discount_code := v_campaign.code;
    v_discount_name := v_campaign.name;
    v_promotion_key := 'campaign:' || v_campaign.id::text;
  else
    -- A one-time loyalty reward tied to the most recent completed trip, usable within 30 days.
    select b.id into v_last_completed_id
    from public.bookings b
    where b.tourist_id = auth.uid()
      and b.status = 'Selesai'::public.booking_status
      and b.updated_at >= now() - interval '30 days'
      and not exists (
        select 1 from public.discount_redemptions r
        where r.tourist_id = auth.uid()
          and r.promotion_key = 'loyalty:' || b.id
      )
    order by b.updated_at desc
    limit 1;

    if v_last_completed_id is not null and v_base >= 350000 then
      v_promotion_key := 'loyalty:' || v_last_completed_id;
      v_discount := least(round(v_base * 0.03), 25000, v_base);
      v_discount_type := 'loyalty';
      v_discount_code := 'LOYALTY';
      v_discount_name := 'Loyalty TobaGuide';
    end if;
  end if;

  v_commission := round(v_base * v_commission_rate / 100);
  v_guide_payout := v_base - v_commission;
  v_platform_net := v_commission + v_service_fee - v_discount;

  if v_platform_net < 0 then
    raise exception 'Diskon melebihi batas promosi yang aman untuk transaksi ini.';
  end if;

  return jsonb_build_object(
    'package_price', v_base,
    'service_fee', v_service_fee,
    'discount_amount', v_discount,
    'discount_code', v_discount_code,
    'discount_name', v_discount_name,
    'discount_type', v_discount_type,
    'campaign_id', case when v_discount_type = 'campaign' then v_campaign.id else null end,
    'promotion_key', v_promotion_key,
    'commission_rate', v_commission_rate,
    'platform_commission_amount', v_commission,
    'guide_payout_amount', v_guide_payout,
    'platform_net_amount', v_platform_net,
    'total_amount', v_base - v_discount + v_service_fee,
    'message', case
      when v_discount_type = 'loyalty' then 'Diskon pelanggan setia 3% berhasil diterapkan.'
      when v_discount_type = 'campaign' then 'Kode promo berhasil diterapkan.'
      else 'Harga normal. Belum ada voucher yang memenuhi syarat.'
    end
  );
end;
$$;

-- 4) Create booking using the server-calculated quote and reserve the voucher atomically.
create or replace function public.create_booking_with_pricing(
  p_package_id text,
  p_travel_date date,
  p_participants integer,
  p_notes text default '',
  p_tourist_name text default null,
  p_tourist_phone text default null,
  p_promo_code text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_profile public.profiles%rowtype;
  v_package public.tour_packages%rowtype;
  v_guide public.guide_profiles%rowtype;
  v_campaign public.discount_campaigns%rowtype;
  v_booking public.bookings%rowtype;
  v_quote jsonb;
  v_campaign_id uuid;
  v_promotion_key text;
  v_discount_type text;
  v_discount_amount numeric(14,2);
  v_id text;
  v_code text;
begin
  if auth.uid() is null or public.current_app_role() is distinct from 'wisatawan'::public.app_role then
    raise exception 'Hanya akun Wisatawan yang dapat membuat pemesanan.';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if not found then raise exception 'Profil wisatawan tidak ditemukan. Lengkapi profil sebelum memesan.'; end if;

  select * into v_package from public.tour_packages where id = p_package_id for share;
  if not found then raise exception 'Paket wisata tidak ditemukan.'; end if;

  select * into v_guide from public.guide_profiles where id = v_package.guide_id;
  if not found or v_guide.user_id is null or coalesce(v_guide.is_demo, false)
     or v_guide.verification_status is distinct from 'Terverifikasi'::public.guide_verification_status then
    raise exception 'Paket katalog demo atau Guide belum terverifikasi. Pilih paket dari Guide yang sudah memiliki akun aktif.';
  end if;
  if p_travel_date < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal perjalanan tidak boleh di masa lalu.';
  end if;
  if p_participants < 1 or p_participants > v_package.max_participants then
    raise exception 'Jumlah peserta melebihi kapasitas paket.';
  end if;

  -- Quote once, lock campaign if applicable, then recalculate under the lock.
  v_quote := public.quote_booking_price(p_package_id, p_promo_code);
  v_campaign_id := nullif(v_quote->>'campaign_id', '')::uuid;
  if v_campaign_id is not null then
    select * into v_campaign from public.discount_campaigns where id = v_campaign_id for update;
    if not found then raise exception 'Kampanye promo tidak lagi tersedia.'; end if;
    v_quote := public.quote_booking_price(p_package_id, p_promo_code);
    if v_campaign.usage_limit > 0 and v_campaign.usage_count >= v_campaign.usage_limit then
      raise exception 'Kuota kode promo baru saja habis. Silakan coba tanpa kode promo.';
    end if;
    update public.discount_campaigns
      set usage_count = usage_count + 1, updated_at = now()
      where id = v_campaign_id;
  end if;

  v_discount_type := v_quote->>'discount_type';
  v_discount_amount := coalesce((v_quote->>'discount_amount')::numeric, 0);
  v_promotion_key := v_quote->>'promotion_key';

  v_id := 'bkg-' || gen_random_uuid()::text;
  v_code := '#TG-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.bookings (
    id, code, tourist_id, tourist_name, tourist_phone, tourist_email,
    guide_id, package_id, package_title, location, travel_date, start_time,
    participants, notes, package_price, service_fee, total_amount, status,
    discount_amount, discount_code, discount_type, discount_campaign_id,
    commission_rate, platform_commission_amount, guide_payout_amount, platform_net_amount, pricing_version
  ) values (
    v_id, v_code, auth.uid(),
    coalesce(nullif(trim(p_tourist_name), ''), v_profile.full_name),
    coalesce(nullif(trim(p_tourist_phone), ''), v_profile.phone),
    v_profile.email, v_package.guide_id, v_package.id, v_package.title,
    v_package.location, p_travel_date, v_package.start_time,
    p_participants, coalesce(trim(p_notes), ''),
    (v_quote->>'package_price')::numeric,
    (v_quote->>'service_fee')::numeric,
    (v_quote->>'total_amount')::numeric,
    'Menunggu Konfirmasi Guide',
    v_discount_amount,
    nullif(v_quote->>'discount_code', ''),
    v_discount_type,
    v_campaign_id,
    (v_quote->>'commission_rate')::numeric,
    (v_quote->>'platform_commission_amount')::numeric,
    (v_quote->>'guide_payout_amount')::numeric,
    (v_quote->>'platform_net_amount')::numeric,
    2
  ) returning * into v_booking;

  if v_discount_amount > 0 and v_promotion_key is not null then
    insert into public.discount_redemptions (
      campaign_id, booking_id, tourist_id, promotion_key, discount_amount
    ) values (
      v_campaign_id, v_id, auth.uid(), v_promotion_key, v_discount_amount
    );
  end if;

  return v_booking;
end;
$$;

-- Preserve the existing RPC signature for older clients, but route it through the new pricing engine.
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
set search_path = pg_catalog, public
as $$
begin
  return public.create_booking_with_pricing(
    p_package_id, p_travel_date, p_participants, p_notes, p_tourist_name, p_tourist_phone, null
  );
end;
$$;

-- 5) Release voucher reservation if Guide declines or customer cancels before payment.
create or replace function public.release_discount_redemption_before_payment()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_campaign_id uuid;
begin
  if old.status in (
       'Menunggu Konfirmasi Guide'::public.booking_status,
       'Diterima · Siap Dibayar'::public.booking_status,
       'Menunggu Verifikasi Admin'::public.booking_status,
       'Perlu Revisi'::public.booking_status
     )
     and new.status in ('Ditolak · Tidak Ditagih'::public.booking_status, 'Dibatalkan'::public.booking_status) then
    delete from public.discount_redemptions
    where booking_id = new.id
    returning campaign_id into v_campaign_id;

    if v_campaign_id is not null then
      update public.discount_campaigns
      set usage_count = greatest(usage_count - 1, 0), updated_at = now()
      where id = v_campaign_id;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.release_discount_redemption_before_payment() from public, anon, authenticated;
drop trigger if exists bookings_release_discount_before_payment on public.bookings;
create trigger bookings_release_discount_before_payment
after update of status on public.bookings
for each row execute function public.release_discount_redemption_before_payment();

-- 6) Restrict RPC access. Campaign management is protected by RLS and public users cannot inspect campaign rows.
revoke all on function public.quote_booking_price(text, text) from public, anon, authenticated;
revoke all on function public.create_booking_with_pricing(text, date, integer, text, text, text, text) from public, anon, authenticated;
revoke all on function public.create_booking(text, date, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.quote_booking_price(text, text) to authenticated;
grant execute on function public.create_booking_with_pricing(text, date, integer, text, text, text, text) to authenticated;
grant execute on function public.create_booking(text, date, integer, text, text, text) to authenticated;

commit;
