-- KICK username-only room support: one active channel, official chat webhooks, public read-only chat.
create table if not exists public.nwa_kick_channels (
  kick_user_id text primary key,
  kick_username text not null,
  active_for_room boolean not null default false,
  last_subscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists nwa_kick_channels_username_lower_uidx
  on public.nwa_kick_channels (lower(kick_username));

alter table public.nwa_kick_channels enable row level security;
revoke all on public.nwa_kick_channels from anon, authenticated;
grant all on public.nwa_kick_channels to service_role;

create table if not exists public.nwa_kick_chat_messages (
  kick_message_id text primary key,
  kick_user_id text not null,
  channel_username text not null,
  sender_user_id text,
  sender_username text not null default 'مستخدم',
  content text not null,
  sent_at timestamptz,
  received_at timestamptz not null default now()
);

create index if not exists nwa_kick_chat_messages_channel_received_idx
  on public.nwa_kick_chat_messages (kick_user_id, received_at desc);

alter table public.nwa_kick_chat_messages enable row level security;
revoke all on public.nwa_kick_chat_messages from anon, authenticated;
grant select on public.nwa_kick_chat_messages to anon, authenticated;
grant all on public.nwa_kick_chat_messages to service_role;

drop policy if exists nwa_kick_chat_messages_public_read on public.nwa_kick_chat_messages;
create policy nwa_kick_chat_messages_public_read
  on public.nwa_kick_chat_messages for select to anon, authenticated
  using (true);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'nwa_kick_chat_messages'
     ) then
    execute 'alter publication supabase_realtime add table public.nwa_kick_chat_messages';
  end if;
end $$;
