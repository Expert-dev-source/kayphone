-- Recovery codes: hash only, server-only. No email needed.
begin;
create table if not exists public.kay_recovery_codes (
 user_id uuid primary key references auth.users(id) on delete cascade,
 code_hash text not null,
 created_at timestamptz not null default now(),
 failed_attempts integer not null default 0,
 locked_until timestamptz
);
alter table public.kay_recovery_codes enable row level security;
revoke all on public.kay_recovery_codes from public,anon,authenticated;
grant select,insert,update,delete on public.kay_recovery_codes to service_role;
commit;
