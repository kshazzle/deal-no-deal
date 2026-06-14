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

    const snapshot = await heartbeatLobby(lobbyId, playerId);
    if (snapshot) {
      return snapshotResponse(snapshot, playerId);
    }

    return Response.json({ ok: true, playerId });
  } catch (error) {
    return lobbyErrorResponse(error);
  }
}
