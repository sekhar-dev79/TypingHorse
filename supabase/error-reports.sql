-- Optional. Run in the Supabase SQL editor to hear about faults on the site. Safe to rerun.
-- Visitors can add a report and can never read one. Nothing here says who they are or what they typed.
create table if not exists public.error_reports (
  id bigint generated always as identity primary key,
  happened_at timestamptz not null default now(),
  message text not null check (char_length(message) between 1 and 300),
  place text not null default '' check (char_length(place) <= 1200),
  page text not null default '' check (char_length(page) <= 200),
  browser text not null default '' check (char_length(browser) <= 300)
);
create index if not exists error_reports_happened_at_idx on public.error_reports (happened_at);
alter table public.error_reports enable row level security;
drop policy if exists "Anyone can report a fault" on public.error_reports;
create policy "Anyone can report a fault" on public.error_reports for insert to anon, authenticated with check (true);
revoke all on public.error_reports from anon, authenticated;
grant insert (message, place, page, browser) on public.error_reports to anon, authenticated;

-- Keeps 90 days, and no more than 500 reports a day, so nobody can fill the database.
create or replace function public.limit_error_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.error_reports where happened_at > now() - interval '1 day') >= 500 then return null; end if;
  delete from public.error_reports where happened_at < now() - interval '90 days';
  return new;
end;
$$;
revoke execute on function public.limit_error_reports() from public, anon, authenticated;
drop trigger if exists limit_error_reports on public.error_reports;
create trigger limit_error_reports before insert on public.error_reports for each row execute function public.limit_error_reports();

-- To read them, most frequent first:
-- select message, page, count(*), max(happened_at) from public.error_reports group by message, page order by count(*) desc;
