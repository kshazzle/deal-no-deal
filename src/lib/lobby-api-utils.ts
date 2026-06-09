import { NextResponse } from "next/server";
import { LobbyActionError } from "@/lib/lobby-store";
import { isLobbyApiConfigured } from "@/lib/supabase-server";

export function lobbyNotConfigured() {
  return NextResponse.json(
    { error: "Multiplayer is not configured on this server" },
    { status: 503 },
  );
}

export function lobbyErrorResponse(error: unknown) {
  if (error instanceof LobbyActionError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error("Lobby API error:", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export function ensureLobbyApi() {
  if (!isLobbyApiConfigured()) return lobbyNotConfigured();
  return null;
}

export function snapshotResponse(
  snapshot: { lobby: { id: string; code: string }; players: unknown[] },
  playerId: string,
) {
  return NextResponse.json({
    lobbyId: snapshot.lobby.id,
    code: snapshot.lobby.code,
    playerId,
    lobby: snapshot.lobby,
    players: snapshot.players,
  });
}
