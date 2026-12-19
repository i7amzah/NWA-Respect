-- KICK profile images and server-authoritative chairs round timing.
alter table public.nwa_kick_chat_messages
  add column if not exists sender_profile_picture text;

create or replace function public.get_nwa_game_room(p_room_code text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_room public.nwa_game_rooms%rowtype;
  v_players jsonb;
  v_question jsonb;
  v_active integer;
  v_next_seats integer;
  v_taken integer;
begin
  select * into v_room from public.nwa_game_rooms
  where code=upper(trim(p_room_code));
  if not found then return jsonb_build_object('ok',false,'message','الغرفة غير موجودة'); end if;

  if v_room.game_type='chairs' then
    select * into v_room from public.nwa_game_rooms where id=v_room.id for update;
    if not found then return jsonb_build_object('ok',false,'message','الغرفة غير موجودة'); end if;
  end if;

  -- Ten-second countdown, then a twenty-second window to reserve a chair.
  if v_room.game_type='chairs' and v_room.status='active'
     and v_room.chair_round_completed_at is null
     and v_room.chair_selection_opens_at is not null
     and clock_timestamp() >= v_room.chair_selection_opens_at + interval '20 seconds' then
    select count(*) into v_taken
    from jsonb_array_elements(coalesce(v_room.chair_picks,'[]'::jsonb));
    if v_taken > 0 then
      update public.nwa_game_players p set eliminated=true
      where p.room_id=v_room.id and not p.eliminated
        and not exists (
          select 1 from jsonb_array_elements(coalesce(v_room.chair_picks,'[]'::jsonb)) x
          where x->>'kick_user_id'=p.kick_user_id
        );
    end if;
    update public.nwa_game_rooms
    set chair_round_completed_at=clock_timestamp(),updated_at=clock_timestamp()
    where id=v_room.id and chair_round_completed_at is null
    returning * into v_room;
  end if;

  if v_room.game_type='chairs' and v_room.status='active'
     and v_room.chair_round_completed_at is not null
     and clock_timestamp() >= v_room.chair_round_completed_at + interval '4 seconds' then
    select count(*) into v_active from public.nwa_game_players
    where room_id=v_room.id and not eliminated;
    if v_active <= 1 then
      update public.nwa_game_rooms
      set status='finished',chair_selection_opens_at=null,updated_at=clock_timestamp()
      where id=v_room.id returning * into v_room;
    else
      v_next_seats := v_active - 1;
      update public.nwa_game_rooms
      set chair_round=chair_round+1,
          chair_numbers=(select coalesce(jsonb_agg(n order by random()),'[]'::jsonb)
                         from (select n from generate_series(1,99) n order by random() limit v_next_seats) s),
          chair_picks='[]'::jsonb,chair_round_completed_at=null,
          chair_selection_opens_at=clock_timestamp()+interval '10 seconds',
          updated_at=clock_timestamp()
      where id=v_room.id returning * into v_room;
    end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',x.id,
    'nickname',x.nickname,
    'kick_username',(select nullif(m.sender_username,'') from public.nwa_kick_chat_messages m
      where m.sender_user_id=x.kick_user_id order by m.sent_at desc limit 1),
    'kick_user_id',x.kick_user_id,
    'avatar_url',(select nullif(m.sender_profile_picture,'') from public.nwa_kick_chat_messages m
      where m.sender_user_id=x.kick_user_id and m.sender_profile_picture is not null
        and m.sender_profile_picture<>'' order by m.sent_at desc limit 1),
    'score',x.score,'eliminated',x.eliminated,'number',x.player_number
  ) order by x.joined_at),'[]'::jsonb)
  into v_players
  from (
    select p.*,row_number() over(order by p.joined_at,p.id)::integer as player_number
    from public.nwa_game_players p where p.room_id=v_room.id
  ) x;

  v_question := case when v_room.game_type in ('general','flags','animals','football','fastest')
    then v_room.questions -> v_room.current_question else null end;

  return jsonb_build_object(
    'ok',true,'code',v_room.code,'title',v_room.title,'game_type',v_room.game_type,
    'status',v_room.status,'current_question',v_room.current_question,
    'question_count',jsonb_array_length(v_room.questions),'question',v_question,'players',v_players,
    'active_count',(select count(*) from public.nwa_game_players where room_id=v_room.id and not eliminated),
    'draw_picker_id',v_room.draw_picker_id,'draw_turn',v_room.draw_turn,
    'chair_round',v_room.chair_round,'chair_numbers',v_room.chair_numbers,'chair_picks',v_room.chair_picks,
    'chair_round_completed_at',v_room.chair_round_completed_at,
    'chair_selection_opens_at',v_room.chair_selection_opens_at
  );
end
$function$;

create or replace function public.submit_nwa_chair_choice(
  p_room_code text,p_kick_user_id text,p_nickname text,p_chair_number integer
)
returns jsonb
language plpgsql
security definer
set search_path to 'public','pg_temp'
as $function$
declare
  v_room public.nwa_game_rooms%rowtype;
  v_player public.nwa_game_players%rowtype;
  v_needed integer;
  v_taken integer;
  v_active integer;
begin
  select * into v_room from public.nwa_game_rooms
  where code=upper(trim(p_room_code)) and game_type='chairs' for update;
  if not found or v_room.status<>'active' then
    return jsonb_build_object('ok',false,'message','جولة الكراسي غير نشطة');
  end if;
  if v_room.chair_round_completed_at is not null then
    return jsonb_build_object('ok',false,'message','اكتملت الجولة، انتظر الجولة التالية');
  end if;
  if v_room.chair_selection_opens_at is not null
     and clock_timestamp()<v_room.chair_selection_opens_at then
    return jsonb_build_object('ok',false,'message','انتظر انتهاء المؤقّت قبل اختيار الكرسي');
  end if;
  if v_room.chair_selection_opens_at is not null
     and clock_timestamp()>=v_room.chair_selection_opens_at+interval '20 seconds' then
    return jsonb_build_object('ok',false,'message','انتهى وقت حجز الكراسي');
  end if;
  if p_chair_number is null or not (v_room.chair_numbers @> to_jsonb(p_chair_number)) then
    return jsonb_build_object('ok',false,'message','رقم الكرسي غير موجود في هذه الجولة');
  end if;

  select * into v_player from public.nwa_game_players
  where room_id=v_room.id and kick_user_id=trim(p_kick_user_id) and not eliminated for update;
  if not found then return jsonb_build_object('ok',false,'message','اكتب دخول أولاً للمشاركة'); end if;
  if exists(select 1 from jsonb_array_elements(v_room.chair_picks) x where x->>'kick_user_id'=trim(p_kick_user_id)) then
    return jsonb_build_object('ok',false,'message','تم تسجيل اختيارك بالفعل');
  end if;
  if exists(select 1 from jsonb_array_elements(v_room.chair_picks) x where (x->>'chair_number')::integer=p_chair_number) then
    return jsonb_build_object('ok',false,'message','هذا الكرسي تم اختياره، جرّب رقماً آخر');
  end if;

  update public.nwa_game_rooms
  set chair_picks=chair_picks||jsonb_build_array(jsonb_build_object(
    'kick_user_id',trim(p_kick_user_id),'nickname',left(trim(p_nickname),24),'chair_number',p_chair_number
  )),updated_at=now()
  where id=v_room.id returning * into v_room;

  select count(*) into v_active from public.nwa_game_players where room_id=v_room.id and not eliminated;
  select count(*) into v_taken from jsonb_array_elements(v_room.chair_picks);
  v_needed:=least(jsonb_array_length(v_room.chair_numbers),v_active);
  if v_taken>=v_needed then
    update public.nwa_game_players p set eliminated=true
    where p.room_id=v_room.id and not p.eliminated
      and not exists(select 1 from jsonb_array_elements(v_room.chair_picks) x where x->>'kick_user_id'=p.kick_user_id);
    update public.nwa_game_rooms set chair_round_completed_at=now(),updated_at=now() where id=v_room.id;
  end if;
  return jsonb_build_object('ok',true,'chair_number',p_chair_number,'taken',v_taken,'needed',v_needed,
    'round_complete',v_taken>=v_needed);
end
$function$;
