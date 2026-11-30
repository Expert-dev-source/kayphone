-- Apply only to KayPhone after the social and private-data SQL scripts.
begin;
alter table public.social_posts add column if not exists media_path text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('kay-social-media','kay-social-media',false,20971520,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists kay_social_media_read on storage.objects;
create policy kay_social_media_read on storage.objects for select to authenticated using (
 bucket_id='kay-social-media' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (
 (storage.foldername(name))[1]=(select auth.uid())::text or
 exists(select 1 from public.social_posts p where p.media_path=storage.objects.name)));
drop policy if exists kay_social_media_insert on storage.objects;
create policy kay_social_media_insert on storage.objects for insert to authenticated with check (
 bucket_id='kay-social-media' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
 and (storage.foldername(name))[1]=(select auth.uid())::text and array_length(storage.foldername(name),1)=1
 and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$');
drop policy if exists kay_social_media_delete on storage.objects;
create policy kay_social_media_delete on storage.objects for delete to authenticated using (
 bucket_id='kay-social-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists kay_social_media_guard on storage.objects;
create policy kay_social_media_guard on storage.objects as restrictive for all to public using (
 bucket_id<>'kay-social-media' or ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (
 (storage.foldername(name))[1]=(select auth.uid())::text or exists(select 1 from public.social_posts p where p.media_path=storage.objects.name))))
with check (bucket_id<>'kay-social-media' or ((storage.foldername(name))[1]=(select auth.uid())::text and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'));
-- Reject forged attachment paths and require network-appropriate media on newly published photo/video posts.
drop policy if exists kay_social_attachment_guard on public.social_posts;
create policy kay_social_attachment_guard on public.social_posts as restrictive for insert to authenticated with check (
 (select auth.uid())=author_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
 and (media_path is null or (split_part(media_path,'/',1)=author_id::text and exists(select 1 from storage.objects o where o.bucket_id='kay-social-media' and o.name=media_path)))
 and (network<>'kaygram' or media_path ~ '\.(jpg|png|webp)$')
 and (network not in ('kaytok','kaytube') or media_path ~ '\.(mp4|webm)$')
 and (network='kaybook' or media_path is not null));
-- Existing text-only posts remain readable; media pointers cannot be changed by a normal client.
revoke update on public.social_posts from authenticated;
grant update(content) on public.social_posts to authenticated;
drop policy if exists kay_social_media_delete_guard on storage.objects;
create policy kay_social_media_delete_guard on storage.objects as restrictive for delete to public
using (bucket_id<>'kay-social-media' or ((storage.foldername(name))[1]=(select auth.uid())::text and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'));
drop policy if exists kay_social_media_update_guard on storage.objects;
create policy kay_social_media_update_guard on storage.objects as restrictive for update to public
using (bucket_id<>'kay-social-media') with check (bucket_id<>'kay-social-media');
commit;
