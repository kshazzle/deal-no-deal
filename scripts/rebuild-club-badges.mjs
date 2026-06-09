/**
 * Rebuilds club badge URLs in player-photo-overrides.json via searchteams.php.
 * Run: node scripts/rebuild-club-badges.mjs
 */
import { readFileSync, writeFileSync } from "fs";

const ROOT = new URL("..", import.meta.url).pathname;
const OVERRIDES_PATH = `${ROOT}/src/lib/player-photo-overrides.json`;
const API = "https://www.thesportsdb.com/api/v1/json/123";
const DELAY_MS = 400;

const CLUB_ALIASES = {
  "Man City": "Manchester City",
  "Man United": "Manchester United",
  "Nott'm Forest": "Nottingham Forest",
  Atlético: "Atletico Madrid",
  Leverkusen: "Bayer Leverkusen",
  Dortmund: "Borussia Dortmund",
  Inter: "Inter Milan",
  Milan: "AC Milan",
  PSG: "Paris Saint-Germain",
  Bayern: "Bayern Munich",
  "Bayern Munich": "Bayern Munich",
  Brighton: "Brighton and Hove Albion",
  Wolves: "Wolverhampton Wanderers",
  Leipzig: "RB Leipzig",
  Sporting: "Sporting CP",
  Athletic: "Athletic Bilbao",
  Porto: "FC Porto",
  Betis: "Real Betis",
  "Real Betis": "Real Betis",
  "AC Milan": "AC Milan",
  Shakhtar: "Shakhtar Donetsk",
  Sparta: "Sparta Rotterdam",
  Sassuolo: "Sassuolo",
  "Al-Ahli": "Al-Ahli",
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function resolveClubName(club) {
  return CLUB_ALIASES[club] ?? club;
}

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function clubMatches(candidate, target) {
  const a = normalize(resolveClubName(candidate));
  const b = normalize(resolveClubName(target));
  if (!a || !b) return false;
  return a.includes(b) || b.includes(a);
}

async function fetchJson(url, attempt = 0) {
  await sleep(DELAY_MS);
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok || text.includes("error code: 1015")) {
    if (attempt < 4) {
      await sleep(2000 * (attempt + 1));
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`Failed ${url}: ${res.status}`);
  }
  return JSON.parse(text);
}

async function lookupClubBadge(club) {
  const query = resolveClubName(club);
  const data = await fetchJson(
    `${API}/searchteams.php?t=${encodeURIComponent(query)}`,
  );
  const teams = data.teams ?? [];
  const match =
    teams.find((t) => clubMatches(t.strTeam ?? "", club)) ?? teams[0];
  return match?.strBadge ?? null;
}

function collectClubs() {
  const overrides = JSON.parse(readFileSync(OVERRIDES_PATH, "utf8"));
  const byKey = new Map();

  for (const key of Object.keys(overrides.clubs ?? {})) {
    byKey.set(key, key);
  }

  const dbSource = readFileSync(`${ROOT}/src/lib/player-database.ts`, "utf8");
  const extraSource = readFileSync(`${ROOT}/src/lib/player-database-extra.ts`, "utf8");
  for (const source of [dbSource, extraSource]) {
    for (const m of source.matchAll(/club:\s*"([^"]+)"/g)) {
      const club = m[1];
      if (!club || club === "Free Agent") continue;
      byKey.set(club.trim().toLowerCase(), club.trim());
    }
  }

  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

async function main() {
  const overrides = JSON.parse(readFileSync(OVERRIDES_PATH, "utf8"));
  const clubNames = collectClubs();
  const clubs = {};

  let i = 0;
  for (const club of clubNames) {
    i++;
    const key = club.trim().toLowerCase();
    process.stdout.write(`[${i}/${clubNames.length}] ${club}... `);
    try {
      const badge = await lookupClubBadge(club);
      if (badge) {
        clubs[key] = badge;
        console.log("ok");
      } else {
        console.log("miss");
      }
    } catch (e) {
      console.log("error", e.message);
    }
  }

  overrides.clubs = clubs;
  overrides.clubBadgesGeneratedAt = new Date().toISOString();
  writeFileSync(OVERRIDES_PATH, JSON.stringify(overrides, null, 2));
  console.log(`Done. ${Object.keys(clubs).length} club badges.`);
}

main();
