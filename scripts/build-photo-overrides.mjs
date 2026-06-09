/**
 * Builds src/lib/player-photo-overrides.json from TheSportsDB.
 * Run: node scripts/build-photo-overrides.mjs
 * Uses ~400ms between requests to avoid rate limits.
 */
import { execSync } from "child_process";
import { writeFileSync } from "fs";

const playersJson = execSync(
  'npx tsx -e "import { PLAYER_DATABASE } from \'./src/lib/player-database\'; console.log(JSON.stringify(Object.values(PLAYER_DATABASE).flat()))"',
  { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname },
);
const players = JSON.parse(playersJson.trim());

const API = "https://www.thesportsdb.com/api/v1/json/123";
const DELAY_MS = 450;

const CLUB_ALIASES = {
  "Man City": "Manchester City",
  "Man United": "Manchester United",
  Inter: "Inter Milan",
  Milan: "AC Milan",
  Atlético: "Atletico Madrid",
  Leverkusen: "Bayer Leverkusen",
  Dortmund: "Borussia Dortmund",
  PSG: "Paris SG",
  Bayern: "Bayern Munich",
  Brighton: "Brighton and Hove Albion",
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function key(name, club) {
  return `${name.trim().toLowerCase()}|${club.trim().toLowerCase()}`;
}

function stripAccents(v) {
  return v.normalize("NFD").replace(/\p{M}/gu, "");
}

function queries(name) {
  const parts = name.split(/\s+/).filter(Boolean);
  const last = parts[parts.length - 1] ?? name;
  return [
    ...new Set(
      [
        name.replace(/\s+/g, "_"),
        stripAccents(name).replace(/\s+/g, "_"),
        parts.length > 1 ? `${parts[0]}_${last}` : null,
      ].filter(Boolean),
    ),
  ];
}

async function fetchJson(url, attempt = 0) {
  await sleep(DELAY_MS);
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok || text.includes("error code: 1015")) {
    if (attempt < 5) {
      await sleep(3000 * (attempt + 1));
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`Failed ${url}: ${res.status}`);
  }
  return JSON.parse(text);
}

function clubMatches(a, b) {
  const norm = (s) =>
    (CLUB_ALIASES[s] ?? s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const x = norm(a);
  const y = norm(b);
  return x.includes(y) || y.includes(x);
}

function pick(players, name, club) {
  if (!players.length) return null;
  const ranked = players
    .map((p) => {
      let score = 0;
      const pn = (p.strPlayer ?? "").toLowerCase();
      const tn = name.toLowerCase();
      if (pn === tn) score += 12;
      else if (pn.includes(tn) || tn.includes(pn)) score += 8;
      if (club && clubMatches(p.strTeam ?? "", club)) score += 10;
      if (p.strCutout) score += 4;
      else if (p.strThumb) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score);
  return ranked[0].p;
}

async function lookupPlayer(name, club) {
  const seen = new Set();
  const all = [];
  for (const q of queries(name)) {
    try {
      const data = await fetchJson(
        `${API}/searchplayers.php?p=${encodeURIComponent(q)}`,
      );
      for (const p of data.player ?? []) {
        const id = p.idPlayer ?? p.strPlayer;
        if (!id || seen.has(id)) continue;
        seen.add(id);
        all.push(p);
      }
      if (all.length) break;
    } catch (e) {
      console.warn("query failed", q, e.message);
    }
  }
  const match = pick(all, name, club);
  if (!match) return { photoUrl: null, clubLogoUrl: null };

  let clubLogoUrl = null;
  if (club && club !== "Free Agent") {
    try {
      clubLogoUrl = await lookupClubBadge(club);
    } catch {
      /* ignore */
    }
  }

  return {
    photoUrl: match.strCutout?.trim() || match.strThumb?.trim() || null,
    clubLogoUrl,
  };
}

async function lookupClubBadge(club) {
  const query = CLUB_ALIASES[club] ?? club;
  const data = await fetchJson(
    `${API}/searchteams.php?t=${encodeURIComponent(query)}`,
  );
  const teams = data.teams ?? [];
  const match =
    teams.find((t) => clubMatches(t.strTeam ?? "", club)) ?? teams[0];
  return match?.strBadge ?? null;
}

async function main() {
  const photos = {};
  const clubs = {};
  const unique = new Map();
  for (const p of players) unique.set(key(p.name, p.club), p);

  let i = 0;
  for (const [k, p] of unique) {
    i++;
    process.stdout.write(`[${i}/${unique.size}] ${p.name}... `);
    try {
      const assets = await lookupPlayer(p.name, p.club);
      if (assets.photoUrl) {
        photos[k] = assets.photoUrl;
        console.log("photo");
      } else {
        console.log("miss");
      }
      if (assets.clubLogoUrl) {
        clubs[p.club.trim().toLowerCase()] = assets.clubLogoUrl;
      }
    } catch (e) {
      console.log("error", e.message);
    }
  }

  const out = {
    generatedAt: new Date().toISOString(),
    photos,
    clubs,
  };

  writeFileSync(
    new URL("../src/lib/player-photo-overrides.json", import.meta.url),
    JSON.stringify(out, null, 2),
  );
  console.log(`Done. ${Object.keys(photos).length} photos, ${Object.keys(clubs).length} clubs.`);
}

main();
