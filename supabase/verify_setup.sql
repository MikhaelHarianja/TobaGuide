-- Run after migrations 002 and 003 to verify TobaGuide setup.
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('profiles','guide_profiles','tour_packages','bookings','payments','reviews')
order by table_name;

select is_demo, verification_status, count(*) as total
from public.guide_profiles
group by is_demo, verification_status
order by is_demo, verification_status;

select count(*) as total_demo_packages
from public.tour_packages tp
join public.guide_profiles gp on gp.id = tp.guide_id
where gp.is_demo = true;

select count(*) as total_verified_bookable_guides
from public.public_guide_directory
where is_bookable = true;

select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace
  and relkind = 'r'
  and relname in ('profiles','guide_profiles','tour_packages','bookings','payments','reviews')
order by relname;
