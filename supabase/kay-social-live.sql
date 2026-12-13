begin;
drop policy if exists kay_social_attachment_guard on public.social_posts;
drop policy if exists kay_social_media_guard on storage.objects;
drop policy if exists kay_social_media_read on storage.objects;
drop policy if exists kay_social_media_insert on storage.objects;
drop policy if exists kay_social_media_delete on storage.objects;
drop policy if exists kay_social_media_delete_guard on storage.objects;
drop policy if exists kay_social_media_update_guard on storage.objects;
drop policy if exists kay_profile_identity_guard on public.profiles;

alter table public.profiles add column if not exists kay_id text;
alter table public.profiles add column if not exists recovery_email text;
alter table public.profiles add column if not exists avatar_path text;
create unique index if not exists profiles_kay_id_unique_idx on public.profiles(kay_id) where kay_id is not null;
alter table public.profiles enable row level security;
drop policy if exists "users can view their own profile" on public.profiles;
create policy "users can view their own profile" on public.profiles for select to authenticated using ((select auth.uid())=id);
drop policy if exists "users can insert their own profile" on public.profiles;
create policy "users can insert their own profile" on public.profiles for insert to authenticated with check ((select auth.uid())=id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can update their own profile" on public.profiles;
create policy "users can update their own profile" on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
revoke all on public.profiles from public,anon,authenticated;
grant select on public.profiles to authenticated;
grant insert(id,kay_id,display_name,recovery_email) on public.profiles to authenticated;
grant update(display_name,avatar_path) on public.profiles to authenticated;

create table if not exists public.social_posts(
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references public.profiles(id) on delete cascade,
 body text,
 media_url text,
 image_url text,
 video_url text,
 network text,
 media_path text,
 created_at timestamptz not null default now()
);
alter table public.social_posts add column if not exists body text;
alter table public.social_posts add column if not exists media_url text;
alter table public.social_posts add column if not exists image_url text;
alter table public.social_posts add column if not exists video_url text;
alter table public.social_posts add column if not exists network text;
alter table public.social_posts add column if not exists media_path text;
update public.social_posts set network=case
 when video_url is not null then 'kaytok'
 when image_url is not null then 'kaygram'
 else 'kaybook' end
where network is null or network not in ('kaybook','kaytok','kaytube','kaygram');
alter table public.social_posts alter column network set default 'kaybook';
alter table public.social_posts alter column network set not null;
do $$
declare kay_check record;
begin
 for kay_check in
  select conname from pg_constraint
  where conrelid='public.social_posts'::regclass and contype='c'
  and pg_get_constraintdef(oid) ilike '%body%'
  and conname<>'kay_post_body_check'
 loop
  execute format('alter table public.social_posts drop constraint %I',kay_check.conname);
 end loop;
 if not exists(select 1 from pg_constraint where conrelid='public.social_posts'::regclass and conname='kay_post_body_check') then
  alter table public.social_posts add constraint kay_post_body_check check(
   char_length(coalesce(body,''))<=2000
   and (btrim(coalesce(body,''))<>'' or media_path is not null or image_url is not null or video_url is not null or media_url is not null));
 end if;
 if not exists(select 1 from pg_constraint where conrelid='public.social_posts'::regclass and conname='kay_post_network_check') then
  alter table public.social_posts add constraint kay_post_network_check check(network in ('kaybook','kaytok','kaytube','kaygram'));
 end if;
end $$;
create index if not exists social_posts_feed_idx on public.social_posts(network,created_at desc);
alter table public.social_posts enable row level security;
drop policy if exists "signed in users can read social posts" on public.social_posts;
create policy "signed in users can read social posts" on public.social_posts for select to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can create their own social posts" on public.social_posts;
create policy "users can create their own social posts" on public.social_posts for insert to authenticated with check ((select auth.uid())=author_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can edit their own social posts" on public.social_posts;
create policy "users can edit their own social posts" on public.social_posts for update to authenticated using ((select auth.uid())=author_id) with check ((select auth.uid())=author_id);
drop policy if exists "users can delete their own social posts" on public.social_posts;
create policy "users can delete their own social posts" on public.social_posts for delete to authenticated using ((select auth.uid())=author_id);
revoke all on public.social_posts from public,anon,authenticated;
grant select,insert,delete on public.social_posts to authenticated;
grant update(body) on public.social_posts to authenticated;

create table if not exists public.social_likes(
 post_id uuid not null references public.social_posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(post_id,user_id)
);
alter table public.social_likes enable row level security;
drop policy if exists "signed in users can read social likes" on public.social_likes;
create policy "signed in users can read social likes" on public.social_likes for select to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can like as themselves" on public.social_likes;
create policy "users can like as themselves" on public.social_likes for insert to authenticated with check ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can remove their own likes" on public.social_likes;
create policy "users can remove their own likes" on public.social_likes for delete to authenticated using ((select auth.uid())=user_id);
revoke all on public.social_likes from public,anon,authenticated;
grant select,insert,delete on public.social_likes to authenticated;

create table if not exists public.social_comments(
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.social_posts(id) on delete cascade,
 author_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 500),
 created_at timestamptz not null default now()
);
alter table public.social_comments enable row level security;
drop policy if exists "signed in users can read social comments" on public.social_comments;
create policy "signed in users can read social comments" on public.social_comments for select to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can create their own social comments" on public.social_comments;
create policy "users can create their own social comments" on public.social_comments for insert to authenticated with check ((select auth.uid())=author_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can delete their own social comments" on public.social_comments;
create policy "users can delete their own social comments" on public.social_comments for delete to authenticated using ((select auth.uid())=author_id);
revoke all on public.social_comments from public,anon,authenticated;
grant select,insert,delete on public.social_comments to authenticated;

create table if not exists public.social_follows(
 follower_id uuid not null references public.profiles(id) on delete cascade,
 following_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(follower_id,following_id),
 check(follower_id<>following_id)
);
alter table public.social_follows enable row level security;
drop policy if exists "signed in users can read follows" on public.social_follows;
create policy "signed in users can read follows" on public.social_follows for select to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can follow as themselves" on public.social_follows;
create policy "users can follow as themselves" on public.social_follows for insert to authenticated with check ((select auth.uid())=follower_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists "users can unfollow as themselves" on public.social_follows;
create policy "users can unfollow as themselves" on public.social_follows for delete to authenticated using ((select auth.uid())=follower_id);
revoke all on public.social_follows from public,anon,authenticated;
grant select,insert,delete on public.social_follows to authenticated;

drop view if exists public.social_profiles;
create view public.social_profiles with (security_barrier=true) as
select id,kay_id,display_name,avatar_path from public.profiles
where (select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false';
revoke all on public.social_profiles from public,anon,authenticated;
grant select on public.social_profiles to authenticated;

create table if not exists public.kay_direct_messages(
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references public.profiles(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 media_path text,
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
alter table public.kay_direct_messages add column if not exists media_path text;
create index if not exists kay_dm_sender_idx on public.kay_direct_messages(sender_id,created_at desc);
create index if not exists kay_dm_recipient_idx on public.kay_direct_messages(recipient_id,created_at desc);
alter table public.kay_direct_messages enable row level security;
revoke all on public.kay_direct_messages from public,anon,authenticated;
grant select on public.kay_direct_messages to authenticated;
grant insert(sender_id,recipient_id,body,media_path) on public.kay_direct_messages to authenticated;
drop policy if exists kay_dm_read on public.kay_direct_messages;
create policy kay_dm_read on public.kay_direct_messages for select to authenticated using ((select auth.uid()) in (sender_id,recipient_id) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
drop policy if exists kay_dm_send on public.kay_direct_messages;
create policy kay_dm_send on public.kay_direct_messages for insert to authenticated with check ((select auth.uid())=sender_id and sender_id<>recipient_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('kay-social-media','kay-social-media',false,20971520,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']),
 ('photos','photos',false,20971520,array['image/jpeg','image/png','image/webp','image/gif']),
 ('files','files',false,20971520,null),
 ('voice-memos','voice-memos',false,20971520,null)
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy kay_social_media_read on storage.objects for select to authenticated using(
 bucket_id='kay-social-media' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (
 (storage.foldername(name))[1]=(select auth.uid())::text
 or name ~ '^[0-9a-f-]{36}/avatar-[0-9a-f-]{36}\.jpg$'
 or exists(select 1 from public.social_posts p where p.media_path=storage.objects.name)
 or exists(select 1 from public.kay_direct_messages m where m.media_path=storage.objects.name and (select auth.uid()) in (m.sender_id,m.recipient_id))));
create policy kay_social_media_insert on storage.objects for insert to authenticated with check(
 bucket_id='kay-social-media' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
 and (storage.foldername(name))[1]=(select auth.uid())::text and array_length(storage.foldername(name),1)=1
 and name ~ '^[0-9a-f-]{36}/(?:[0-9a-f-]{36}|avatar-[0-9a-f-]{36}|chat-[0-9a-f-]{36})\.(jpg|png|webp|gif|mp4|webm)$');
create policy kay_social_media_delete on storage.objects for delete to authenticated using(
 bucket_id='kay-social-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy kay_social_media_delete_guard on storage.objects as restrictive for delete to public
using (bucket_id<>'kay-social-media' or ((storage.foldername(name))[1]=(select auth.uid())::text and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'));
create policy kay_social_media_update_guard on storage.objects as restrictive for update to public
using (bucket_id<>'kay-social-media') with check (bucket_id<>'kay-social-media');
create policy kay_social_attachment_guard on public.social_posts as restrictive for insert to authenticated with check(
 (select auth.uid())=author_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
 and (media_path is null or split_part(media_path,'/',1)=author_id::text)
 and (network<>'kaygram' or media_path ~ '\.(jpg|png|webp|gif)$')
 and (network not in ('kaytok','kaytube') or media_path ~ '\.(mp4|webm)$')
 and (network='kaybook' or media_path is not null));

drop policy if exists "users manage their own photos" on storage.objects;
create policy "users manage their own photos" on storage.objects for all to authenticated
using(bucket_id='photos' and (select auth.uid())::text=(storage.foldername(name))[1])
with check(bucket_id='photos' and (select auth.uid())::text=(storage.foldername(name))[1]);
drop policy if exists "users manage their own generic files" on storage.objects;
create policy "users manage their own generic files" on storage.objects for all to authenticated
using(bucket_id='files' and (select auth.uid())::text=(storage.foldername(name))[1])
with check(bucket_id='files' and (select auth.uid())::text=(storage.foldername(name))[1]);
drop policy if exists "users manage their own voice memo files" on storage.objects;
create policy "users manage their own voice memo files" on storage.objects for all to authenticated
using(bucket_id='voice-memos' and (select auth.uid())::text=(storage.foldername(name))[1])
with check(bucket_id='voice-memos' and (select auth.uid())::text=(storage.foldername(name))[1]);
commit;
