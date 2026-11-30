-- Server-only abuse control for handle sign-in. No public access to hashes or counters.
begin;
create table if not exists public.kay_login_attempts (
 bucket text not null,
 window_start timestamptz not null,
 attempts integer not null default 1 check(attempts>0),
 primary key(bucket,window_start)
);
alter table public.kay_login_attempts enable row level security;
revoke all on public.kay_login_attempts from public,anon,authenticated;
grant select,insert,update,delete on public.kay_login_attempts to service_role;
create or replace function public.kay_handle_login_limit(p_ip text,p_handle text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare win timestamptz := to_timestamp(floor(extract(epoch from now())/300)*300);
        ip_attempts integer; id_attempts integer;
begin
 if p_ip !~ '^[a-f0-9]{64}$' or p_handle !~ '^[a-f0-9]{64}$' then return false; end if;
 insert into public.kay_login_attempts(bucket,window_start) values('ip:'||p_ip,win)
 on conflict(bucket,window_start) do update set attempts=public.kay_login_attempts.attempts+1 returning attempts into ip_attempts;
 if ip_attempts>30 then return false; end if;
 insert into public.kay_login_attempts(bucket,window_start) values('id:'||p_handle,win)
 on conflict(bucket,window_start) do update set attempts=public.kay_login_attempts.attempts+1 returning attempts into id_attempts;
 delete from public.kay_login_attempts where window_start<now()-interval '1 day';
 return id_attempts<=10;
end $$;
revoke all on function public.kay_handle_login_limit(text,text) from public,anon,authenticated;
grant execute on function public.kay_handle_login_limit(text,text) to service_role;
commit;
