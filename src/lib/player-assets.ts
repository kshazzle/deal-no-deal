import { getOverrideAssets } from "@/lib/player-photo-overrides";

export type PlayerAssets = {
  photoUrl: string | null;
  clubLogoUrl: string | null;
};

const cache = new Map<string, PlayerAssets>();
const inflight = new Map<string, Promise<PlayerAssets>>();
const listeners = new Set<() => void>();

export function assetKey(name: string, club: string): string {
  return `${name.trim().toLowerCase()}|${club.trim().toLowerCase()}`;
}

function notify(): void {
  listeners.forEach((fn) => fn());
}

export function subscribeAssets(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readBundledAssets(name: string, club: string): PlayerAssets | undefined {
  const key = assetKey(name, club);
  const hit = cache.get(key);
  if (hit) return hit;

  const bundled = getOverrideAssets(name, club);
  if (!bundled.photoUrl && !bundled.clubLogoUrl) return undefined;

  cache.set(key, bundled);
  return bundled;
}

export const SERVER_ASSETS: PlayerAssets = {
  photoUrl: null,
  clubLogoUrl: null,
};

export function getCachedAssets(
  name: string,
  club: string,
): PlayerAssets | undefined {
  return readBundledAssets(name, club);
}

export async function fetchPlayerAssets(
  name: string,
  club: string,
): Promise<PlayerAssets> {
  const key = assetKey(name, club);
  const hit = cache.get(key);
  if (hit) return hit;

  const bundled = readBundledAssets(name, club);
  if (bundled) {
    notify();
    return bundled;
  }

  const pending = inflight.get(key);
  if (pending) return pending;

  const request = fetch(
    `/api/football-assets?${new URLSearchParams({ name, club })}`,
  )
    .then(async (res) => {
      if (!res.ok) throw new Error("asset lookup failed");
      return res.json() as Promise<PlayerAssets>;
    })
    .then((assets) => {
      if (assets.photoUrl || assets.clubLogoUrl) {
        cache.set(key, assets);
      }
      inflight.delete(key);
      notify();
      return assets;
    })
    .catch(() => {
      inflight.delete(key);
      notify();
      return { photoUrl: null, clubLogoUrl: null };
    });

  inflight.set(key, request);
  return request;
}

const BATCH_SIZE = 8;

export async function prefetchPlayerAssetsBatch(
  players: { name: string; club: string }[],
): Promise<void> {
  const seen = new Set<string>();
  const missing: { name: string; club: string }[] = [];

  for (const p of players) {
    const key = assetKey(p.name, p.club);
    if (cache.has(key) || seen.has(key)) continue;
    seen.add(key);
    missing.push(p);
  }

  if (missing.length === 0) return;

  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const chunk = missing.slice(i, i + BATCH_SIZE);
    try {
      const res = await fetch("/api/football-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: chunk }),
      });
      if (!res.ok) continue;

      const batch = (await res.json()) as Record<string, PlayerAssets>;
      for (const [key, assets] of Object.entries(batch)) {
        if (assets.photoUrl || assets.clubLogoUrl) {
          cache.set(key, assets);
        }
      }
      notify();

      const missed = chunk.filter((p) => {
        const key = assetKey(p.name, p.club);
        const assets = batch[key];
        return !assets?.photoUrl && !assets?.clubLogoUrl;
      });
      if (missed.length > 0) {
        await Promise.all(missed.map((p) => fetchPlayerAssets(p.name, p.club)));
      }
    } catch {
      await Promise.all(chunk.map((p) => fetchPlayerAssets(p.name, p.club)));
    }
  }
}

export function prefetchPlayerAssets(name: string, club: string): void {
  void fetchPlayerAssets(name, club);
}

export type ImageStats = {
  loaded: number;
  total: number;
  withPhoto: number;
};

const SERVER_IMAGE_STATS: ImageStats = {
  loaded: 0,
  total: 0,
  withPhoto: 0,
};

let stableStats: ImageStats = SERVER_IMAGE_STATS;
let stableStatsSignature = "";

export function getServerImageStats(): ImageStats {
  return SERVER_IMAGE_STATS;
}

export function getStableImageStats(
  players: { name: string; club: string }[],
): ImageStats {
  let withPhoto = 0;
  let loaded = 0;
  for (const p of players) {
    const assets = cache.get(assetKey(p.name, p.club));
    if (assets) {
      loaded++;
      if (assets.photoUrl) withPhoto++;
    }
  }

  const signature = `${loaded}:${players.length}:${withPhoto}`;
  if (signature !== stableStatsSignature) {
    stableStatsSignature = signature;
    stableStats = { loaded, total: players.length, withPhoto };
  }
  return stableStats;
}
