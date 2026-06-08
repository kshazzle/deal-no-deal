# Transfer Deal or No Deal

Build a five-player football squad through a transfer window game show. Ten briefcases per position — pick, negotiate, and rate your window.

## How to play

1. **Pick a briefcase** (1–10) for each position: striker, winger, midfielder, full-back, centre-back
2. **The Banker calls** with a counter-offer player
3. After your first pick, choose **Keep case** or **Listen to offer**
4. If you listen, choose **Take deal** or **Pick again** (one final repick)
5. See what you missed, then move to the next position
6. Get a squad rating when the window closes — share your squad or save to the leaderboard

## Tech stack

- Next.js 16 · Tailwind CSS
- Supabase leaderboard (optional)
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
```

## Deploy

```bash
npx vercel
```

## Testing

```bash
npm run test:e2e
```

BrowserStack (optional): set `BROWSERSTACK_USERNAME` and `BROWSERSTACK_ACCESS_KEY`, then `npm run test:e2e:browserstack`.

## Third-party assets

Player photos are fetched at runtime from [TheSportsDB](https://www.thesportsdb.com/) (free API key). Bundled photo URL overrides are public image links only — no credentials.

## License

[MIT](LICENSE) — see [LICENSE](LICENSE) for details.
