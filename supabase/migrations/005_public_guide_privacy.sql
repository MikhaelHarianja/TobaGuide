-- TobaGuide privacy patch (migration 005)
-- Keeps the public directory's column contract intact while masking private guide data.
-- Adds a database-side availability check because public visitors no longer receive
-- the guide's full unavailable_dates array.

begin;

create or replace view public.public_guide_directory
with (security_barrier = true)
as
select
  id,
  name,
  null::text as phone,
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
  array[]::date[] as unavailable_dates,
  joined_at,
  created_at,
  (user_id is not null and not is_demo and verification_status = 'Terverifikasi') as is_bookable
from public.guide_profiles
where verification_status = 'Terverifikasi';

comment on view public.public_guide_directory is
  'Public guide listing. Phone and unavailable dates are intentionally masked. Private guide details are read from guide_profiles only for the owner and Admin under RLS.';

-- Preserve public read access to the restricted directory view.
revoke all on table public.public_guide_directory from public, anon, authenticated;
grant select on public.public_guide_directory to anon, authenticated;

-- Do not expose full unavailable_dates publicly. Enforce blocked dates on the server
-- so a visitor cannot book a date that the Guide has marked unavailable.
create or replace function public.enforce_guide_booking_availability()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if exists (
    select 1
    from public.guide_profiles gp
    where gp.id = new.guide_id
      and new.travel_date = any(coalesce(gp.unavailable_dates, array[]::date[]))
  ) then
    raise exception 'Pemandu tidak tersedia pada tanggal yang dipilih. Silakan pilih tanggal lain.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_guide_booking_availability() from public, anon, authenticated;

drop trigger if exists bookings_enforce_guide_availability on public.bookings;
create trigger bookings_enforce_guide_availability
before insert or update of guide_id, travel_date
on public.bookings
for each row
execute function public.enforce_guide_booking_availability();

commit;
