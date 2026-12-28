-- Persistent deduplication for New Year Wishes 2027.
-- Identity values are HMAC-derived in the Edge Function; raw IP addresses are never stored.
create table if not exists public.new_year_visitor_identity_keys (
  identity_key text primary key,
  visitor_id uuid not null references public.new_year_visitor_stats(visitor_id) on delete cascade,
  identity_type text not null check (identity_type in ('browser','ip')),
  created_at timestamptz not null default now()
);

alter table public.new_year_visitor_identity_keys enable row level security;
revoke all on public.new_year_visitor_identity_keys from anon, authenticated;
create index if not exists new_year_visitor_identity_keys_visitor_id_idx
  on public.new_year_visitor_identity_keys(visitor_id);

create or replace function public.record_new_year_visitor(
  p_browser_key text,
  p_ip_key text default null
)
returns table(total_visits bigint, unique_visitors bigint, visitors_today bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visitor_id uuid;
  v_other_id uuid;
  v_today timestamptz;
  v_lock_a text;
  v_lock_b text;
begin
  if p_browser_key is null or length(p_browser_key) < 32 then
    raise exception 'Valid browser identity required';
  end if;

  -- Lock both identities in deterministic order to avoid duplicate rows during concurrent requests.
  v_lock_a := least(p_browser_key, coalesce(p_ip_key, p_browser_key));
  v_lock_b := greatest(p_browser_key, coalesce(p_ip_key, p_browser_key));
  perform pg_advisory_xact_lock(hashtextextended(v_lock_a, 2027));
  if v_lock_b <> v_lock_a then
    perform pg_advisory_xact_lock(hashtextextended(v_lock_b, 2027));
  end if;

  -- Reuse an existing visitor if either the browser or the current network matches.
  select k.visitor_id
    into v_visitor_id
    from public.new_year_visitor_identity_keys k
   where k.identity_key = p_browser_key
      or (p_ip_key is not null and k.identity_key = p_ip_key)
   order by k.created_at
   limit 1;

  if v_visitor_id is null then
    insert into public.new_year_visitor_stats(visitor_id, total_visits)
    values (gen_random_uuid(), 1)
    returning visitor_id into v_visitor_id;
  else
    -- If browser and IP identities previously pointed at different rows, consolidate them.
    for v_other_id in
      select distinct k.visitor_id
        from public.new_year_visitor_identity_keys k
       where (k.identity_key = p_browser_key
          or (p_ip_key is not null and k.identity_key = p_ip_key))
         and k.visitor_id <> v_visitor_id
    loop
      update public.new_year_visitor_identity_keys
         set visitor_id = v_visitor_id
       where visitor_id = v_other_id;
      update public.new_year_visitor_stats canonical
         set first_seen_at = least(canonical.first_seen_at, duplicate.first_seen_at),
             last_seen_at = greatest(canonical.last_seen_at, duplicate.last_seen_at),
             total_visits = 1
        from public.new_year_visitor_stats duplicate
       where canonical.visitor_id = v_visitor_id
         and duplicate.visitor_id = v_other_id;
      delete from public.new_year_visitor_stats where visitor_id = v_other_id;
    end loop;
    update public.new_year_visitor_stats
       set last_seen_at = now(), total_visits = 1
     where visitor_id = v_visitor_id;
  end if;

  insert into public.new_year_visitor_identity_keys(identity_key, visitor_id, identity_type)
  values (p_browser_key, v_visitor_id, 'browser')
  on conflict (identity_key) do update set visitor_id = excluded.visitor_id;

  if p_ip_key is not null then
    insert into public.new_year_visitor_identity_keys(identity_key, visitor_id, identity_type)
    values (p_ip_key, v_visitor_id, 'ip')
    on conflict (identity_key) do update set visitor_id = excluded.visitor_id;
  end if;

  v_today := date_trunc('day', now() at time zone 'Asia/Manila') at time zone 'Asia/Manila';

  return query
  select count(*)::bigint,
         count(*)::bigint,
         count(*) filter (where s.first_seen_at >= v_today)::bigint
    from public.new_year_visitor_stats s;
end;
$$;

revoke all on function public.record_new_year_visitor(text, text) from public, anon, authenticated;
grant execute on function public.record_new_year_visitor(text, text) to service_role;

comment on table public.new_year_visitor_identity_keys is
  'HMAC-derived browser and IP identity keys for New Year Wishes visitor deduplication; raw IP addresses are never stored.';
