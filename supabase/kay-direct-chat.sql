-- Apply only to KayPhone after base schema and private-data hardening.
begin;
create table if not exists public.kay_direct_messages (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references public.profiles(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
alter table public.kay_direct_messages enable row level security;
revoke all on public.kay_direct_messages from public,anon,authenticated;
grant select on public.kay_direct_messages to authenticated;
grant insert(sender_id,recipient_id,body) on public.kay_direct_messages to authenticated;
drop policy if exists kay_dm_read on public.kay_direct_messages;
create policy kay_dm_read on public.kay_direct_messages for select to authenticated
using ((select auth.uid()) in (sender_id,recipient_id)
and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists kay_dm_send on public.kay_direct_messages;
create policy kay_dm_send on public.kay_direct_messages for insert to authenticated
with check ((select auth.uid())=sender_id and sender_id<>recipient_id
and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create index if not exists kay_dm_sender_idx on public.kay_direct_messages(sender_id,created_at desc);
create index if not exists kay_dm_recipient_idx on public.kay_direct_messages(recipient_id,created_at desc);
-- Prevent claiming a different Kay ID through direct profile edits.
drop policy if exists kay_profile_identity_guard on public.profiles;
create policy kay_profile_identity_guard on public.profiles as restrictive for all to authenticated
using ((select auth.uid())=id)
with check ((select auth.uid())=id and (kay_id is null or lower(kay_id)||'@accounts.kayphone.internal'=(select auth.jwt()->>'email')));
commit;
