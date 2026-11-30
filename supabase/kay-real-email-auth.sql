-- Real email authentication; Kay ID is a separate, unique, immutable public handle.
begin;
revoke all on public.profiles from public,anon,authenticated;
grant select on public.profiles to authenticated;
grant insert(id,kay_id,display_name,recovery_email) on public.profiles to authenticated;
grant update(display_name) on public.profiles to authenticated;
drop policy if exists kay_profile_identity_guard on public.profiles;
create policy kay_profile_identity_guard on public.profiles as restrictive for all to public
using ((select auth.uid())=id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false')
with check ((select auth.uid())=id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
and kay_id ~ '^[a-z0-9][a-z0-9_-]{2,23}\.kay$' and recovery_email is null);
-- Existing profile rows are private. The directory intentionally projects only public identity fields.
create or replace view public.social_profiles with (security_barrier=true) as
select id,kay_id,display_name from public.profiles
where (select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false';
revoke all on public.social_profiles from public,anon,authenticated;
grant select on public.social_profiles to authenticated;
create unique index if not exists profiles_kay_id_lower_unique_idx on public.profiles(lower(kay_id)) where kay_id is not null;
commit;
