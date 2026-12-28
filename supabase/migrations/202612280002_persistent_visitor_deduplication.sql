update public.new_year_visitor_stats set total_visits = 1 where total_visits <> 1;

create table if not exists public.new_year_visitor_identity_keys (
 identity_key text primary key,
 visitor_id uuid not null references public.new_year_visitor_stats(visitor_id) on delete cascade,
 identity_type text not null check (identity_type in ('browser','ip')),
 created_at timestamptz not null default now()
);
alter table public.new_year_visitor_identity_keys enable row level security;
revoke all on public.new_year_visitor_identity_keys from anon, authenticated;
create index if not exists new_year_visitor_identity_keys_visitor_id_idx on public.new_year_visitor_identity_keys(visitor_id);
create or replace function public.record_new_year_visitor(p_browser_key text,p_ip_key text)
returns table(total_visits bigint, unique_visitors bigint, visitors_today bigint)
language plpgsql security definer set search_path=public as $$
declare v_visitor_id uuid; v_today timestamptz;
begin
 if p_browser_key is null or length(p_browser_key)<32 then raise exception 'Valid browser identity required'; end if;
 perform pg_advisory_xact_lock(hashtext(p_browser_key || coalesce(p_ip_key,'')));
 select k.visitor_id into v_visitor_id from public.new_year_visitor_identity_keys k
 where k.identity_key=p_browser_key or (p_ip_key is not null and k.identity_key=p_ip_key)
 order by case when k.identity_key=p_browser_key then 0 else 1 end limit 1;
 if v_visitor_id is null then
  insert into public.new_year_visitor_stats(visitor_id) values(gen_random_uuid()) returning visitor_id into v_visitor_id;
 else
  update public.new_year_visitor_stats set last_seen_at=now() where visitor_id=v_visitor_id;
 end if;
 insert into public.new_year_visitor_identity_keys(identity_key,visitor_id,identity_type)
 values(p_browser_key,v_visitor_id,'browser') on conflict(identity_key) do nothing;
 if p_ip_key is not null then
  insert into public.new_year_visitor_identity_keys(identity_key,visitor_id,identity_type)
  values(p_ip_key,v_visitor_id,'ip') on conflict(identity_key) do nothing;
 end if;
 v_today := date_trunc('day',now() at time zone 'Asia/Manila') at time zone 'Asia/Manila';
 return query select coalesce(sum(s.total_visits),0)::bigint,count(*)::bigint,
 count(*) filter(where s.first_seen_at>=v_today)::bigint from public.new_year_visitor_stats s;
end; $$;
revoke all on function public.record_new_year_visitor(text,text) from public,anon,authenticated;
grant execute on function public.record_new_year_visitor(text,text) to service_role;
comment on table public.new_year_visitor_identity_keys is 'HMAC-derived browser and IP identity keys for New Year Wishes visitor deduplication; raw IP addresses are never stored.';
