-- Read-only checks after applying 008_public_guide_whatsapp_optin.sql.

select
  to_regclass('public.guide_profiles') is not null as guide_profiles_exists,
  to_regclass('public.public_guide_directory') is not null as public_directory_exists;

select column_name, data_type, ordinal_position
from information_schema.columns
where table_schema = 'public'
  and table_name = 'public_guide_directory'
  and column_name in ('phone', 'unavailable_dates', 'is_bookable', 'is_whatsapp_public')
order by ordinal_position;

select
  has_table_privilege('anon', 'public.guide_profiles', 'SELECT') as anon_can_read_raw_guide_profiles,
  has_table_privilege('anon', 'public.public_guide_directory', 'SELECT') as anon_can_read_public_directory,
  has_column_privilege('authenticated', 'public.guide_profiles', 'is_whatsapp_public', 'UPDATE') as authenticated_can_update_opt_in;

select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'guide_profiles'
  and policyname = 'guide_profiles_owner_update';

-- unavailable_dates must remain empty in the public view for every listed Guide.
select
  count(*) as public_guide_count,
  count(*) filter (where cardinality(unavailable_dates) = 0) as guides_with_masked_unavailable_dates,
  count(*) filter (where phone is not null) as guides_who_opted_into_phone_display,
  count(*) filter (where phone is not null and not is_whatsapp_public) as unexpected_phone_exposure
from public.public_guide_directory;

-- Compare the public view with base rows; phone exposure must match explicit consent.
select
  d.id,
  d.name,
  gp.is_whatsapp_public as guide_consent,
  (d.phone is not null) as phone_visible_publicly,
  (d.phone is not null) = (
    coalesce(gp.is_whatsapp_public, false)
    and gp.user_id is not null
    and not gp.is_demo
    and (
      regexp_replace(coalesce(gp.phone, ''), '\D', '', 'g') ~ '^08[0-9]{8,11}$'
      or regexp_replace(coalesce(gp.phone, ''), '\D', '', 'g') ~ '^628[0-9]{8,11}$'
    )
  ) as phone_visibility_matches_consent,
  cardinality(d.unavailable_dates) = 0 as unavailable_dates_are_masked
from public.public_guide_directory d
join public.guide_profiles gp on gp.id = d.id
order by d.name;

-- Check package category consistency after the same migration.
select id, title, category
from public.tour_packages
where id in ('pkg-ulos-kuliner', 'pkg-tuktuk-cycling')
order by id;
