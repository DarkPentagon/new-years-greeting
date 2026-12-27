create table if not exists public.new_year_visitor_stats (
  visitor_id uuid primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_counted_at timestamptz not null default now(),
  total_visits bigint not null default 1 check (total_visits >= 1)
);

alter table public.new_year_visitor_stats enable row level security;
revoke all on public.new_year_visitor_stats from anon, authenticated;

comment on table public.new_year_visitor_stats is
  'Anonymous New Year Wishes 2027 visitor identifiers and aggregate visit counters. No names, emails, or IP addresses are stored.';
