-- TobaGuide pricing and discount verification (after migration 006)
-- Read-only checks: this script does not change data or schema.

-- 1. New pricing tables
select
  to_regclass('public.discount_campaigns') is not null as discount_campaigns_exists,
  to_regclass('public.discount_redemptions') is not null as discount_redemptions_exists;

-- 2. Pricing snapshot columns on existing bookings
select
  column_name,
  data_type,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'bookings'
  and column_name in (
    'discount_amount', 'discount_code', 'discount_type',
    'discount_campaign_id', 'commission_rate',
    'platform_commission_amount', 'guide_payout_amount',
    'platform_net_amount', 'pricing_version'
  )
order by column_name;

-- 3. Required pricing RPCs
with expected(signature) as (
  values
    ('public.quote_booking_price(text,text)'),
    ('public.create_booking_with_pricing(text,date,integer,text,text,text,text)'),
    ('public.create_booking(text,date,integer,text,text,text)')
)
select signature, to_regprocedure(signature) is not null as function_exists
from expected
order by signature;

-- 4. Only authenticated users should execute the pricing RPCs.
select
  has_function_privilege('anon', 'public.quote_booking_price(text,text)', 'EXECUTE') as anon_quote,
  has_function_privilege('authenticated', 'public.quote_booking_price(text,text)', 'EXECUTE') as authenticated_quote,
  has_function_privilege('anon', 'public.create_booking_with_pricing(text,date,integer,text,text,text,text)', 'EXECUTE') as anon_create_priced_booking,
  has_function_privilege('authenticated', 'public.create_booking_with_pricing(text,date,integer,text,text,text,text)', 'EXECUTE') as authenticated_create_priced_booking;

-- 5. Campaign table RLS and Admin policy
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled
from pg_class c
where c.relnamespace = 'public'::regnamespace
  and c.relkind = 'r'
  and c.relname in ('discount_campaigns', 'discount_redemptions')
order by c.relname;

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
  and tablename in ('discount_campaigns', 'discount_redemptions')
order by tablename, policyname;

-- 6. Historical bookings stay on pricing version 1; new priced bookings use version 2.
select pricing_version, count(*) as booking_count
from public.bookings
group by pricing_version
order by pricing_version;

-- 7. Campaign summary (does not expose redemption identities).
select count(*) as campaign_count,
       count(*) filter (where is_active) as active_campaign_count
from public.discount_campaigns;
