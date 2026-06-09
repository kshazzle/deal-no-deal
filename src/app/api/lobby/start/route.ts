import { startLobby } from "@/lib/lobby-store";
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

    const snapshot = await startLobby(lobbyId, playerId);
    if (!snapshot) {
      return Response.json({ error: "Failed to start lobby" }, { status: 500 });
    }

    return snapshotResponse(snapshot, playerId);
  } catch (error) {
    return lobbyErrorResponse(error);
  }
}
