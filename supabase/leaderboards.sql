-- Leaderboards for the daily ride, the speed tests, the games and practice time. Run in the Supabase SQL editor after schema.sql. Safe to rerun; results are kept.
-- Nobody is on a leaderboard until they choose to join. Leaving takes their results away again.
create table if not exists public.ride_riders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  hidden boolean not null default false
);
create table if not exists public.ride_results (
  user_id uuid not null references public.ride_riders(user_id) on delete cascade,
  day date not null,
  wpm numeric(5,1) not null check (wpm > 0 and wpm <= 230),
  accuracy numeric(4,1) not null check (accuracy between 80 and 100),
  ridden_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists ride_results_day_idx on public.ride_results (day, wpm desc);
-- The first 8 characters of the md5 of each day's text, from 30 December 2026 on. "npm test -- --write-rides" renews this list.
create table if not exists public.ride_texts (day date primary key, mark text not null);

-- No policies on purpose: the tables can only be reached through the functions below.
alter table public.ride_riders enable row level security;
alter table public.ride_results enable row level security;
alter table public.ride_texts enable row level security;
revoke all on public.ride_riders, public.ride_results, public.ride_texts from anon, authenticated;

create or replace function public.ride_board(p_period text, p_day date) returns jsonb
language sql stable security definer set search_path = '' as $$
  with scores as (
    select r.user_id, sum(r.wpm) as score, round(avg(r.accuracy), 1) as accuracy, count(*) as days, max(r.ridden_at) as last_ride
    from public.ride_results r join public.ride_riders p on p.user_id = r.user_id and not p.hidden
    where case when p_period = 'week' then r.day between date_trunc('week', p_day)::date and date_trunc('week', p_day)::date + 6 else r.day = p_day end
    group by r.user_id
  ), placed as (
    select rank() over (order by s.score desc, s.accuracy desc) as place, s.*, n.username, coalesce(s.user_id = auth.uid(), false) as me
    from scores s join public.profiles n on n.id = s.user_id
  ), listed as (
    select place, last_ride, me, jsonb_build_object('place', place, 'name', username, 'score', score, 'accuracy', accuracy, 'days', days, 'me', me) as line from placed
  )
  select jsonb_build_object(
    'joined', exists (select 1 from public.ride_riders where user_id = auth.uid()),
    'riders', (select count(*) from listed),
    'rows', coalesce((select jsonb_agg(line order by place, last_ride) from (select * from listed order by place, last_ride limit 20) top), '[]'::jsonb),
    'mine', (select line from listed where me)
  );
$$;

-- Every board, with the name its runs are saved under and what cannot be real. "npm test -- --write-boards" renews the lists below.
create table if not exists public.boards (id text primary key, kind text not null, unit text not null, mode text not null, most numeric not null, per_second numeric not null, accuracy numeric not null);
create table if not exists public.board_words (word text primary key);
-- The best result of each rider on each board and day (days change at midnight UTC). For practice: the minutes of that day.
create table if not exists public.board_results (
  user_id uuid not null references public.ride_riders(user_id) on delete cascade,
  board text not null references public.boards(id) on delete cascade,
  day date not null,
  score numeric(10,1) not null,
  accuracy numeric(4,1),
  primary key (user_id, board, day)
);
create index if not exists board_results_board_idx on public.board_results (board, day, score desc);
alter table public.boards enable row level security;
alter table public.board_words enable row level security;
alter table public.board_results enable row level security;
revoke all on public.boards, public.board_words, public.board_results from anon, authenticated;

-- boards:start
insert into public.boards(id, kind, unit, mode, most, per_second, accuracy) values
  ('daily', 'none', 'speed', '', 230, 0, 80),
  ('practice', 'none', 'minutes', '', 240, 0, 0),
  ('test-15', 'test', 'speed', 'Simple English · 15s', 230, 0, 80),
  ('test-30', 'test', 'speed', 'Simple English · 30s', 230, 0, 80),
  ('test-60', 'test', 'speed', 'Simple English · 60s', 230, 0, 80),
  ('test-120', 'test', 'speed', 'Simple English · 120s', 230, 0, 80),
  ('test-300', 'test', 'speed', 'Simple English · 300s', 230, 0, 80),
  ('words-10', 'test', 'speed', 'Simple English · 10 words', 230, 0, 80),
  ('words-25', 'test', 'speed', 'Simple English · 25 words', 230, 0, 80),
  ('words-50', 'test', 'speed', 'Simple English · 50 words', 230, 0, 80),
  ('words-100', 'test', 'speed', 'Simple English · 100 words', 230, 0, 80),
  ('ride-walk', 'game', 'score', 'Wild Ride · Trail', 1000000, 400, 0),
  ('ride-trot', 'game', 'score', 'Wild Ride · Meadow', 1000000, 400, 0),
  ('ride-canter', 'game', 'score', 'Wild Ride · Forest', 1000000, 400, 0),
  ('ride-gallop', 'game', 'score', 'Wild Ride · Wild', 1000000, 400, 0),
  ('comet-walk', 'game', 'score', 'Comet Watch · Cadet', 1000000, 400, 0),
  ('comet-trot', 'game', 'score', 'Comet Watch · Pilot', 1000000, 400, 0),
  ('comet-canter', 'game', 'score', 'Comet Watch · Captain', 1000000, 400, 0),
  ('comet-gallop', 'game', 'score', 'Comet Watch · Admiral', 1000000, 400, 0),
  ('bullseye-walk', 'game', 'score', 'Bullseye · 18 metres', 100, 0, 0),
  ('bullseye-trot', 'game', 'score', 'Bullseye · 30 metres', 100, 0, 0),
  ('bullseye-canter', 'game', 'score', 'Bullseye · 50 metres', 100, 0, 0),
  ('bullseye-gallop', 'game', 'score', 'Bullseye · 70 metres', 100, 0, 0),
  ('tower-walk', 'game', 'score', 'Sky Tower · Calm', 1000000, 400, 0),
  ('tower-trot', 'game', 'score', 'Sky Tower · Breeze', 1000000, 400, 0),
  ('tower-canter', 'game', 'score', 'Sky Tower · Wind', 1000000, 400, 0),
  ('tower-gallop', 'game', 'score', 'Sky Tower · Storm', 1000000, 400, 0),
  ('flight-walk', 'game', 'score', 'Ring Flight · First flight', 4000, 0, 0),
  ('flight-trot', 'game', 'score', 'Ring Flight · Island hop', 4000, 0, 0),
  ('flight-canter', 'game', 'score', 'Ring Flight · Trade wind', 4000, 0, 0),
  ('flight-gallop', 'game', 'score', 'Ring Flight · Head wind', 4000, 0, 0),
  ('lanterns-walk', 'game', 'score', 'Lantern Lake · from three', 8500, 0, 0),
  ('lanterns-trot', 'game', 'score', 'Lantern Lake · from four', 8500, 0, 0),
  ('lanterns-canter', 'game', 'score', 'Lantern Lake · from five', 8500, 0, 0),
  ('lanterns-gallop', 'game', 'score', 'Lantern Lake · from six', 8500, 0, 0),
  ('reflex-words-easy', 'game', 'score', 'Keyboard Defender · Words · easy', 12000, 200, 0),
  ('reflex-words-normal', 'game', 'score', 'Keyboard Defender · Words · normal', 12000, 200, 0),
  ('reflex-words-hard', 'game', 'score', 'Keyboard Defender · Words · hard', 12000, 200, 0),
  ('reflex-letters-easy', 'game', 'score', 'Keyboard Defender · Single keys · easy · all letters', 12000, 200, 0),
  ('reflex-letters-normal', 'game', 'score', 'Keyboard Defender · Single keys · normal · all letters', 12000, 200, 0),
  ('reflex-letters-hard', 'game', 'score', 'Keyboard Defender · Single keys · hard · all letters', 12000, 200, 0),
  ('reflex-grid-easy', 'game', 'score', 'Keyboard Defender · Signals · easy', 12000, 200, 0),
  ('reflex-grid-normal', 'game', 'score', 'Keyboard Defender · Signals · normal', 12000, 200, 0),
  ('reflex-grid-hard', 'game', 'score', 'Keyboard Defender · Signals · hard', 12000, 200, 0),
  ('race', 'game', 'speed', 'Typing Grand Prix · %', 230, 0, 80),
  ('kingdom-1', 'game', 'speed', 'Kingdom Trail · Home Grove', 230, 0, 95),
  ('kingdom-2', 'game', 'speed', 'Kingdom Trail · River Crossing', 230, 0, 95),
  ('kingdom-3', 'game', 'speed', 'Kingdom Trail · Mountain Pass', 230, 0, 95),
  ('kingdom-4', 'game', 'speed', 'Kingdom Trail · Lantern Town', 230, 0, 95),
  ('kingdom-5', 'game', 'speed', 'Kingdom Trail · The Citadel', 230, 0, 95),
  ('jump-walk', 'game', 'score', 'Clear Round · Walk', 3200, 0, 0),
  ('jump-trot', 'game', 'score', 'Clear Round · Trot', 3200, 0, 0),
  ('jump-canter', 'game', 'score', 'Clear Round · Canter', 3200, 0, 0),
  ('jump-gallop', 'game', 'score', 'Clear Round · Gallop', 3200, 0, 0),
  ('rhythm-60', 'game', 'score', 'Rhythm Trail · 60 beats a minute', 2400, 0, 0),
  ('rhythm-90', 'game', 'score', 'Rhythm Trail · 90 beats a minute', 2400, 0, 0),
  ('rhythm-120', 'game', 'score', 'Rhythm Trail · 120 beats a minute', 2400, 0, 0),
  ('rhythm-160', 'game', 'score', 'Rhythm Trail · 160 beats a minute', 2400, 0, 0),
  ('proofreader', 'game', 'score', 'Proofreader', 800, 0, 0),
  ('vault-easy', 'game', 'score', 'Symbol Vault · easy', 800, 0, 0),
  ('vault-normal', 'game', 'score', 'Symbol Vault · normal', 800, 0, 0),
  ('vault-hard', 'game', 'score', 'Symbol Vault · hard', 800, 0, 0),
  ('garden', 'game', 'score', 'Key Garden', 3000, 0, 0),
  ('dispatch', 'game', 'score', 'Dispatch Desk', 3000, 0, 0),
  ('flashback-4', 'game', 'score', 'Flashback · from 4 words', 3000, 0, 0),
  ('flashback-7', 'game', 'score', 'Flashback · from 7 words', 3000, 0, 0),
  ('flashback-10', 'game', 'score', 'Flashback · from 10 words', 3000, 0, 0),
  ('dictation-everyday', 'game', 'score', 'Dictation · Everyday words', 1000, 0, 0),
  ('dictation-tricky', 'game', 'score', 'Dictation · Tricky spellings', 1000, 0, 0),
  ('dictation-sentences', 'game', 'score', 'Dictation · Sentences', 1000, 0, 0),
  ('checkout-counts', 'game', 'score', 'Checkout · Counts', 6000, 0, 0),
  ('checkout-prices', 'game', 'score', 'Checkout · Prices', 6000, 0, 0),
  ('checkout-codes', 'game', 'score', 'Checkout · Codes', 6000, 0, 0),
  ('shortcuts-windows', 'game', 'score', 'Shortcut School · Windows', 2400, 0, 0),
  ('shortcuts-mac', 'game', 'score', 'Shortcut School · Mac', 2400, 0, 0)
on conflict (id) do update set kind = excluded.kind, unit = excluded.unit, mode = excluded.mode, most = excluded.most, per_second = excluded.per_second, accuracy = excluded.accuracy;
insert into public.board_words(word) select unnest(string_to_array('the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us great between need large under never each right move where house world still high every name keep should start city earth eyes light life head hand long story thing place point found home small part old line turn few end show kind why help put left same tell does set three much side own big must such off try ask change follow spell air away animal answer study learn plant cover food sun four thought let cross hard near add number open seem next white children begin got walk example paper group always music those both mark often letter until', ' ')) on conflict do nothing;
-- boards:end

-- What a saved run is worth on a board, or nothing when there is no board for it or it cannot be real.
create or replace function public.board_score(p_kind text, p_mode text, p_data jsonb) returns table (board text, score numeric, accuracy numeric)
language plpgsql stable security definer set search_path = '' as $$
declare b public.boards; spent numeric; keys integer; total numeric; correct numeric; exact numeric; middle numeric; kinds integer; quickest numeric; summed numeric; known numeric; own text := p_data->'replay'->>'text';
begin
  if coalesce(p_data->>'outcome', '') not in ('completed', 'failed') then return; end if;
  select * into b from public.boards where kind = p_kind and p_mode like mode limit 1;
  if not found then return; end if;
  exact := (p_data->>'accuracy')::numeric;
  if exact < 0 or exact > 100 or (b.accuracy > 0 and (exact is null or exact < b.accuracy)) then return; end if;
  if p_kind = 'test' then
    if p_data->>'outcome' <> 'completed' then return; end if;
    keys := char_length(p_data->'replay'->>'keys'); total := (p_data->'replay'->>'total')::numeric; correct := (p_data->>'correctChars')::numeric;
    if own is null or keys is null or keys > 20000 or total is null or total <= 0 or correct is null or correct > keys + 1 or jsonb_typeof(p_data->'replay'->'gaps') is distinct from 'array' then return; end if;
    if jsonb_array_length(p_data->'replay'->'gaps') <> keys then return; end if;
    -- The length asked for has to be the length ridden.
    if b.id like 'test-%' and abs(total - substr(b.id, 6)::numeric * 1000) > 1500 then return; end if;
    if b.id like 'words-%' and (cardinality(string_to_array(own, ' ')) < substr(b.id, 7)::integer or correct < char_length(own) * 0.8) then return; end if;
    select sum(g), min(g), percentile_cont(0.5) within group (order by g), count(distinct g) into summed, quickest, middle, kinds from (select value::numeric as g from jsonb_array_elements_text(p_data->'replay'->'gaps')) gaps;
    if quickest < 0 or summed > total + 2000 or middle < 25 or kinds < 12 then return; end if;
    select avg((w.word is not null)::integer) into known from unnest(string_to_array(own, ' ')) t(word) left join public.board_words w on w.word = t.word;
    if known < 0.9 then return; end if;
    board := b.id; score := round(correct / 5 / (total / 60000), 1); accuracy := round(exact, 1);
  else
    spent := (p_data->>'activeSeconds')::numeric;
    if spent is null or spent < 5 or spent > 7200 then return; end if;
    if b.unit = 'speed' and p_data->>'outcome' <> 'completed' then return; end if;
    board := b.id; accuracy := round(exact, 1); score := round((p_data->>case when b.unit = 'speed' then 'wpm' else 'score' end)::numeric, case when b.unit = 'speed' then 1 else 0 end);
    if b.per_second > 0 and score > b.per_second * spent then return; end if;
  end if;
  if score is null or score <= 0 or score > b.most then return; end if;
  return next;
end;
$$;

create or replace function public.board_count(p_user uuid, p_kind text, p_mode text, p_at timestamptz, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare own_day date := (p_at at time zone 'utc')::date; minutes numeric;
begin
  if p_at > now() + interval '10 minutes' then return; end if;
  insert into public.board_results as old (user_id, board, day, score, accuracy)
  select p_user, s.board, own_day, s.score, s.accuracy from public.board_score(p_kind, p_mode, p_data) s
  on conflict (user_id, board, day) do update set score = excluded.score, accuracy = excluded.accuracy
  where (excluded.score, coalesce(excluded.accuracy, 0)) > (old.score, coalesce(old.accuracy, 0));
  if coalesce(p_data->>'outcome', '') = 'completed' then
    minutes := round(least(coalesce((p_data->>'activeSeconds')::numeric, (p_data->>'elapsedMs')::numeric / 1000, 0), 1800) / 60, 1);
    if minutes > 0 then
      insert into public.board_results as old (user_id, board, day, score) values (p_user, 'practice', own_day, minutes)
      on conflict (user_id, board, day) do update set score = least(240, old.score + excluded.score);
    end if;
  end if;
end;
$$;

-- Counts each run as it is saved. Whatever goes wrong here, the run itself is always kept.
create or replace function public.board_on_save() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.ride_riders where user_id = new.user_id) then
    begin perform public.board_count(new.user_id, new.kind, new.mode, new.occurred_at, new.data);
    exception when others then null; end;
  end if;
  return null;
end;
$$;
drop trigger if exists board_on_save on public.typing_sessions;
create trigger board_on_save after insert on public.typing_sessions for each row execute function public.board_on_save();

-- Works out all results of one rider again from the runs they have saved.
create or replace function public.board_rebuild(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare run record;
begin
  delete from public.board_results where user_id = p_user;
  for run in select kind, mode, occurred_at, data from public.typing_sessions where user_id = p_user loop
    begin perform public.board_count(p_user, run.kind, run.mode, run.occurred_at, run.data);
    exception when others then null; end;
  end loop;
end;
$$;

create or replace function public.ride_join(p_join boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_join then
    insert into public.ride_riders(user_id) values (auth.uid()) on conflict do nothing;
    if found then perform public.board_rebuild(auth.uid()); end if;
  -- Someone who was hidden stays hidden, so leaving and joining again does not undo it.
  else
    delete from public.ride_results where user_id = auth.uid();
    delete from public.board_results where user_id = auth.uid();
    delete from public.ride_riders where user_id = auth.uid() and not hidden;
  end if;
end;
$$;

-- The results of a period, one line for each rider on each board. The daily ride and practice add up days; other boards keep the best.
create or replace function public.board_places(p_period text, p_day date, p_board text) returns table (board text, user_id uuid, username text, score numeric, accuracy numeric, days bigint, last_day date, place bigint, riders bigint)
language sql stable security definer set search_path = '' as $$
  with span as (select case p_period when 'day' then p_day when 'week' then date_trunc('week', p_day)::date else date '2000-01-01' end as first, case p_period when 'day' then p_day when 'week' then date_trunc('week', p_day)::date + 6 else date '2100-01-01' end as last),
  results as (
    select r.board, r.user_id, r.day, r.score, r.accuracy from public.board_results r, span where r.day between span.first and span.last and (p_board is null or r.board = p_board)
    union all
    select 'daily', r.user_id, r.day, r.wpm, r.accuracy from public.ride_results r, span where r.day between span.first and span.last and (p_board is null or p_board = 'daily')
  ), added as (
    select r.board, r.user_id, sum(r.score) as score, round(avg(r.accuracy), 1) as accuracy, count(*) as days, max(r.day) as last_day from results r where r.board in ('daily', 'practice') group by r.board, r.user_id
    union all
    select * from (select distinct on (r.board, r.user_id) r.board, r.user_id, r.score, r.accuracy, count(*) over (partition by r.board, r.user_id) as days, r.day from results r where r.board not in ('daily', 'practice') order by r.board, r.user_id, r.score desc, r.accuracy desc nulls last, r.day) best
  )
  select a.board, a.user_id, n.username, a.score, a.accuracy, a.days, a.last_day, rank() over (partition by a.board order by a.score desc, a.accuracy desc nulls last), count(*) over (partition by a.board)
  from added a join public.ride_riders p on p.user_id = a.user_id and not p.hidden join public.profiles n on n.id = a.user_id;
$$;

create or replace function public.leaderboard(p_board text, p_period text, p_day date, p_from integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  with placed as (
    select p.place, p.username, p.last_day, coalesce(p.user_id = auth.uid(), false) as me,
      jsonb_build_object('place', p.place, 'name', p.username, 'score', p.score, 'accuracy', p.accuracy, 'days', p.days, 'day', p.last_day, 'me', coalesce(p.user_id = auth.uid(), false)) as line
    from public.board_places(p_period, p_day, p_board) p
  )
  select jsonb_build_object(
    'joined', exists (select 1 from public.ride_riders where user_id = auth.uid()),
    'riders', (select count(*) from placed),
    'rows', coalesce((select jsonb_agg(line order by place, last_day, username) from (select * from placed order by place, last_day, username limit 50 offset greatest(0, p_from)) page), '[]'::jsonb),
    'mine', (select line from placed where me)
  );
$$;

-- Who leads each board, and where you stand on it.
create or replace function public.leaders(p_period text, p_day date) returns jsonb
language sql stable security definer set search_path = '' as $$
  with placed as (select * from public.board_places(p_period, p_day, null))
  select jsonb_build_object(
    'joined', exists (select 1 from public.ride_riders where user_id = auth.uid()),
    'boards', coalesce((select jsonb_agg(row) from (
      select jsonb_build_object('board', t.board, 'name', t.username, 'score', t.score, 'riders', t.riders, 'mine', (select m.place from placed m where m.board = t.board and m.user_id = auth.uid())) as row
      from (select distinct on (board) * from placed order by board, place, last_day, username) t) x), '[]'::jsonb)
  );
$$;

revoke execute on function public.board_score(text, text, jsonb), public.board_count(uuid, text, text, timestamptz, jsonb), public.board_on_save(), public.board_rebuild(uuid), public.board_places(text, date, text), public.leaderboard(text, text, date, integer), public.leaders(text, date) from public, anon, authenticated;
grant execute on function public.leaderboard(text, text, date, integer), public.leaders(text, date) to anon, authenticated;

-- Takes the recording of a run, works out the speed itself, and keeps the best run of the day.
-- Returns why a run does not count, or null. This stops impossible results, not a patient cheat.
create or replace function public.ride_enter(p_day date, p_text text, p_keys text, p_gaps integer[], p_total integer, p_correct integer, p_accuracy numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare typed integer := char_length(p_keys); speed numeric; middle numeric; kinds integer; spent bigint; quickest integer;
begin
  if auth.uid() is null or not exists (select 1 from public.ride_riders where user_id = auth.uid()) then return 'not-joined'; end if;
  -- A day begins and ends at a different moment around the world.
  if p_day is null or p_day not between (now() at time zone 'utc' - interval '12 hours')::date and (now() at time zone 'utc' + interval '14 hours')::date then return 'old-day'; end if;
  if p_text is null or char_length(p_text) > 5000 or not exists (select 1 from public.ride_texts t where t.day = p_day and t.mark = left(md5(p_text), 8)) then return 'other-text'; end if;
  if p_accuracy is null or p_accuracy < 80 or p_accuracy > 100 then return 'accuracy'; end if;
  if p_correct is null or p_correct < char_length(p_text) * 0.8 then return 'unfinished'; end if;
  if p_correct > char_length(p_text) + 1 or typed is null or typed > 8000 or typed < p_correct - 1 or p_total is null or p_total <= 0 or cardinality(p_gaps) is distinct from typed then return 'recording'; end if;
  select sum(g), min(g), percentile_cont(0.5) within group (order by g), count(distinct g) into spent, quickest, middle, kinds from unnest(p_gaps) g;
  speed := round(p_correct / 5.0 / (p_total / 60000.0), 1);
  if quickest is null or quickest < 0 or abs(spent - p_total) > 2000 or middle < 25 or kinds < 12 or speed > 230 or speed <= 0 then return 'recording'; end if;
  insert into public.ride_results as old (user_id, day, wpm, accuracy) values (auth.uid(), p_day, speed, round(p_accuracy, 1))
  on conflict (user_id, day) do update set wpm = excluded.wpm, accuracy = excluded.accuracy, ridden_at = now()
  where (excluded.wpm, excluded.accuracy) > (old.wpm, old.accuracy);
  return null;
end;
$$;

revoke execute on function public.ride_board(text, date), public.ride_join(boolean), public.ride_enter(date, text, text, integer[], integer, integer, numeric) from public, anon, authenticated;
grant execute on function public.ride_board(text, date) to anon, authenticated;
grant execute on function public.ride_join(boolean), public.ride_enter(date, text, text, integer[], integer, integer, numeric) to authenticated;

insert into public.ride_texts(day, mark)
select date '2026-12-30' + n, substr(marks.list, n * 8 + 1, 8)
from (select 'ac293131c8f9123d5b44da75d796d8776fc688c187008c308d8b577772425377f0685afddb2d174cb3fae7c9284fb3698b15f23662004e53bd0ecf73e19bfccd88a6043a03d6611fc4eec8165188bc2ef1b6c5596a5efbb0a8c0bfd57242537782331e26ac2931311eed69d727711d1bf56b293bcfe430e9a57f3e21d51ded968c4a910d670ad39886254629c083d499c4eec816b3fae7c9ab08624d82655700047d1277acb8b775296aabad1b97f19f98b38491a57f3e2193127aa4de06ea856a5efbb07c7147beea394dec9e2c2f57154921a8f44e1a6099841258cc1f4d61cfc2b49dcfc2b49dc083d4991b97f19f6820037b2318e21068dafd1bbdfce62b28f854a9e96ecccd068f6228ad80bb3c4c776824100764f59552c9f68d4202da4ecb38861d732291e48fec3c82331e26f04d7058b0c4f3763ebbb4f9d5e1c9ebbed478e02318e2104151a8cdbf4295688d4202dafd6690e582655700296aabadc787634c2c5cd3b22ad63f978d4202da6ebd9d9a9552c9f6470ca02ed62488d756b27b872f5277b31eed69d7030cd998ccc4d37a99841258291c62fc58ccddee66d1b65dcfe430e908821ee6c083d4996a5efbb0ac2931312046e4e17d32d85cf0685afdd208d1fe9d7d41af1b67c5052046e4e19e6b3e44b3fae7c9913a06822fce8d83334c5c4a27711d1b7d32d85c56b27b878c4a910d0476b0eb886e94d3537fd8be1e2991d368dafd1b7c8f8b9f827335a2786f87a1d45af716c31fb9043e70ca238d4202da9a4e94de4aa442c675bf0a545188bc2e710207771f7ac3c29127974eea394dec4aa442c6e96ecccdbf429568c0618ecceb7aaa8b6e8c6f905a77883d940d904a0476b0eb470ca02ea672af14e3c04234670ad398f61bd1c2d5e1c9eb8f5b6f6197b58a080919921b2f548d09b3fae7c9f0685afd6a032fe8827335a23cecc6de1ecfdbcf4d9d2a1d75bf0a54e48fec3c56b27b876401de1e0e832aec2480f09528f854a92b12c8693cecc6de7855f23bb107cb186ba0e1c799841258266c58539127974e51d874f81f7ac3c28a83451ecc1f4d61ff703373c93597a90312c0f1b19a58a48aa76dd21d732291769cb13d2ad63f97de06ea85191b9ed8b0c4f3765a77883d1ecfdbcf253f9df1bd0ecf730476b0eb4123e0c1827335a228f854a97fddd0fe90e2144628f854a9d796d877c4eec816c3b3f9e0a098d3cb0fbb589901f532529a4e94defd6690e5aec37dae03edd72e316caed38c4a910d154921a84c100eb1b8f1a402d62488d7e3c042344123e0c121ae46c4c0aebce927711d1beef459076c516eb021ae46c4bf71d043e48fec3c4dc8c20a4c77682460a9ca17bfefab8af808ac6e154921a8c233054da39ee6d4a672af1468dafd1bd5e1c9eb6a032fe8537b5fa29d423aba8be63cbdc3b3f9e07fa480a02ba1ed250b312304d51ded96e48fec3c4f9fbe435188bc2e4d6f0e2e82331e26670ad398e7b4c0c6e19bfccd7c7147bee3c04234c34abfa010692a94d270be2cc93597a932dbf83a10692a9428f854a993127aa4827335a2769cb13d03fcdb9698b38491847278864151a8cd020d0e336ebd9d9ac3b3f9e038368b1af56b293bbb725ba9adcf18441788bfc76fc688c1c787634c01f53252100764f5bad8b143d45af716886e94d3dac7a97e8658a281f61bd1c2e3c042348658a2810b3123043d1d9c57d270be2c31b97468b16b5fce9552c9f6030cd99858ccddee9e6b3e44f1b6c559cf97b1ff3ab77cb166d1b65d38368b1a7d42d1a5ed65838332dbf83a1f7ac3c2c6ccc822805cae9723e035a4d0a9f53d75bf0a54e48fec3c2ad63f9768dafd1bb0c4f3763cecc6deea394dec32dbf83aa8c0bfd517ab1240f56b293bf808ac6e4aa442c6c6ccc8221b97f19fcfc2b49d291c62fc98b38491e064fca1c8f9123df285d74651414c69bd0ecf730e832aecf285d746c233054d1b97f19f23e035a4bd909999de06ea85b19a58a4cb6a9d3b4f9fbe433b827ca81b67c505c5f23e57bf4295683618d7f95c0d768cbad8b143ab9ccc2bcfc2b49d21ae46c4e19bfccdaf4bf9c21b97f19f8b15f2361788bfc7154921a84d6f0e2e1bb9192ed62488d7e96ecccdbad8b143a96719e8d796d877bb725ba91450644c6c516eb03b827ca8334c5c4adb2d174c0fbb58995c0d768cd90d84e4f56b293b66d1b65d886e94d3bd10ec080fbb58998f5b6f61bdfce62bdb2d174c6effab6be5a6b895316caed3d270be2c2fce8d837e51b2d40476b0ebbaa42f2b2ad63f9748a241017ff5d1021051012875bf0a544f9fbe4301f53252e96ecccd1ce97fe8c31fb904af4bf9c2b9bff84486254629d90d84e41ecfdbcf2f548d0928f854a938368b1aa672af14105101284457a8a9575b13d0f56b293bb3914e34940d904ab107cb18847278861051012848b205c6a96719e8e7b4c0c64dc8c20ad135991a23e035a41ecfdbcf575b13d06401de1ebaa42f2bc969adceb682980dacb8b7756a5efbb09552c9f651d874f80476b0eb27711d1b2046e4e1c7ca5ca6bf71d043c969adcec700408d03d6611f1ecfdbcf575b13d0bed478e0bd909999c8f9123d6effab6b2454f1ab6f5d6e16a672af14c8f9123d769cb13d357c7976cb6a9d3b98fccd0998609f307d32d85c537fd8be9d423aba68dafd1b105101284d7fd00ccfe430e96401de1ec3b3f9e0d270be2cbdfce62bb0c4f376e48fec3c5e7f827a3ab77cb103fcdb96e19bfccd48a2410156317c54cfc2b49d75bf0a54d270be2c1e2991d3100764f5c8b072322c5cd3b2c8b07232d51ded9666d1b65d769cb13d0312c0f11d732291cfb42a4ff285d746c3b3f9e075bf0a5493127aa4b3914e34cfe430e95eed8792b260a26de2047ba97d32d85c9c2c74c0c700408d3618d7f9bb725ba932dbf83ac787634ccc1f4d61bdfce62bee6282cf6effab6b82331e26c8f9123d8b15f236c31fb904826557003cecc6de2318e210c48f2293cf97b1ffbd10ec081bb9192e2fce8d83f676353f03edd72ee3c04234bf71d0437d42d1a5154921a8a8c0bfd5769cb13dc7ca5ca636505917c4eec81610510128adcf1844bb725ba980181590100764f5bdfce62b9d7d41aff56b293bbad8b143020d0e33537fd8bebf71d043e6253949316caed35c0d768c75bf0a54adcf184490e21446a39ee6d4f66a73c8522f17491b67c5057c8f8b9f537fd8be60a9ca172480f09510692a94c5c6e25993127aa40476b0eb68dafd1b1eed69d76ba0e1c72454f1ab8c4a910d1ce97fe80e832aec9552c9f64dc8c20ac3b3f9e099841258d365c3812480f095e3c0423462004e532ad63f97cfc2b49d1bb9192ec31fb904b8f1a402d4b57973d796d877537b5fa2d4b57973f61bd1c28d4202da5b44da7563cc4854284fb369bb725ba9dedd29fa1025b1fcd208d1fe10692a948835f5e6a39ee6d463cc4854020d0e333ab77cb117ab124098b384913d1d9c5772425377268fe8c4a672af14e3c0423401f5325228f854a97c7147be8835f5e6d62488d775bf0a54aec37dae5b4ef885b107cb181bb9192e82331e26fa21b4641295b15515760619355bae688658a2816820037bb8f1a402c5f23e57ac293131dedd29fa334c5c4a5eed87927fa480a06effab6b6401de1e9e6b3e44b9bff84463cc48547c07703f4123e0c1ab9ccc2bd90d84e42c5cd3b2b66ae0a81d73229193127aa4dedd29fae2047ba93b827ca8e19bfccde5a6b8956401de1e66d1b65d58ccddee4d6f0e2e93127aa4b107cb1858ccddee75bf0a54aec37daebd909999baa42f2b39d2e7ebbd10ec08dedd29fa8c4a910da0437898c233054d838d028a72425377f66a73c87c8f8b9f6a5efbb06effab6bcfb42a4f1bb9192e08821ee6b260a26d8b8ba5f9826557006fc688c13b827ca866d1b65dccc4d37a7c7147bec5f23e57253f9df1316caed3047d1277b3914e34537fd8bede06ea8532dbf83a4123e0c1b3fae7c908821ee64aa442c66a5efbb0ab49dfc248a24101a8c0bfd5bd90999927711d1b355bae687e51b2d428f854a9268fe8c4537b5fa2b3914e3492b4092797b58a08f56b293b7855f23b877b90fd1b67c505ed65838398b38491cf97b1ff60a9ca176effab6b86254629cb6a9d3baf4bf9c2ac2931310fbb5899d365c381575b13d0503897383ab77cb1d62488d7bed478e058ccddee913a0682bf71d04327711d1b0919921bde06ea85cfb42a4f17494d8afc4f3e78827335a21b97f19fd796d87731b97468f44e1a60b3914e34b1592a0e2ad63f977c07703f2ba1ed25bf429568bd0ecf730fa0e2ddaec37daeeef45907826557009e2c2f576966eb25d45af71658ccddeebb725ba99e6b3e44296aabadb1592a0eadcf1844827335a24ecb3886354ef34b87008c3015760619c4eec81632dbf83a575b13d0d90d84e4c083d49908821ee6c700408d068f62281bb9192e93127aa4a96719e875bf0a54b603c3830476b0eb6f5d6e1648a2410148b205c6c969adce030cd998a8c0bfd51450644c2046e4e17964ad36db2d174c1f7ac3c20312c0f1ccc4d37a93127aa448b205c61f7ac3c29d423aba0e832aec82331e26769cb13d6e8c6f9058ccddeeb1592a0ee48fec3cbed478e066d1b65dc48f2293b3fae7c96c516eb01eed69d74d9d2a1d8d8b5777b9bff844d9801b15a39ee6d46a5efbb0c8f9123da672af140fa0e2dd6ba0e1c7047d1277334c5c4a354ef34bb107cb1872425377c233054d2ad63f97c787634cb3914e34d270be2c98fccd0923e035a460a9ca17838d028a6ba0e1c717494d8a2046e4e166d1b65d6a032fe8bb725ba9cc1f4d6160a9ca17e48fec3c27711d1b2ad63f97ee6282cfcfc2b49db8f1a402354ef34b105101280e832aec5c0d768cd270be2cf44e1a60268fe8c41e2991d3b9bff8446a5efbb075bf0a544dc8c20a4f9fbe4303fcdb96020d0e3356b27b8775bf0a5401f53252f61bd1c2e48fec3ccb6a9d3bab9ccc2bf676353f75bf0a54670ad398d365c381ad80bb3c1bb9192e63cc4854bad8b143805cae97e5a6b895724253779552c9f663cc4854cfc2b49d9a4e94de2f548d09838d028a8658a2815e7f827a63cc4854bf71d043c34abfa08d8b5777d135991abad8b143ab49dfc29e2c2f57bd0ecf73b3fae7c92480f09539d2e7eb100764f5f0685afd030cd998c083d499d45af716354ef34b81794cf99a4e94de2046e4e138368b1a7c7147be87008c30ee6282cf537fd8becb6a9d3b0919921b38368b1a6401de1ef66a73c82454f1ab4dc8c20ac0aebce9b682980d0e832aecb9bff8442c5cd3b263cc4854100764f56ebd9d9a0919921b5a77883d7c8f8b9f98fccd09bd10ec082f5277b3d90d84e4877b90fd5e7f827ab8f1a402ee6282cf357c797663cc485401f53252a098d3cbc31fb9042c5cd3b2c34abfa08d4202dac5f23e57940d904a020d0e33bad8b1437c8f8b9f6a5efbb0fc4f3e785c0d768c354ef34bb1592a0e503897386ba0e1c7adcf1844c1120625c4a12324575b13d0e7b4c0c67d32d85ca672af147c7147be7855f23bbf4295689c2c74c06ebd9d9a6ebd9d9a6a032fe84123e0c16e8c6f90bfefab8a63cc48545c0d768c940d904a8f5b6f6148b205c69c2c74c03618d7f94d9d2a1d522f174908821ee693127aa43ebbb4f9ee6282cf296aabad4aa442c62046e4e1862546291788bfc78c4a910df44e1a6088a6043ae7b4c0c6266c5853296aabad03edd72e1e2991d3c4eec81668dafd1b334c5c4ac969adcec4a12324786f87a198609f30a672af146f5d6e16bba850646401de1e6401de1e827335a2268fe8c44dc8c20a1eed69d7801815901450644ce48fec3cd90d84e4537b5fa282331e263ab77cb1bad8b1431f7ac3c20fbb589981794cf97964ad367d32d85c2ad63f9731b974686e8c6f907964ad362454f1ab8658a281047d1277a57f3e21e96ecccd60a9ca17d51ded9698fccd09f1b6c5591b67c505c5f23e57fd6690e5d4b5797355f2b3c0bd10ec08c233054db0c4f3767fa480a05e7f827a2480f0959127974e253f9df1ed658383eef459076a032fe8b1592a0e296aabad522f1749adcf18447d32d85c9127974e710207777fa480a0e5a6b8952480f0958be63cbdbba850643e70ca237799cff3ff703373068f6228' as list) marks, generate_series(0, char_length(marks.list) / 8 - 1) n
on conflict (day) do update set mark = excluded.mark;

-- Riders who joined before a board existed get their earlier runs on it.
select public.board_rebuild(user_id) from public.ride_riders;

-- To take someone off the leaderboards, for example for a rude name (put the name in):
-- update public.ride_riders set hidden = true where user_id = (select id from public.profiles where username = 'the_name');
