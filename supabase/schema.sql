-- SlackingOff schema (fresh install).
-- Run this once in your Supabase project: Dashboard → SQL Editor → paste → Run.
-- Coming from an older version of this file? Run the migrate-*.sql files
-- you haven't run yet (in order) instead.

-- ---------------------------------------------------------------------------
-- Profiles: one row per account, created automatically on signup.
-- role: 'crew'  = shows as a colored tag on games, full game-list access
--       'admin' = full game-list access, no tag (behind-the-scenes)
--       'fan'   = default for public signups; profile only, no game list
-- Promote people in Dashboard → Table Editor → profiles → edit "role".
-- ---------------------------------------------------------------------------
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

-- Profiles are public (usernames, colors, avatars — no emails live here).
create policy "profiles are public"
  on public.profiles for select
  using (true);

-- People can edit their own profile…
create policy "users update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- …but only these columns. role/username stay dashboard-managed.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, color, avatar_url, banner_url, bio)
  on public.profiles to authenticated;

-- Auto-create a profile whenever an auth user is created.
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

-- True when the current user is crew or admin.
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

-- ---------------------------------------------------------------------------
-- Games: the shared "what should we play on the channel" list.
-- interested holds profile ids (as text) of crew who want to play it.
-- ---------------------------------------------------------------------------
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  platform text not null default '',
  genres text[] not null default '{}',
  interested text[] not null default '{}',
  status text not null default 'idea' check (status in ('idea', 'up_next', 'recorded', 'dropped')),
  notes text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now()
);

alter table public.games enable row level security;

-- Crew/admin only. Fans and anonymous visitors get nothing.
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

-- ---------------------------------------------------------------------------
-- Storage: public bucket for avatars and banners.
-- Files live under <user-id>/… so people can only manage their own.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- With fan-role gating in place you can safely ENABLE public signups:
-- Dashboard → Authentication → Sign In / Up → allow new users to sign up.
-- New signups become 'fan' and cannot see or touch the game list.
-- ---------------------------------------------------------------------------
