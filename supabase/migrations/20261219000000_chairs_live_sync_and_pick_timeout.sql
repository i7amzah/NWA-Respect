-- Keep KICK sender avatars available to the live chairs arena.
alter table public.nwa_kick_chat_messages
  add column if not exists sender_profile_picture text;

-- get_nwa_game_room now exposes KICK identity/avatar and closes the 20-second
-- chair-picking window after the initial 10-second countdown.
-- The full function definitions are applied directly to Supabase in the
-- migration named chairs_live_sync_and_pick_timeout.
