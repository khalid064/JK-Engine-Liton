-- JK Engine Liton Rangpur: run this in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.admin_users (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.posts (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 excerpt text default '',
 content text not null,
 image_url text,
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.gallery (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 media_type text not null check(media_type in ('image','video')),
 media_url text not null,
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 key text primary key,
 value text not null default '',
 updated_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
alter table public.posts enable row level security;
alter table public.gallery enable row level security;
alter table public.site_settings enable row level security;
create or replace function public.is_site_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.admin_users where user_id=auth.uid()); $$;
revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to authenticated;
drop policy if exists "admins read own admin record" on public.admin_users;
create policy "admins read own admin record" on public.admin_users for select to authenticated using(user_id=auth.uid());
drop policy if exists "public read published posts" on public.posts;
create policy "public read published posts" on public.posts for select to anon,authenticated using(published=true or public.is_site_admin());
drop policy if exists "admins manage posts" on public.posts;
create policy "admins manage posts" on public.posts for all to authenticated using(public.is_site_admin()) with check(public.is_site_admin());
drop policy if exists "public read published gallery" on public.gallery;
create policy "public read published gallery" on public.gallery for select to anon,authenticated using(published=true or public.is_site_admin());
drop policy if exists "admins manage gallery" on public.gallery;
create policy "admins manage gallery" on public.gallery for all to authenticated using(public.is_site_admin()) with check(public.is_site_admin());
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings for select to anon,authenticated using(true);
drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins manage settings" on public.site_settings for all to authenticated using(public.is_site_admin()) with check(public.is_site_admin());
-- Setup: create an Auth user in Supabase Dashboard > Authentication > Users.
-- Then insert that user's UUID here (never make all authenticated users admins):
-- insert into public.admin_users(user_id) values ('YOUR_AUTH_USER_UUID');

-- Gallery video aspect ratio support (safe to run on an existing project).
alter table public.gallery add column if not exists aspect_ratio text not null default '16:9';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'gallery_aspect_ratio_check' and conrelid = 'public.gallery'::regclass) then
    alter table public.gallery add constraint gallery_aspect_ratio_check check (aspect_ratio in ('9:16','1:1','16:9'));
  end if;
end $$;


-- Visitor feedback system: anonymous public submissions, admin-only reading/deletion.
create table if not exists public.visitor_feedback (
 id uuid primary key default gen_random_uuid(),
 visitor_token uuid not null unique,
 rating smallint not null check (rating between 1 and 5),
 message text not null check (char_length(trim(message)) between 3 and 700),
 created_at timestamptz not null default now()
);
alter table public.visitor_feedback enable row level security;
drop policy if exists "public submit visitor feedback" on public.visitor_feedback;
create policy "public submit visitor feedback" on public.visitor_feedback
 for insert to anon, authenticated
 with check (rating between 1 and 5 and char_length(trim(message)) between 3 and 700);
drop policy if exists "admins read visitor feedback" on public.visitor_feedback;
create policy "admins read visitor feedback" on public.visitor_feedback
 for select to authenticated using (public.is_site_admin());
drop policy if exists "admins delete visitor feedback" on public.visitor_feedback;
create policy "admins delete visitor feedback" on public.visitor_feedback
 for delete to authenticated using (public.is_site_admin());
grant insert on public.visitor_feedback to anon, authenticated;
grant select, delete on public.visitor_feedback to authenticated;
