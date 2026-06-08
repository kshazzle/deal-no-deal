import overrides from "./player-photo-overrides.json";

type OverrideFile = {
  photos: Record<string, string>;
  clubs: Record<string, string>;
};

const data = overrides as OverrideFile;

export function overrideKey(name: string, club: string): string {
  return `${name.trim().toLowerCase()}|${club.trim().toLowerCase()}`;
}

export function getPhotoOverride(name: string, club: string): string | null {
  return data.photos[overrideKey(name, club)] ?? null;
}

export function getClubLogoOverride(club: string): string | null {
  if (!club || club === "Free Agent") return null;
  return data.clubs[club.trim().toLowerCase()] ?? null;
}

export function getOverrideAssets(
  name: string,
  club: string,
): { photoUrl: string | null; clubLogoUrl: string | null } {
  return {
    photoUrl: getPhotoOverride(name, club),
    clubLogoUrl: getClubLogoOverride(club),
  };
}
