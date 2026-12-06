-- JK Engine Liton: Professional Visitor Analytics upgrade
-- Run this AFTER visitor-analytics.sql. Safe to run again.
alter table public.visitor_events
  add column if not exists referrer_host text,
  add column if not exists device_type text not null default 'Unknown';

create table if not exists public.visitor_sessions (
  visitor_id uuid primary key,
  page_path text not null,
  referrer_host text,
  device_type text not null default 'Unknown',
  last_seen timestamptz not null default now()
);
alter table public.visitor_sessions enable row level security;
drop policy if exists "public can insert visitor sessions" on public.visitor_sessions;
drop policy if exists "public can update visitor sessions" on public.visitor_sessions;
create policy "public can insert visitor sessions"
on public.visitor_sessions for insert to anon, authenticated
with check (true);
create policy "public can update visitor sessions"
on public.visitor_sessions for update to anon, authenticated
using (true) with check (true);
create index if not exists visitor_sessions_last_seen_idx on public.visitor_sessions(last_seen desc);
create index if not exists visitor_events_created_path_idx on public.visitor_events(created_at desc, page_path);

create or replace function public.admin_visitor_analytics(p_days integer default 7)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare result jsonb;
begin
  if not public.is_site_admin() then raise exception 'Not authorized'; end if;
  p_days := greatest(7, least(coalesce(p_days,7),90));
  select jsonb_build_object(
    'total_visitors',(select count(distinct visitor_id) from public.visitor_events),
    'total_page_views',(select count(*) from public.visitor_events),
    'today_visitors',(select count(distinct visitor_id) from public.visitor_events where (created_at at time zone 'Asia/Dhaka')::date=(now() at time zone 'Asia/Dhaka')::date),
    'today_page_views',(select count(*) from public.visitor_events where (created_at at time zone 'Asia/Dhaka')::date=(now() at time zone 'Asia/Dhaka')::date),
    'online_visitors',(select count(*) from public.visitor_sessions where last_seen>now()-interval '5 minutes'),
    'daily',(select coalesce(jsonb_agg(jsonb_build_object('day',d.day::date,'visitors',coalesce(v.visitors,0)) order by d.day),'[]'::jsonb)
      from generate_series((now() at time zone 'Asia/Dhaka')::date-(p_days-1),(now() at time zone 'Asia/Dhaka')::date,interval '1 day') d(day)
      left join (select (created_at at time zone 'Asia/Dhaka')::date as event_day,count(distinct visitor_id) as visitors from public.visitor_events
        where (created_at at time zone 'Asia/Dhaka')::date >= (now() at time zone 'Asia/Dhaka')::date-(p_days-1) group by 1) v on v.event_day=d.day::date),
    'pages',(select coalesce(jsonb_agg(jsonb_build_object('page',page_path,'views',views) order by views desc),'[]'::jsonb)
      from (select page_path,count(*) views from public.visitor_events group by page_path order by views desc limit 8) p),
    'sources',(select coalesce(jsonb_agg(jsonb_build_object('source',source,'visitors',visitors) order by visitors desc),'[]'::jsonb)
      from (select coalesce(nullif(referrer_host,''),'Direct') source,count(distinct visitor_id) visitors from public.visitor_events
        where created_at>=now()-make_interval(days=>p_days) group by 1 order by visitors desc limit 8) s),
    'devices',(select coalesce(jsonb_agg(jsonb_build_object('device',device,'visitors',visitors) order by visitors desc),'[]'::jsonb)
      from (select coalesce(nullif(device_type,''),'Unknown') device,count(distinct visitor_id) visitors from public.visitor_events
        where created_at>=now()-make_interval(days=>p_days) group by 1 order by visitors desc) dv),
    'recent_activity',(select coalesce(jsonb_agg(jsonb_build_object('page',page_path,'source',coalesce(nullif(referrer_host,''),'Direct'),'device',coalesce(nullif(device_type,''),'Unknown'),'visited_at',created_at) order by created_at desc),'[]'::jsonb)
      from (select page_path,referrer_host,device_type,created_at from public.visitor_events order by created_at desc limit 8) recent)
  ) into result;
  return result;
end;
$$;
revoke all on function public.admin_visitor_analytics(integer) from public;
grant execute on function public.admin_visitor_analytics(integer) to authenticated;
