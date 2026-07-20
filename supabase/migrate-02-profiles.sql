-- Migration 02: full profiles setup.
-- For projects that already ran schema.sql + migrate-01-interested.sql.
-- Adds the profiles table (roles, colors, avatars), backfills profiles for
-- existing accounts, re-points games.interested at profile ids, and tightens
-- the games policies from "any authenticated user" to "crew/admin only".
-- Run in Dashboard → SQL Editor.

-- 1) Profiles table ----------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  display_name text not null,
  color text not null default '#7292af',
  role text not null default 'fan' check (role in ('crew', 'admin', 'fan')),
  avatar_url text not null default '',
  banner_url text not null default '',
  bio text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are public"
  on public.profiles for select
  using (true);

create policy "users update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke update on public.profiles from authenticated, anon;
grant update (display_name, color, avatar_url, banner_url, bio)
  on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  uname text;
begin
  base := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(new.email, '@', 1)
  );
  uname := base;
  if exists (select 1 from public.profiles where username = uname) then
    uname := base || '-' || left(new.id::text, 4);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, uname, uname);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2) Backfill profiles for accounts created before this migration -----------
insert into public.profiles (id, username, display_name)
select u.id, split_part(u.email, '@', 1), split_part(u.email, '@', 1)
from auth.users u
on conflict (id) do nothing;

-- Existing accounts are the crew. (Adjust afterwards in Table Editor if any
-- of them should be 'admin' instead, and set everyone's colors there or let
-- people pick their own on the site's Profile page.)
update public.profiles set role = 'crew';

-- Seed the classic colors where usernames match.
update public.profiles set color = '#e0605e' where username ilike 'corey%';
update public.profiles set color = '#55b26b' where username ilike 'jackson%';
update public.profiles set color = '#e0bb55' where username ilike 'ray%';

-- 3) Re-point games.interested from name slugs to profile ids ---------------
update public.games g
set interested = coalesce(
  (
    select array_agg(p.id::text)
    from public.profiles p
    where lower(p.username) = any (g.interested)
       or lower(p.display_name) = any (g.interested)
  ),
  '{}'
)
where g.interested <> '{}';

-- 4) Crew-only games policies ------------------------------------------------
create or replace function public.is_crew()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('crew', 'admin')
  );
$$;

drop policy if exists "members can read games" on public.games;
drop policy if exists "members can add games" on public.games;
drop policy if exists "members can update games" on public.games;
drop policy if exists "members can delete games" on public.games;

create policy "crew can read games"
  on public.games for select
  using (public.is_crew());

create policy "crew can add games"
  on public.games for insert
  with check (public.is_crew());

create policy "crew can update games"
  on public.games for update
  using (public.is_crew());

create policy "crew can delete games"
  on public.games for delete
  using (public.is_crew());

-- 5) Storage bucket for avatars/banners --------------------------------------
insert into storage.buckets (id, name, public)
values ('profiles', 'profiles', true)
on conflict (id) do nothing;

create policy "profile media is public"
  on storage.objects for select
  using (bucket_id = 'profiles');

create policy "users upload own media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'profiles' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users update own media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'profiles' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users delete own media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'profiles' and (storage.foldername(name))[1] = auth.uid()::text);

-- 6) You can now safely ENABLE public signups --------------------------------
-- Dashboard → Authentication → Sign In / Up → allow new users to sign up.
-- New signups become 'fan': they get a profile but no game-list access.
