-- Run in the Supabase SQL editor. Safe to rerun; existing progress is retained.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);

-- Retained for migration from the original version. New writes use the tables below.
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  lessons jsonb not null default '[]'::jsonb check (jsonb_typeof(lessons) = 'array'),
  results jsonb not null default '[]'::jsonb check (jsonb_typeof(results) = 'array')
);
alter table public.user_progress enable row level security;
drop policy if exists "Read own progress" on public.user_progress;
create policy "Read own progress" on public.user_progress for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own progress" on public.user_progress;
create policy "Insert own progress" on public.user_progress for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own progress" on public.user_progress;
create policy "Update own progress" on public.user_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Immutable individual attempts avoid last-write-wins data loss across devices.
create table if not exists public.typing_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('test', 'practice', 'lesson', 'game')),
  mode text not null,
  occurred_at timestamptz not null default now(),
  data jsonb not null check (jsonb_typeof(data) = 'object')
);
create index if not exists typing_sessions_user_date_idx on public.typing_sessions (user_id, occurred_at desc, id);
alter table public.typing_sessions enable row level security;
drop policy if exists "Read own sessions" on public.typing_sessions;
create policy "Read own sessions" on public.typing_sessions for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own sessions" on public.typing_sessions;
create policy "Insert own sessions" on public.typing_sessions for insert to authenticated with check ((select auth.uid()) = user_id);

create table if not exists public.lesson_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_index integer not null check (lesson_index >= 0),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_index)
);
-- Upgrade databases created before the curriculum grew beyond its first 12 lessons.
-- Lesson IDs are append-only, so any non-negative index remains valid as lessons are added.
alter table public.lesson_completions drop constraint if exists lesson_completions_lesson_index_check;
alter table public.lesson_completions add constraint lesson_completions_lesson_index_check check (lesson_index >= 0);
alter table public.lesson_completions enable row level security;
drop policy if exists "Read own lessons" on public.lesson_completions;
create policy "Read own lessons" on public.lesson_completions for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own lessons" on public.lesson_completions;
create policy "Insert own lessons" on public.lesson_completions for insert to authenticated with check ((select auth.uid()) = user_id);

-- Preserve the previous release's progress when upgrading. No old data is deleted.
insert into public.lesson_completions(user_id, lesson_index)
select p.user_id, item.value::integer
from public.user_progress p cross join lateral jsonb_array_elements_text(p.lessons) item(value)
where item.value ~ '^(0|[1-9]|1[01])$'
on conflict (user_id, lesson_index) do nothing;
insert into public.typing_sessions(id, user_id, kind, mode, occurred_at, data)
select (item.value->>'id')::uuid, p.user_id,
  case when item.value->>'mode' ilike '%practice%' then 'practice' else 'test' end,
  coalesce(item.value->>'mode', 'Legacy test'),
  coalesce((item.value->>'date')::timestamptz, now()),
  jsonb_build_object('legacy', true, 'wpm', item.value->'wpm', 'accuracy', item.value->'accuracy')
from public.user_progress p cross join lateral jsonb_array_elements(p.results) item(value)
where item.value->>'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
on conflict (id) do nothing;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare account_username text;
begin
  account_username := lower(new.raw_user_meta_data ->> 'username');
  if account_username is null or account_username !~ '^[a-z0-9_]{3,24}$'
    or new.email is distinct from account_username || '@accounts.typinghorse.app' then
    raise exception 'Invalid username';
  end if;
  insert into public.profiles(id, username) values (new.id, account_username);
  insert into public.user_progress(user_id) values (new.id);
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

revoke all on public.profiles, public.user_progress, public.typing_sessions, public.lesson_completions from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.user_progress to authenticated;
grant select, insert on public.typing_sessions, public.lesson_completions to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
