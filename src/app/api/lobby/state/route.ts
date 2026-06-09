import { loadLobbyByCode } from "@/lib/lobby-store";
import { ensureLobbyApi } from "@/lib/lobby-api-utils";

export async function GET(request: Request) {
  const blocked = ensureLobbyApi();
  if (blocked) return blocked;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const playerId = searchParams.get("playerId")?.trim() ?? "";

  if (!code) {
    return Response.json({ error: "code required" }, { status: 400 });
  }

  const snapshot = await loadLobbyByCode(code);
  if (!snapshot) {
    return Response.json({ error: "Lobby not found" }, { status: 404 });
  }

  const member = playerId
    ? snapshot.players.find((p) => p.id === playerId)
    : undefined;

  return Response.json({
    lobbyId: snapshot.lobby.id,
    code: snapshot.lobby.code,
    playerId: member?.id ?? playerId,
    isMember: Boolean(member),
    lobby: snapshot.lobby,
    players: snapshot.players,
  });
}
