export type PlayerTier = "iconic" | "legendary" | "rare" | "common";

export type SquadPlayer = {
  name: string;
  club: string;
  rating: number;
  nationality: string;
  tier: PlayerTier;
};

export function tierFromRating(rating: number): PlayerTier {
  if (rating >= 93) return "iconic";
  if (rating >= 85) return "legendary";
  if (rating >= 79) return "rare";
  return "common";
}
