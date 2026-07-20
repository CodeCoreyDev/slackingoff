-- Migration for projects that already ran the original schema.sql:
-- replaces "suggested_by" + single "genre" with multi-member "interested",
-- multi-value "genres", and an "image_url" for API-fetched cover art.
-- Run in Dashboard → SQL Editor. Safe to run on an empty or populated table
-- (existing single genres are carried over into the new genres array).

alter table public.games
  add column if not exists genres text[] not null default '{}',
  add column if not exists interested text[] not null default '{}',
  add column if not exists image_url text not null default '';

-- Carry over any existing data before dropping the old columns.
update public.games set genres = array[genre] where genre is not null and genre <> '' and genres = '{}';
update public.games set interested = array[suggested_by] where interested = '{}';

alter table public.games drop column if exists genre;
alter table public.games drop column if exists suggested_by;
