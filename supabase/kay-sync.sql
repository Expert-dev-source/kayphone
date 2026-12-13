begin;
alter table public.reminders add column if not exists updated_at timestamptz;
update public.reminders set updated_at=created_at where updated_at is null;
alter table public.reminders alter column updated_at set default now();
alter table public.calendar_events add column if not exists updated_at timestamptz;
update public.calendar_events set updated_at=created_at where updated_at is null;
alter table public.calendar_events alter column updated_at set default now();
create table if not exists public.kay_device_state (
 user_id uuid not null references auth.users(id) on delete cascade,
 key text not null check (char_length(key) between 1 and 40),
 value text not null check (char_length(value) <= 262144),
 updated_at timestamptz not null default now(),
 primary key (user_id,key)
);
alter table public.kay_device_state enable row level security;
drop policy if exists "users manage their own device state" on public.kay_device_state;
create policy "users manage their own device state"
 on public.kay_device_state for all
 using (auth.uid() = user_id)
 with check (auth.uid() = user_id);
commit;
