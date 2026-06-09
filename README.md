# Transfer Deal or No Deal

Build a five-player football squad through a transfer window game show. Ten briefcases per position — pick, negotiate, and rate your window.

## How to play

### Solo

1. **Pick a briefcase** (1–10) for each position: striker, winger, midfielder, full-back, centre-back
2. **The Banker calls** with a counter-offer player
3. After your first pick, choose **Keep case** or **Listen to offer**
4. If you listen, choose **Take deal** or **Pick again** (one final repick)
5. See what you missed, then move to the next position
6. Get a squad rating when the window closes — share your squad or save to the leaderboard

### Multiplayer (2–5 players)

1. Click **Multiplayer** on the home page and create a lobby (or join with a 6-character code)
2. Share the invite link — host starts when at least 2 players have joined
3. Each position uses **one shared board of 10 briefcases** — claimed cases disappear for everyone
4. Players take turns picking; each runs their own keep / banker / repick flow on their turn
5. After all players sign for a position, advance together to the next role
6. Highest average squad OVR wins when the window closes

## Tech stack

- Next.js 16 · Tailwind CSS
- Supabase (leaderboard + multiplayer lobbies with Realtime)
- Vercel deployment

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Multiplayer lobby API routes require `SUPABASE_SERVICE_ROLE_KEY` (server-only — never expose as `NEXT_PUBLIC_`).

After applying migrations, enable **Realtime** replication for `lobbies` and `lobby_players` in the Supabase dashboard if not already active.

## Deploy

```bash
npx vercel
```

Set all three Supabase env vars in the Vercel dashboard (Production + Preview).

## Testing

```bash
npm run test:unit          # multiplayer game engine
npm run test:e2e:multiplayer  # 23 multiplayer API + UI scenarios (chromium)
npm run test:e2e           # full suite including solo
```

BrowserStack (optional): set `BROWSERSTACK_USERNAME` and `BROWSERSTACK_ACCESS_KEY`, then `npm run test:e2e:browserstack`.

## Third-party assets

Player photos are fetched at runtime from [TheSportsDB](https://www.thesportsdb.com/) (free API key). Bundled photo URL overrides are public image links only — no credentials.

## License

[MIT](LICENSE) — see [LICENSE](LICENSE) for details.
