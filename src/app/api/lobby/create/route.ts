import { createLobby } from "@/lib/lobby-store";
import {
  ensureLobbyApi,
  lobbyErrorResponse,
  snapshotResponse,
} from "@/lib/lobby-api-utils";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  const blocked = ensureLobbyApi();
  if (blocked) return blocked;

  try {
    const body = (await request.json()) as {
      displayName?: string;
      maxPlayers?: number;
      playerId?: string;
    };

    const displayName = body.displayName?.trim();
    const maxPlayers = body.maxPlayers ?? 4;
    const playerId = body.playerId?.trim() || randomUUID();

    if (!displayName) {
      return Response.json({ error: "Display name required" }, { status: 400 });
    }
    if (maxPlayers < 2 || maxPlayers > 5) {
      return Response.json(
        { error: "maxPlayers must be between 2 and 5" },
        { status: 400 },
      );
    }

    const result = await createLobby(displayName, maxPlayers, playerId);
    if (!result) {
      return Response.json({ error: "Failed to create lobby" }, { status: 500 });
    }

    return snapshotResponse(result.snapshot, result.playerId);
  } catch (error) {
    return lobbyErrorResponse(error);
  }
}
