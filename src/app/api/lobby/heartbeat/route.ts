import { heartbeatLobby, loadLobbySnapshot } from "@/lib/lobby-store";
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
    };

    const lobbyId = body.lobbyId?.trim();
    const playerId = body.playerId?.trim();

    if (!lobbyId || !playerId) {
      return Response.json(
        { error: "lobbyId and playerId required" },
        { status: 400 },
      );
    }

    await heartbeatLobby(lobbyId, playerId);
    const snapshot = await loadLobbySnapshot(lobbyId);
    if (!snapshot) {
      return Response.json({ error: "Lobby not found" }, { status: 404 });
    }

    return snapshotResponse(snapshot, playerId);
  } catch (error) {
    return lobbyErrorResponse(error);
  }
}
