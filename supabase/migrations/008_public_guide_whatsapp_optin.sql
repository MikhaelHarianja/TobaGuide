-- TobaGuide V8: let each real Guide choose whether their WhatsApp number is public.
-- Preserves migration 005 privacy protections: unavailable_dates remain masked and
-- guide_profiles is never made publicly readable.

begin;

alter table public.guide_profiles
  add column if not exists is_whatsapp_public boolean not null default false;

-- The Tuktuk route is primarily a cycling/lakeside outdoor experience; coffee is a stop.
-- Change only the seeded demo package, never a real Guide's custom package.
update public.tour_packages tp
set category = case tp.id
  when 'pkg-tuktuk-cycling' then 'Wisata Alam'
  when 'pkg-ulos-kuliner' then 'Budaya Batak'
  else tp.category
end
from public.guide_profiles gp
where gp.id = tp.guide_id
  and gp.is_demo = true
  and tp.id in ('pkg-tuktuk-cycling', 'pkg-ulos-kuliner');

-- Keep the existing public view's complete column order intact and append the opt-in flag.
-- Phone is returned only for verified, real, bookable Guides who explicitly opted in.
create or replace view public.public_guide_directory
with (security_barrier = true)
as
select
  id,
  name,
  case
    when coalesce(is_whatsapp_public, false)
      and user_id is not null
      and not is_demo
      and (
        regexp_replace(coalesce(phone, ''), '\D', '', 'g') ~ '^08[0-9]{8,11}$'
        or regexp_replace(coalesce(phone, ''), '\D', '', 'g') ~ '^628[0-9]{8,11}$'
      )
    then regexp_replace(phone, '\D', '', 'g')
    else null::text
  end as phone,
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
  (user_id is not null and not is_demo and verification_status = 'Terverifikasi') as is_bookable,
  (
    coalesce(is_whatsapp_public, false)
    and user_id is not null
    and not is_demo
    and (
      regexp_replace(coalesce(phone, ''), '\D', '', 'g') ~ '^08[0-9]{8,11}$'
      or regexp_replace(coalesce(phone, ''), '\D', '', 'g') ~ '^628[0-9]{8,11}$'
    )
  ) as is_whatsapp_public
from public.guide_profiles
where verification_status = 'Terverifikasi';

comment on column public.guide_profiles.is_whatsapp_public is
  'Guide consent flag. The verified public directory exposes only valid Indonesian mobile numbers when this flag is true for a real Guide.';

comment on view public.public_guide_directory is
  'Public guide directory. Phone is disclosed only after explicit Guide opt-in and only when it is a valid Indonesian mobile number. unavailable_dates always remains masked.';

-- Public visitors can read only the restricted view, never the base guide_profiles table.
revoke all on table public.public_guide_directory from public, anon, authenticated;
grant select on public.public_guide_directory to anon, authenticated;

-- Existing owner/Admin RLS policy still applies. This grants only the extra column
-- needed for the authenticated Guide to update their own opt-in switch.
grant update (is_whatsapp_public) on public.guide_profiles to authenticated;

commit;
