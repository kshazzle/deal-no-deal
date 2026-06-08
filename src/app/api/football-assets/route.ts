import {
  getCachedAssets,
  resolvePlayerAssets,
  resolvePlayerAssetsBatch,
} from "@/lib/football-assets-server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name")?.trim();
  const club = searchParams.get("club")?.trim() ?? "";

  if (!name) {
    return NextResponse.json(
      { photoUrl: null, clubLogoUrl: null },
      { status: 400 },
    );
  }

  const cached = getCachedAssets(name, club);
  if (cached) return NextResponse.json(cached);

  const payload = await resolvePlayerAssets(name, club);
  return NextResponse.json(payload);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      players?: { name: string; club: string }[];
    };

    if (!body.players?.length) {
      return NextResponse.json({}, { status: 400 });
    }

    const assets = await resolvePlayerAssetsBatch(body.players);
    return NextResponse.json(assets);
  } catch {
    return NextResponse.json({}, { status: 400 });
  }
}
