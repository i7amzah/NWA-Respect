-- NWA KICK chat webhook support. Run once in Supabase SQL Editor.
alter table public.nwa_event_players
  add column if not exists kick_user_id text;

create unique index if not exists nwa_event_players_kick_user_id_uidx
  on public.nwa_event_players(kick_user_id)
  where kick_user_id is not null;

create table if not exists public.nwa_kick_webhook_receipts (
  message_id text primary key,
  received_at timestamptz not null default now()
);

alter table public.nwa_kick_webhook_receipts enable row level security;
revoke all on public.nwa_kick_webhook_receipts from anon, authenticated;
grant all on public.nwa_kick_webhook_receipts to service_role;

-- Keep receipts for a limited period; duplicate deliveries are rejected by the primary key.
create index if not exists nwa_kick_webhook_receipts_received_at_idx
  on public.nwa_kick_webhook_receipts(received_at);
