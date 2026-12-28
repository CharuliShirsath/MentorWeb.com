-- Run this once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists public.site_data (
  key text primary key,
  value jsonb not null
);

-- Only the website's secret key may read or change this table.
alter table public.site_data enable row level security;
revoke all on public.site_data from anon, authenticated;
grant select, insert, update, delete on public.site_data to service_role;
