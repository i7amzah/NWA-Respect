-- NWA visitor suggestions
-- Run this script once in Supabase Dashboard > SQL Editor.

create table if not exists public.nwa_suggestions (
  id bigint generated always as identity primary key,
  suggestion text not null check (char_length(trim(suggestion)) between 3 and 1000),
  created_at timestamptz not null default now()
);

alter table public.nwa_suggestions enable row level security;

revoke all on table public.nwa_suggestions from anon, authenticated;
grant insert on table public.nwa_suggestions to anon, authenticated;
grant select, delete on table public.nwa_suggestions to authenticated;

drop policy if exists "Public can submit NWA suggestions" on public.nwa_suggestions;
create policy "Public can submit NWA suggestions"
on public.nwa_suggestions
for insert
to anon, authenticated
with check (char_length(trim(suggestion)) between 3 and 1000);

drop policy if exists "Signed-in admins can read NWA suggestions" on public.nwa_suggestions;
create policy "Signed-in admins can read NWA suggestions"
on public.nwa_suggestions
for select
to authenticated
using (auth.uid() is not null);

drop policy if exists "Signed-in admins can delete NWA suggestions" on public.nwa_suggestions;
create policy "Signed-in admins can delete NWA suggestions"
on public.nwa_suggestions
for delete
to authenticated
using (auth.uid() is not null);
