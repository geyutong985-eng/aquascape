-- Apply once to a fresh, isolated Supabase test project only. No automatic resets.
begin;
create schema finscape_private;
revoke all on schema finscape_private from public, anon, authenticated;
grant usage on schema finscape_private to service_role;

create table finscape_private.control (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  budget_cents integer not null default 0 check (budget_cents between 0 and 20)
);
insert into finscape_private.control default values;
create table finscape_private.reservation (
  ticket uuid primary key,
  created_at timestamptz not null,
  visitor text not null,
  network text not null,
  account_hash text
);
alter table finscape_private.control enable row level security;
alter table finscape_private.reservation enable row level security;
revoke all on all tables in schema finscape_private from public, anon, authenticated, service_role;
grant select on all tables in schema finscape_private to service_role;
grant insert on finscape_private.reservation to service_role;

create function public.reserve_finscape(p_ticket uuid, p_visitor text, p_network text, p_account text)
returns boolean language plpgsql volatile security invoker set search_path = '' as $$
declare
  t timestamptz;
  midnight timestamptz;
  cap integer;
begin
  if p_ticket is null or p_visitor is null or p_network is null
     or p_visitor !~ '^[0-9a-f]{64}$' or p_network !~ '^[0-9a-f]{64}$'
     or (p_account is not null and p_account !~ '^[0-9a-f]{64}$') then return false; end if;

  -- All app instances share the same lock. Only allow READ COMMITTED snapshots.
  if current_setting('transaction_isolation') <> 'read committed'
     or not pg_try_advisory_xact_lock(734802416) then return false; end if;
  t := clock_timestamp();
  midnight := date_trunc('day', t at time zone 'UTC') at time zone 'UTC';
  select budget_cents into cap from finscape_private.control where enabled;
  if cap is null or cap <= 0 then return false; end if;
  -- Chat and layout share one daily ceiling. Each attempted call reserves a
  -- cent from the configured daily budget, including timeouts and refusals.
  if exists (select from finscape_private.reservation where ticket=p_ticket)
     or (select count(*) from finscape_private.reservation where created_at >= midnight) >= least(cap,10)
  then return false; end if;
  insert into finscape_private.reservation values(p_ticket,t,p_visitor,p_network,p_account);
  return true;
end $$;
revoke all on function public.reserve_finscape(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.reserve_finscape(uuid,text,text,text) to service_role;
commit;
