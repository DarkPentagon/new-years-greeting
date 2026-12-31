-- Deduplicate unique visitors strictly by browser identity (never by IP) so different
-- devices or browsers on the same Wi-Fi / carrier NAT each count separately, while
-- the same browser remains a single unique visitor.
-- Also increment total_visits for returning browsers after a 30-minute cooldown so
-- refreshes do not inflate visit counts.
create or replace function public.record_new_year_visitor(p_browser_key text, p_ip_key text)
returns table(total_visits bigint, unique_visitors bigint, visitors_today bigint)
language plpgsql security definer set search_path = public as $$
declare
  v_visitor_id uuid;
  v_today timestamptz;
begin
  if p_browser_key is null or length(p_browser_key) < 32 then
    raise exception 'Valid browser identity required';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_browser_key));

  select k.visitor_id
    into v_visitor_id
  from public.new_year_visitor_identity_keys k
  where k.identity_key = p_browser_key
    and k.identity_type = 'browser'
  limit 1;

  if v_visitor_id is null then
    insert into public.new_year_visitor_stats(visitor_id)
    values (gen_random_uuid())
    returning visitor_id into v_visitor_id;

    insert into public.new_year_visitor_identity_keys(identity_key, visitor_id, identity_type)
    values (p_browser_key, v_visitor_id, 'browser')
    on conflict (identity_key) do nothing;
  else
    update public.new_year_visitor_stats
       set last_seen_at = now(),
           total_visits = case
             when last_counted_at < now() - interval '30 minutes' then total_visits + 1
             else total_visits
           end,
           last_counted_at = case
             when last_counted_at < now() - interval '30 minutes' then now()
             else last_counted_at
           end
     where visitor_id = v_visitor_id;
  end if;

  v_today := date_trunc('day', now() at time zone 'Asia/Manila') at time zone 'Asia/Manila';

  return query
    select
      coalesce(sum(s.total_visits), 0)::bigint,
      count(*)::bigint,
      count(*) filter (where s.first_seen_at >= v_today)::bigint
    from public.new_year_visitor_stats s;
end;
$$;

revoke all on function public.record_new_year_visitor(text, text) from public, anon, authenticated;
grant execute on function public.record_new_year_visitor(text, text) to service_role;
