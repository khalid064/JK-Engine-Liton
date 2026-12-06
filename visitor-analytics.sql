-- JK Engine Liton: Visitor Analytics
-- Run once in Supabase Dashboard > SQL Editor.
create table if not exists public.visitor_events (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  page_path text not null check (char_length(page_path) between 1 and 180),
  created_at timestamptz not null default now()
);
create index if not exists visitor_events_created_at_idx on public.visitor_events (created_at desc);
create index if not exists visitor_events_visitor_id_idx on public.visitor_events (visitor_id);
create index if not exists visitor_events_page_path_idx on public.visitor_events (page_path);
alter table public.visitor_events enable row level security;
drop policy if exists "public can record visitor events" on public.visitor_events;
create policy "public can record visitor events"
on public.visitor_events for insert to anon, authenticated
with check (char_length(page_path) between 1 and 180);
drop policy if exists "admins can read visitor events" on public.visitor_events;
create policy "admins can read visitor events"
on public.visitor_events for select to authenticated
using (public.is_site_admin());

create or replace function public.admin_visitor_analytics()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare result jsonb;
begin
  if not public.is_site_admin() then
    raise exception 'Not authorized';
  end if;
  select jsonb_build_object(
    'total_visitors', (select count(distinct visitor_id) from public.visitor_events),
    'total_page_views', (select count(*) from public.visitor_events),
    'today_visitors', (select count(distinct visitor_id) from public.visitor_events where (created_at at time zone 'Asia/Dhaka')::date = (now() at time zone 'Asia/Dhaka')::date),
    'today_page_views', (select count(*) from public.visitor_events where (created_at at time zone 'Asia/Dhaka')::date = (now() at time zone 'Asia/Dhaka')::date),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'visitors', coalesce(v.visitors, 0)) order by d.day), '[]'::jsonb)
      from generate_series((now() at time zone 'Asia/Dhaka')::date - 6, (now() at time zone 'Asia/Dhaka')::date, interval '1 day') as d(day)
      left join (
        select (created_at at time zone 'Asia/Dhaka')::date as day, count(distinct visitor_id) as visitors
        from public.visitor_events
        where (created_at at time zone 'Asia/Dhaka')::date >= (now() at time zone 'Asia/Dhaka')::date - 6
        group by 1
      ) v on v.day = d.day::date
    ),
    'pages', (
      select coalesce(jsonb_agg(jsonb_build_object('page', page_path, 'views', views) order by views desc), '[]'::jsonb)
      from (
        select page_path, count(*) as views
        from public.visitor_events
        group by page_path
        order by views desc
        limit 8
      ) p
    )
  ) into result;
  return result;
end;
$$;
revoke all on function public.admin_visitor_analytics() from public;
grant execute on function public.admin_visitor_analytics() to authenticated;
