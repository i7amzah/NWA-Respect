-- Private KICK OAuth state and per-channel token storage.
create table if not exists public.nwa_kick_oauth_states (
  state text primary key,
  code_verifier text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.nwa_kick_connections (
  kick_user_id text primary key,
  kick_username text not null,
  encrypted_tokens text not null,
  scopes text[] not null default '{}',
  token_expires_at timestamptz,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.nwa_kick_oauth_states enable row level security;
alter table public.nwa_kick_connections enable row level security;

revoke all on public.nwa_kick_oauth_states from anon, authenticated;
revoke all on public.nwa_kick_connections from anon, authenticated;
grant all on public.nwa_kick_oauth_states to service_role;
grant all on public.nwa_kick_connections to service_role;

create index if not exists nwa_kick_oauth_states_expires_at_idx
  on public.nwa_kick_oauth_states (expires_at);
