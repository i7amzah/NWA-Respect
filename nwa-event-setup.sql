-- NWA Event: run this entire script once in Supabase SQL Editor.
create table if not exists public.nwa_event_config (
  id integer primary key default 1 check (id = 1),
  title text not null default 'تحدي ذكريات NWA',
  active boolean not null default false,
  current_question integer not null default 0,
  run_id uuid not null default gen_random_uuid(),
  questions jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.nwa_event_config add column if not exists run_id uuid not null default gen_random_uuid();

create table if not exists public.nwa_event_secret (
  id integer primary key default 1 check (id = 1),
  answer_keys jsonb not null default '[]'::jsonb
);

create table if not exists public.nwa_event_players (
  id uuid primary key default gen_random_uuid(),
  nickname varchar(24) not null check (char_length(trim(nickname)) between 1 and 24),
  score integer not null default 0 check (score >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.nwa_event_answers (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.nwa_event_players(id) on delete cascade,
  question_index integer not null,
  answer_index integer not null,
  is_correct boolean not null,
  created_at timestamptz not null default now(),
  unique (player_id, question_index)
);

alter table public.nwa_event_config enable row level security;
alter table public.nwa_event_secret enable row level security;
alter table public.nwa_event_players enable row level security;
alter table public.nwa_event_answers enable row level security;

drop policy if exists "event config public read" on public.nwa_event_config;
create policy "event config public read" on public.nwa_event_config
for select to anon, authenticated using (true);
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

drop policy if exists "event players public read" on public.nwa_event_players;
create policy "event players public read" on public.nwa_event_players
for select to anon, authenticated using (true);
drop policy if exists "event players public join" on public.nwa_event_players;
create policy "event players public join" on public.nwa_event_players
for insert to anon, authenticated with check (
  score = 0 and char_length(trim(nickname)) between 1 and 24
);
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

create or replace function public.submit_nwa_event_answer(
  p_player_id uuid,
  p_question_index integer,
  p_answer_index integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cfg public.nwa_event_config%rowtype;
  answer_key integer;
  is_right boolean;
  current_score integer;
begin
  select * into cfg from public.nwa_event_config where id = 1;
  if not found or not cfg.active then
    return jsonb_build_object('ok', false, 'message', 'الفعالية غير نشطة');
  end if;
  if p_question_index <> cfg.current_question or p_question_index < 0
     or p_question_index >= jsonb_array_length(cfg.questions) then
    return jsonb_build_object('ok', false, 'message', 'انتهى وقت هذا السؤال');
  end if;
  if p_answer_index < 0 or p_answer_index > 3 then
    return jsonb_build_object('ok', false, 'message', 'إجابة غير صالحة');
  end if;
  if not exists (select 1 from public.nwa_event_players where id = p_player_id) then
    return jsonb_build_object('ok', false, 'message', 'المشارك غير موجود');
  end if;

  select (answer_keys ->> p_question_index)::integer
    into answer_key from public.nwa_event_secret where id = 1;
  if answer_key is null then
    return jsonb_build_object('ok', false, 'message', 'لم يتم إعداد الإجابة الصحيحة');
  end if;
  is_right := (p_answer_index = answer_key);

  insert into public.nwa_event_answers(player_id, question_index, answer_index, is_correct)
  values (p_player_id, p_question_index, p_answer_index, is_right)
  on conflict (player_id, question_index) do nothing;

  if not found then
    select score into current_score from public.nwa_event_players where id = p_player_id;
    return jsonb_build_object('ok', false, 'duplicate', true, 'score', current_score, 'message', 'تم تسجيل إجابتك مسبقاً');
  end if;

  if is_right then
    update public.nwa_event_players set score = score + 1 where id = p_player_id returning score into current_score;
  else
    select score into current_score from public.nwa_event_players where id = p_player_id;
  end if;
  return jsonb_build_object('ok', true, 'correct', is_right, 'score', current_score);
end;
$$;

grant execute on function public.submit_nwa_event_answer(uuid, integer, integer) to anon, authenticated;
grant select on public.nwa_event_config, public.nwa_event_players to anon, authenticated;
grant insert on public.nwa_event_players to anon, authenticated;
grant select, insert, update, delete on public.nwa_event_config, public.nwa_event_secret to authenticated;
grant select, delete on public.nwa_event_answers to authenticated;
grant delete, update on public.nwa_event_players to authenticated;

insert into public.nwa_event_config(id, title, questions) values
(1, 'تحدي ذكريات NWA', '[
 {"text":"شو كان اسم المجموعة قبل تغيير الاسم إلى NWA؟","options":["البرازيليين","الفرسان","Respect","اسم آخر"]},
 {"text":"شو كان لون اللباس الموحد في فترة البرازيليين؟","options":["الأسود والرصاصي","الأخضر","الأزرق","الأحمر"]},
 {"text":"أي ألوان اعتمدتها NWA بعد تغيير الاسم؟","options":["الأحمر والأبيض","الأزرق والأسود","الأسود والرصاصي","الأخضر والأصفر"]},
 {"text":"شو اسم المجموعة الحالي؟","options":["NWA","البرازيليين","Respect","S2S"]}
]'::jsonb)
on conflict (id) do nothing;
insert into public.nwa_event_secret(id, answer_keys) values (1, '[0,1,2,0]'::jsonb)
on conflict (id) do nothing;

do $$
begin
  alter publication supabase_realtime add table public.nwa_event_config;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.nwa_event_players;
exception when duplicate_object then null;
end $$;
