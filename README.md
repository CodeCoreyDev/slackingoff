# slackingoff

Website for the **SlackingOff** YouTube channel. Newgrounds-inspired public site
showing the latest uploads, plus a members-only admin area where the crew keeps
a shared, filterable list of games to play on the channel.

## Stack

- **Vite** + **React 19** + **TypeScript**
- **TanStack Router** (file-based routing in `src/routes/`)
- **Tailwind CSS v4**
- **Supabase** (Postgres + auth) for the admin game list
- **oxlint** + **oxfmt** for lint/format

## How the video data works

`scripts/fetch-videos.ts` pulls uploads from YouTube's **public RSS feeds**
(no API key needed) for every channel in `src/data/channels.json` and writes
`src/data/videos.json`, which the site imports statically. Zero API calls per
visitor; data refreshes on demand or via the daily CI cron.

> The RSS feed only exposes a channel's ~15 most recent uploads. To add more
> channels, add entries to `src/data/channels.json` (the `id` is the `UC…`
> channel ID — find it at yt.lemnoslife.com/channels or in the channel page
> source) and run `pnpm fetch-videos`.

## How accounts, profiles, and the admin area work

The site is fully static, so login and storage are handled by a free
[Supabase](https://supabase.com) project. Every account gets a **profile**
(created automatically by a database trigger on signup) with a username,
display name, self-picked tag color, avatar, banner, and bio — all editable
on the site's **Profile** page.

Profiles have a **role**, managed only from the Supabase dashboard
(Table Editor → profiles → edit the `role` column):

| role    | game picker | tag on games     | who                        |
| ------- | ----------- | ---------------- | -------------------------- |
| `crew`  | ✅          | ✅ (their color) | people who record          |
| `admin` | ✅          | —                | behind-the-scenes helpers  |
| `fan`   | —           | —                | default for public signups |

Security lives **server-side** in Supabase row-level security: the `games`
table is only readable/writable by crew and admin accounts, so public signups
can be left ON — fans get a profile but can't see or touch the game list.
The anon key baked into the bundle can do nothing on its own.

### One-time Supabase setup

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. **SQL Editor** → paste the contents of `supabase/schema.sql` → Run.
   (Ran an older version already? Run the `supabase/migrate-*.sql` files you
   haven't run yet, in order, instead.)
3. Create the crew's accounts — either they sign up on the site's Profile
   page, or you add them by hand (**Authentication → Users → Add user**,
   check "Auto confirm user").
4. **Table Editor → profiles** → set `role` to `crew` (or `admin`) for each
   of them. Everyone picks their own tag color on the Profile page.
5. **Settings → API** → copy the Project URL and the `anon` key into `.env`
   (see `.env.example`) for local dev, and into the GitHub repo as Actions
   secrets `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` for deploys.
6. Public signups (**Authentication → Sign In / Up**) can be on or off — your
   call. They're safe either way thanks to the role gating.

### Game lookup (optional)

The add-game form can search the [RAWG](https://rawg.io/apidocs) games
database and prefill the title, cover image, and genres. Grab a free API key
and set `VITE_RAWG_API_KEY` in `.env` (and as an Actions secret for deploys).
Without a key, the form still works — you just type everything by hand.

## Local development

```bash
pnpm install
pnpm fetch-videos     # pull the latest uploads into src/data/videos.json
cp .env.example .env  # then fill in the Supabase values (admin area only)
pnpm dev              # http://localhost:3000
```

Other commands: `pnpm build`, `pnpm check`, `pnpm fix`, `pnpm typecheck`.

## Deployment

`.github/workflows/deploy.yml` builds and publishes to **GitHub Pages** on
every push to `main`, on a daily cron (which also refreshes the video list),
and manually via the Actions tab. One-time setup: repo **Settings → Pages →
Source: GitHub Actions**, and add the two Supabase secrets listed above.
