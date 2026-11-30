-- Apply to the KayPhone database only. Append-only daily usage slots.
begin;
create table if not exists public.kay_ai_slots (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null,
 slot smallint not null check(slot between 1 and 10),
 primary key(user_id,day,slot)
);
alter table public.kay_ai_slots enable row level security;
revoke all on public.kay_ai_slots from public,anon,authenticated;
grant insert on public.kay_ai_slots to authenticated;
drop policy if exists kay_ai_slot_insert on public.kay_ai_slots;
create policy kay_ai_slot_insert on public.kay_ai_slots for insert to authenticated
with check(user_id=(select auth.uid()) and day=(now() at time zone 'UTC')::date
and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create or replace function public.kay_consume_ai_slot() returns boolean
language plpgsql security invoker set search_path='' as $$
declare i smallint; n integer;
begin
 if auth.uid() is null then return false; end if;
 for i in 1..10 loop
  insert into public.kay_ai_slots(user_id,day,slot) values(auth.uid(),(now() at time zone 'UTC')::date,i)
  on conflict do nothing;
  get diagnostics n=row_count;
  if n=1 then return true; end if;
 end loop;
 return false;
end $$;
revoke all on function public.kay_consume_ai_slot() from public,anon;
grant execute on function public.kay_consume_ai_slot() to authenticated;
commit;
