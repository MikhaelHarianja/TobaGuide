-- Read-only verification after migration 007_promotions_and_finance.sql.

select
  to_regclass('public.promo_campaigns') is not null as promo_campaigns_exists,
  to_regclass('public.promo_redemptions') is not null as promo_redemptions_exists;

select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'bookings'
  and column_name in ('discount_amount', 'discount_type', 'discount_code', 'promo_campaign_id', 'paid_at')
order by column_name;

with expected(signature) as (
  values
    ('public.quote_booking_promo(text,date,text)'),
    ('public.create_booking_with_promo(text,date,integer,text,text,text,text,boolean)'),
    ('public.create_booking(text,date,integer,text,text,text)')
)
select signature, to_regprocedure(signature) is not null as function_exists
from expected
order by signature;

select
  has_function_privilege('anon', 'public.quote_booking_promo(text,date,text)', 'EXECUTE') as anon_can_quote,
  has_function_privilege('authenticated', 'public.quote_booking_promo(text,date,text)', 'EXECUTE') as authenticated_can_quote,
  has_function_privilege('anon', 'public.create_booking_with_promo(text,date,integer,text,text,text,text,boolean)', 'EXECUTE') as anon_can_create_booking,
  has_function_privilege('authenticated', 'public.create_booking_with_promo(text,date,integer,text,text,text,text,boolean)', 'EXECUTE') as authenticated_can_create_booking;

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public' and tablename in ('promo_campaigns', 'promo_redemptions')
order by tablename, policyname;

select
  count(*) as campaign_count,
  count(*) filter (where is_active) as active_campaign_count
from public.promo_campaigns;

select id, price, guide_id
from public.tour_packages
where id in (
  'pkg-jelajah-samosir', 'pkg-sunset-tuktuk', 'pkg-keliling-samosir',
  'pkg-parapat-tour', 'pkg-balige-heritage', 'pkg-ulos-kuliner',
  'pkg-trekking-tele', 'pkg-efrata-holbung'
)
order by id;

-- Only paid/completed transactions should contribute to finance dashboard totals.
select status, count(*) as booking_count, coalesce(sum(total_amount),0) as customer_paid
from public.bookings
where status in ('Tiket Aktif · Lunas'::public.booking_status, 'Selesai'::public.booking_status)
group by status
order by status;


-- Reconciliation: these values should all be true for v2 promo bookings.
select
  id,
  code,
  abs(total_amount - (package_price - coalesce(discount_amount, 0) + service_fee)) <= 0.01 as customer_total_matches,
  abs(commission_amount - round(package_price * 0.10, 2)) <= 0.01 as commission_matches_10_percent,
  abs(guide_payout_amount - (package_price - commission_amount)) <= 0.01 as guide_share_matches,
  (commission_amount + service_fee - coalesce(discount_amount, 0) >= 10000) as platform_contribution_floor_met
from public.bookings
where discount_amount > 0
order by created_at desc
limit 50;

-- Paid timestamp trigger should exist so the finance chart uses verified payment time.
select tgname, tgenabled
from pg_trigger
where tgrelid = 'public.bookings'::regclass
  and tgname = 'bookings_set_paid_at';

-- Campaign timestamp trigger should exist for accurate campaign updates.
select tgname, tgenabled
from pg_trigger
where tgrelid = 'public.promo_campaigns'::regclass
  and tgname = 'promo_campaigns_updated_at_trigger';
