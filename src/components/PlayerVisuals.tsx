"use client";

import {
  assetKey,
  fetchPlayerAssets,
  getCachedAssets,
  SERVER_ASSETS,
  subscribeAssets,
} from "@/lib/player-assets";
import Image from "next/image";
import { useEffect, useSyncExternalStore } from "react";

type Size = "xs" | "sm" | "md" | "lg";

const PHOTO_SIZE: Record<Size, string> = {
  xs: "h-8 w-8",
  sm: "h-10 w-10",
  md: "h-16 w-16",
  lg: "h-14 w-14 sm:h-16 sm:w-16",
};

const LOGO_SIZE: Record<Size, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 22,
};

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function useAssets(name: string, club: string) {
  const key = assetKey(name, club);

  const assets = useSyncExternalStore(
    subscribeAssets,
    () => getCachedAssets(name, club) ?? SERVER_ASSETS,
    () => SERVER_ASSETS,
  );

  useEffect(() => {
    const cached = getCachedAssets(name, club);
    if (cached?.photoUrl || cached?.clubLogoUrl) return;

    void fetchPlayerAssets(name, club);

    const retry = window.setTimeout(() => {
      const hit = getCachedAssets(name, club);
      if (!hit?.photoUrl && !hit?.clubLogoUrl) {
        void fetchPlayerAssets(name, club);
      }
    }, 2500);

    return () => window.clearTimeout(retry);
  }, [key, name, club]);

  const loading =
    !assets.photoUrl &&
    !assets.clubLogoUrl &&
    !getCachedAssets(name, club);

  return { ...assets, loading };
}

export function PlayerPhoto({
  name,
  club,
  size = "md",
  className = "",
}: {
  name: string;
  club: string;
  size?: Size;
  className?: string;
}) {
  const { photoUrl, loading } = useAssets(name, club);
  const dim = PHOTO_SIZE[size];

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-zinc-800 ring-1 ring-zinc-600/50 ${dim} ${className}`}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt={name}
          fill
          sizes={size === "lg" ? "64px" : "48px"}
          className="object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-700 to-zinc-900 text-xs font-bold text-zinc-300">
          {loading ? (
            <span className="h-3 w-3 animate-pulse rounded-full bg-zinc-500" />
          ) : (
            initials(name)
          )}
        </div>
      )}
    </div>
  );
}

export function ClubLogo({
  name,
  club,
  size = "sm",
  className = "",
}: {
  name: string;
  club: string;
  size?: Size;
  className?: string;
}) {
  const { clubLogoUrl, loading } = useAssets(name, club);
  const px = LOGO_SIZE[size];

  if (!club || club === "Free Agent") return null;
  if (!clubLogoUrl && !loading) return null;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-md bg-zinc-900/80 ${className}`}
      style={{ width: px, height: px }}
    >
      {clubLogoUrl ? (
        <Image
          src={clubLogoUrl}
          alt={club}
          fill
          sizes={`${px}px`}
          className="object-contain p-0.5"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <span className="h-2 w-2 animate-pulse rounded-full bg-zinc-600" />
        </div>
      )}
    </div>
  );
}

export function PlayerWithClub({
  name,
  club,
  nationality,
  size = "lg",
}: {
  name: string;
  club: string;
  nationality: string;
  size?: Size;
}) {
  return (
    <div className="relative shrink-0">
      <PlayerPhoto name={name} club={club} size={size} />
      <div className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full bg-zinc-950 p-0.5 ring-1 ring-zinc-700">
        <ClubLogo name={name} club={club} size="xs" />
      </div>
      {(!club || club === "Free Agent") && (
        <span className="absolute -bottom-1 -right-1 text-sm">{nationality}</span>
      )}
    </div>
  );
}

export function PlayerCutout({
  name,
  club,
  className = "",
}: {
  name: string;
  club: string;
  className?: string;
}) {
  const { photoUrl, loading } = useAssets(name, club);

  return (
    <div
      className={`relative mx-auto h-28 w-full max-w-[120px] ${className}`}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt={name}
          fill
          sizes="120px"
          className="object-contain object-bottom drop-shadow-lg"
          unoptimized={photoUrl.endsWith(".png")}
        />
      ) : (
        <div className="flex h-full items-end justify-center pb-2">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-700 text-sm font-bold text-zinc-200">
            {loading ? (
              <span className="h-4 w-4 animate-pulse rounded-full bg-zinc-500" />
            ) : (
              initials(name)
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ClubNameWithLogo({
  name,
  club,
}: {
  name: string;
  club: string;
}) {
  if (!club || club === "Free Agent") {
    return <span className="text-sm text-zinc-400">{club || "Free agent"}</span>;
  }

  return (
    <div className="flex items-center justify-center gap-1.5">
      <ClubLogo name={name} club={club} size="sm" />
      <span className="text-sm text-zinc-400">{club}</span>
    </div>
  );
}
