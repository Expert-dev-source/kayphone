-- KayPhone private data hardening. Apply only to the KayPhone database after schema.sql.
-- Existing records preserved. Named chat rooms remain shared with signed-in members.
begin;
do $$
declare t text;
begin
  foreach t in array array['notes','reminders','calendar_events','voice_memos'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
    execute format('drop policy if exists kay_private_owner_guard on public.%I',t);
    execute format('create policy kay_private_owner_guard on public.%I as restrictive for all to public using ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>''is_anonymous''),''false'') = ''false'') with check ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>''is_anonymous''),''false'') = ''false'')',t);
  end loop;
end $$;
-- Explicitly private even when an older bucket was created as public.
update storage.buckets set public=false where id in ('photos','voice-memos','files');
update storage.buckets set file_size_limit=20971520 where id='files';
drop policy if exists kay_private_storage_guard on storage.objects;
create policy kay_private_storage_guard on storage.objects as restrictive for all to public
using (bucket_id not in ('photos','voice-memos','files') or (
  (select auth.uid())::text = (storage.foldername(name))[1]
  and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
))
with check (bucket_id not in ('photos','voice-memos','files') or (
  (select auth.uid())::text = (storage.foldername(name))[1]
  and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
));
-- Shared rooms are not private DMs. Deny unauthenticated and anonymous readers.
revoke all on public.conversations,public.messages from anon;
grant select,insert on public.conversations,public.messages to authenticated;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
drop policy if exists kay_room_read_guard on public.conversations;
create policy kay_room_read_guard on public.conversations as restrictive for select to public
using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists kay_room_create_guard on public.conversations;
create policy kay_room_create_guard on public.conversations as restrictive for insert to public
with check ((select auth.uid())=created_by and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists kay_message_read_guard on public.messages;
create policy kay_message_read_guard on public.messages as restrictive for select to public
using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists kay_message_send_guard on public.messages;
create policy kay_message_send_guard on public.messages as restrictive for insert to public
with check ((select auth.uid())=sender_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
and sender_name=(select display_name from public.profiles where id=(select auth.uid())));
-- Public social projection intentionally exposes only public profile fields, never recovery email.
revoke all on public.social_profiles from public,anon;
grant select on public.social_profiles to authenticated;
commit;
