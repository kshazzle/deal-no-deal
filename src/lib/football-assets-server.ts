import { clubMatches, resolveClubName } from "@/lib/club-aliases";
import { getOverrideAssets } from "@/lib/player-photo-overrides";

const API_KEY = "123";
const BASE = `https://www.thesportsdb.com/api/v1/json/${API_KEY}`;

export type PlayerAssets = {
  photoUrl: string | null;
  clubLogoUrl: string | null;
};

type SportsDbPlayer = {
  idPlayer?: string;
  idTeam?: string;
  strPlayer?: string;
  strTeam?: string;
  strThumb?: string | null;
  strCutout?: string | null;
};

type SportsDbTeam = {
  strBadge?: string | null;
  strTeam?: string;
};

const responseCache = new Map<string, { data: PlayerAssets; at: number }>();
const CACHE_MS = 7 * 24 * 60 * 60 * 1000;

export function assetCacheKey(name: string, club: string): string {
  return `${name.trim().toLowerCase()}|${club.trim().toLowerCase()}`;
}

export function getCachedAssets(
  name: string,
  club: string,
): PlayerAssets | undefined {
  const key = assetCacheKey(name, club);
  const hit = responseCache.get(key);
  if (!hit || Date.now() - hit.at >= CACHE_MS) return undefined;
  return hit.data;
}

const MIN_REQUEST_GAP_MS = 150;
let lastRequestAt = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson<T>(url: string, attempt = 0): Promise<T> {
  const now = Date.now();
  const wait = MIN_REQUEST_GAP_MS - (now - lastRequestAt);
  if (wait > 0) await sleep(wait);
  lastRequestAt = Date.now();

  const res = await fetch(url, { next: { revalidate: 604800 } });
  const body = await res.text();

  if (!res.ok || body.includes("error code: 1015")) {
    if (attempt < 3) {
      await sleep(800 * (attempt + 1));
      return fetchJson<T>(url, attempt + 1);
    }
    throw new Error(`SportsDB ${res.status}`);
  }

  return JSON.parse(body) as T;
}

function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "");
}

function searchQueries(name: string): string[] {
  const parts = name.split(/\s+/).filter(Boolean);
  const last = parts[parts.length - 1] ?? name;
  const ascii = stripAccents(name);

  const queries = [
    name.replace(/\s+/g, "_"),
    ascii.replace(/\s+/g, "_"),
    parts.length > 1 ? `${parts[0]}_${last}` : null,
    name.replace(/\s+Jr\.?$/i, "").replace(/\s+/g, "_"),
    stripAccents(name).replace(/\s+Jr\.?$/i, "").replace(/\s+/g, "_"),
  ].filter((q): q is string => Boolean(q && q.length > 2));

  return [...new Set(queries)];
}

/** Last-name-only search is ambiguous ("Rice", "Carlos") — use only as fallback */
function fallbackSearchQueries(name: string): string[] {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return [];

  const last = stripAccents(parts[parts.length - 1] ?? "");
  if (last.length < 6) return [];

  return [last];
}

function nameSimilarity(playerName: string, targetName: string): number {
  const a = stripAccents(playerName).toLowerCase();
  const b = stripAccents(targetName).toLowerCase();
  if (a === b) return 12;
  if (a.includes(b) || b.includes(a)) return 8;

  const lastA = a.split(/\s+/).pop() ?? "";
  const lastB = b.split(/\s+/).pop() ?? "";
  if (lastA.length > 3 && lastA === lastB) return 5;

  return 0;
}

function pickPlayer(
  players: SportsDbPlayer[],
  club: string,
  targetName: string,
): SportsDbPlayer | undefined {
  if (players.length === 0) return undefined;
  if (players.length === 1) return players[0];

  const ranked = players
    .map((player) => {
      const team = player.strTeam ?? "";
      let score = nameSimilarity(player.strPlayer ?? "", targetName);

      if (club && club !== "Free Agent") {
        if (clubMatches(team, club)) score += 10;
        else if (clubMatches(team, resolveClubName(club))) score += 8;
      }

      if (player.strCutout?.trim()) score += 4;
      else if (player.strThumb?.trim()) score += 1;

      return { player, score };
    })
    .sort((a, b) => b.score - a.score);

  return ranked[0].player;
}

async function fetchPlayersForQuery(query: string): Promise<SportsDbPlayer[]> {
  const data = await fetchJson<{ player: SportsDbPlayer[] | null }>(
    `${BASE}/searchplayers.php?p=${encodeURIComponent(query)}`,
  );
  return data.player ?? [];
}

async function searchPlayers(name: string): Promise<SportsDbPlayer[]> {
  const seen = new Set<string>();
  const results: SportsDbPlayer[] = [];

  const addPlayers = (players: SportsDbPlayer[]) => {
    for (const player of players) {
      const id = player.idPlayer ?? player.strPlayer;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      results.push(player);
    }
  };

  for (const query of searchQueries(name)) {
    try {
      addPlayers(await fetchPlayersForQuery(query));
    } catch {
      // try next query shape
    }
  }

  if (results.length === 0) {
    for (const query of fallbackSearchQueries(name)) {
      try {
        addPlayers(await fetchPlayersForQuery(query));
      } catch {
        // try next fallback
      }
    }
  }

  return results;
}

async function lookupTeamBadge(teamId: string): Promise<string | null> {
  const data = await fetchJson<{ teams: SportsDbTeam[] | null }>(
    `${BASE}/lookupteam.php?id=${teamId}`,
  );
  return data.teams?.[0]?.strBadge ?? null;
}

async function searchTeamBadge(club: string): Promise<string | null> {
  const query = resolveClubName(club);
  if (!query) return null;

  const data = await fetchJson<{ teams: SportsDbTeam[] | null }>(
    `${BASE}/searchteams.php?t=${encodeURIComponent(query)}`,
  );
  const teams = data.teams ?? [];
  const match =
    teams.find((t) => clubMatches(t.strTeam ?? "", club)) ?? teams[0];
  return match?.strBadge ?? null;
}

export async function resolvePlayerAssets(
  name: string,
  club: string,
): Promise<PlayerAssets> {
  const key = assetCacheKey(name, club);
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.data;
  }

  const bundled = getOverrideAssets(name, club);
  if (bundled.photoUrl || bundled.clubLogoUrl) {
    responseCache.set(key, { data: bundled, at: Date.now() });
    return bundled;
  }

  try {
    const players = await searchPlayers(name);
    const match = pickPlayer(players, club, name);

    const photoUrl =
      match?.strCutout?.trim() || match?.strThumb?.trim() || null;

    let clubLogoUrl: string | null = null;
    if (match?.idTeam) {
      clubLogoUrl = await lookupTeamBadge(match.idTeam);
    }
    if (!clubLogoUrl && club && club !== "Free Agent") {
      clubLogoUrl = await searchTeamBadge(club);
    }

    const payload = { photoUrl, clubLogoUrl };
    if (photoUrl || clubLogoUrl) {
      responseCache.set(key, { data: payload, at: Date.now() });
    }
    return payload;
  } catch {
    return { photoUrl: null, clubLogoUrl: null };
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function worker(): Promise<void> {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
  return results;
}

export async function resolvePlayerAssetsBatch(
  players: { name: string; club: string }[],
): Promise<Record<string, PlayerAssets>> {
  const unique = new Map<string, { name: string; club: string }>();
  for (const p of players) {
    unique.set(assetCacheKey(p.name, p.club), p);
  }

  const entries = [...unique.entries()];
  const resolved = await mapWithConcurrency(entries, 1, async ([key, player]) => {
    const assets = await resolvePlayerAssets(player.name, player.club);
    return [key, assets] as const;
  });

  return Object.fromEntries(resolved);
}
