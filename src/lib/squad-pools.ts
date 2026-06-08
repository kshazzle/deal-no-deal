import { PLAYER_DATABASE } from "./player-database";
import {
  tierFromRating,
  type PlayerTier,
  type SquadPlayer,
} from "./player-types";

export type { PlayerTier, SquadPlayer };
export { tierFromRating };

export type PositionRound = {
  id: string;
  label: string;
  hostLine: string;
  emoji: string;
};

export const POSITIONS: PositionRound[] = [
  {
    id: "striker",
    label: "Striker",
    hostLine: "First up — striker. Ten briefcases, one signing.",
    emoji: "⚽",
  },
  {
    id: "winger",
    label: "Winger",
    hostLine: "Wide threat needed. Pick your case.",
    emoji: "🪽",
  },
  {
    id: "midfielder",
    label: "Midfielder",
    hostLine: "Engine room — ten cases on the desk.",
    emoji: "🎯",
  },
  {
    id: "fullback",
    label: "Full-back",
    hostLine: "Defensive wide role. Choose a briefcase.",
    emoji: "🏃",
  },
  {
    id: "centerback",
    label: "Centre-back",
    hostLine: "Last position — shore up the back line.",
    emoji: "🛡️",
  },
];

export const TIER_STYLES: Record<
  PlayerTier,
  { label: string; badge: string }
> = {
  iconic: {
    label: "Iconic",
    badge: "border-rose-400/50 bg-rose-500/15 text-rose-300",
  },
  legendary: {
    label: "Legendary",
    badge: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  rare: {
    label: "Rare",
    badge: "border-purple-500/40 bg-purple-500/10 text-purple-300",
  },
  common: {
    label: "Common",
    badge: "border-zinc-500/40 bg-zinc-500/10 text-zinc-400",
  },
};

export const CASE_COUNT = 10;

/** Tier quotas for each 10-case board */
const BOARD_QUOTA: Record<PlayerTier, number> = {
  iconic: 1,
  legendary: 3,
  rare: 3,
  common: 3,
};

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickRandom<T>(items: T[]): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.floor(Math.random() * items.length)];
}

function medianRating(ratings: number[]): number {
  const sorted = [...ratings].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return sorted[mid];
}

export type CaseOption = {
  caseNumber: number;
  player: SquadPlayer;
};

function availablePool(
  positionId: string,
  excludeNames: Set<string>,
): SquadPlayer[] {
  return PLAYER_DATABASE[positionId].filter((p) => !excludeNames.has(p.name));
}

/** Random 10-case board with a guaranteed mix of all four tiers */
export function buildRoundCases(
  positionId: string,
  excludeNames: string[] = [],
): CaseOption[] {
  const excluded = new Set(excludeNames);
  const pool = shuffle(availablePool(positionId, excluded));
  const byTier = {
    iconic: pool.filter((p) => p.tier === "iconic"),
    legendary: pool.filter((p) => p.tier === "legendary"),
    rare: pool.filter((p) => p.tier === "rare"),
    common: pool.filter((p) => p.tier === "common"),
  };

  const selected: SquadPlayer[] = [];
  const used = new Set<string>();

  const takeFrom = (tier: PlayerTier, count: number) => {
    const candidates = shuffle(byTier[tier]);
    for (const player of candidates) {
      if (selected.length >= CASE_COUNT) break;
      if (used.has(player.name)) continue;
      selected.push(player);
      used.add(player.name);
      if (selected.filter((p) => p.tier === tier).length >= count) break;
    }
  };

  (Object.keys(BOARD_QUOTA) as PlayerTier[]).forEach((tier) => {
    takeFrom(tier, BOARD_QUOTA[tier]);
  });

  // Fill any gaps from remaining pool
  for (const player of pool) {
    if (selected.length >= CASE_COUNT) break;
    if (used.has(player.name)) continue;
    selected.push(player);
    used.add(player.name);
  }

  return shuffle(selected.slice(0, CASE_COUNT)).map((player, i) => ({
    caseNumber: i + 1,
    player,
  }));
}

/**
 * Banker always offers a middle-of-the-road player — close to the board
 * median, never the best or worst on the table.
 */
export function generateBankerOffer(
  positionId: string,
  boardCases: CaseOption[],
  excludeNames: string[] = [],
): SquadPlayer {
  const onBoard = new Set(boardCases.map((c) => c.player.name));
  const excluded = new Set([...excludeNames, ...onBoard]);

  const boardRatings = boardCases.map((c) => c.player.rating).sort((a, b) => a - b);
  const median = medianRating(boardRatings);
  const min = boardRatings[0];
  const max = boardRatings[boardRatings.length - 1];

  const pool = availablePool(positionId, excluded);

  // Target: within ±2 of median, but strictly between min and max
  const inSweetSpot = (rating: number) =>
    rating > min + 1 &&
    rating < max - 1 &&
    Math.abs(rating - median) <= 2;

  let candidates = pool.filter((p) => inSweetSpot(p.rating));

  // Widen to ±4 of median if needed
  if (candidates.length === 0) {
    candidates = pool.filter(
      (p) =>
        p.rating > min &&
        p.rating < max &&
        Math.abs(p.rating - median) <= 4,
    );
  }

  // Last resort: closest to median, not on board
  if (candidates.length === 0) {
    candidates = [...pool].sort(
      (a, b) => Math.abs(a.rating - median) - Math.abs(b.rating - median),
    );
  }

  const picked = pickRandom(
    candidates.slice(0, Math.min(5, candidates.length)),
  );

  if (picked) return picked;

  // Fallback synthetic mid-tier offer (should rarely happen)
  return {
    name: "Transfer Target",
    club: "Available",
    rating: median,
    nationality: "🌍",
    tier: tierFromRating(median),
  };
}

export function getHostReaction(
  picked: SquadPlayer,
  allCases: CaseOption[],
  pickedCase: number | null,
  fromOffer = false,
): string {
  const best = Math.max(...allCases.map((c) => c.player.rating));
  const worst = Math.min(...allCases.map((c) => c.player.rating));
  const missed = allCases
    .filter((c) => c.caseNumber !== pickedCase)
    .map((c) => `#${c.caseNumber} ${c.player.name}`)
    .join(" · ");

  if (fromOffer) {
    return `Banker's player signed. Unopened cases held: ${missed}.`;
  }
  if (picked.rating === best) {
    return `Best on the board — ${picked.name}. The rest: ${missed}.`;
  }
  if (picked.rating === worst) {
    return `Tough break — ${picked.name} was the lowest case. Others: ${missed}.`;
  }
  if (picked.rating >= best - 3) {
    const top = allCases.find((c) => c.player.rating === best);
    return `Strong pick. Case ${top?.caseNumber} had ${top?.player.name}.`;
  }
  return `${picked.name} locked in. You missed: ${missed}.`;
}

export function rateSquad(players: SquadPlayer[]): {
  score: number;
  grade: string;
  verdict: string;
} {
  const score = Math.round(
    players.reduce((sum, p) => sum + p.rating, 0) / players.length,
  );

  const grades: [number, string, string][] = [
    [88, "S", "World-class window — every pick landed."],
    [84, "A", "Smart business. The board approves."],
    [80, "B", "Solid squad with room to grow."],
    [76, "C", "Mixed window — a few gambles didn't pay."],
    [0, "D", "Rebuild season. Back to the drawing board."],
  ];

  const match = grades.find(([min]) => score >= min)!;
  return { score, grade: match[1], verdict: match[2] };
}
