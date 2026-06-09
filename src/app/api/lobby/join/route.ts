import { joinLobby } from "@/lib/lobby-store";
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
      code?: string;
      displayName?: string;
      playerId?: string;
    };

    const code = body.code?.trim().toUpperCase();
    const displayName = body.displayName?.trim();
    const playerId = body.playerId?.trim() || randomUUID();

    if (!code || !displayName) {
      return Response.json(
        { error: "Code and display name required" },
        { status: 400 },
      );
    }

    const result = await joinLobby(code, displayName, playerId);
    if (!result) {
      return Response.json({ error: "Lobby not found" }, { status: 404 });
    }

    return snapshotResponse(result.snapshot, result.playerId);
  } catch (error) {
    if (error instanceof Error && error.message === "Lobby is full") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return lobbyErrorResponse(error);
  }
}
