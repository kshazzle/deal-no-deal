import { performLobbyAction } from "@/lib/lobby-store";
import type { LobbyAction } from "@/lib/lobby-types";
import {
  ensureLobbyApi,
  lobbyErrorResponse,
  snapshotResponse,
} from "@/lib/lobby-api-utils";

export async function POST(request: Request) {
  const blocked = ensureLobbyApi();
  if (blocked) return blocked;

  try {
    const body = (await request.json()) as {
      lobbyId?: string;
      playerId?: string;
      action?: LobbyAction;
    };

    const lobbyId = body.lobbyId?.trim();
    const playerId = body.playerId?.trim();
    const action = body.action;

    if (!lobbyId || !playerId || !action?.type) {
      return Response.json(
        { error: "lobbyId, playerId, and action required" },
        { status: 400 },
      );
    }

    const snapshot = await performLobbyAction(lobbyId, playerId, action);
    if (!snapshot) {
      return Response.json({ error: "Action failed" }, { status: 500 });
    }

    return snapshotResponse(snapshot, playerId);
  } catch (error) {
    return lobbyErrorResponse(error);
  }
}
