-- Restrict NWA event and suggestions administration to the two existing NWA admins.
-- Public event participation and public event-config reads remain unchanged.

drop policy if exists "event config admin manage" on public.nwa_event_config;
create policy "event config admin manage" on public.nwa_event_config
for all to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
)) with check ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "event secret admin manage" on public.nwa_event_secret;
create policy "event secret admin manage" on public.nwa_event_secret
for all to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
)) with check ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "event players admin delete" on public.nwa_event_players;
create policy "event players admin delete" on public.nwa_event_players
for delete to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "event players admin update" on public.nwa_event_players;
create policy "event players admin update" on public.nwa_event_players
for update to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
)) with check ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "event answers admin read" on public.nwa_event_answers;
create policy "event answers admin read" on public.nwa_event_answers
for select to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "event answers admin delete" on public.nwa_event_answers;
create policy "event answers admin delete" on public.nwa_event_answers
for delete to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "Signed-in admins can read NWA suggestions" on public.nwa_suggestions;
create policy "Signed-in admins can read NWA suggestions"
on public.nwa_suggestions for select to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
drop policy if exists "Signed-in admins can delete NWA suggestions" on public.nwa_suggestions;
create policy "Signed-in admins can delete NWA suggestions"
on public.nwa_suggestions for delete to authenticated using ((select auth.uid()) in (
  '355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c'::uuid,
  '6db0bfa9-9602-415f-b0da-4bee548b6976'::uuid
));
