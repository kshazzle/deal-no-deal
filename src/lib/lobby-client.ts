import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import type { LobbyPlayerRow, LobbyRow, LobbySnapshot } from "./lobby-types";
import { parseLobbyPlayerRow, parseLobbyRow } from "./multiplayer-game";

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export function isLobbyRealtimeConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function subscribeLobby(
  lobbyId: string,
  onUpdate: (
    snapshot: Partial<LobbySnapshot> & { playerUpdates?: LobbyPlayerRow[] },
  ) => void,
): () => void {
  const supabase = getBrowserSupabase();
  if (!supabase) return () => {};

  let channel: RealtimeChannel | null = null;

  channel = supabase
    .channel(`lobby:${lobbyId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "lobbies",
        filter: `id=eq.${lobbyId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === "object") {
          onUpdate({
            lobby: parseLobbyRow(payload.new as Record<string, unknown>),
          });
        }
      },
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "lobby_players",
        filter: `lobby_id=eq.${lobbyId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === "object") {
          onUpdate({
            playerUpdates: [
              parseLobbyPlayerRow(payload.new as Record<string, unknown>),
            ],
          });
        }
      },
    )
    .subscribe();

  return () => {
    if (channel) void supabase.removeChannel(channel);
  };
}

export type LobbyApiResponse = {
  lobbyId: string;
  code: string;
  playerId: string;
  lobby: LobbyRow;
  players: LobbyPlayerRow[];
};

export type LobbyHeartbeatResponse =
  | LobbyApiResponse
  | { ok: true; playerId: string };

export function isLobbyApiResponse(
  data: LobbyHeartbeatResponse,
): data is LobbyApiResponse {
  return "lobby" in data && "players" in data;
}

async function parseResponse(res: Response): Promise<LobbyApiResponse> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Request failed");
  }
  return data as LobbyApiResponse;
}

export async function apiCreateLobby(
  displayName: string,
  maxPlayers: number,
  playerId: string,
): Promise<LobbyApiResponse> {
  const res = await fetch("/api/lobby/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ displayName, maxPlayers, playerId }),
  });
  return parseResponse(res);
}

export async function apiJoinLobby(
  code: string,
  displayName: string,
  playerId: string,
): Promise<LobbyApiResponse> {
  const res = await fetch("/api/lobby/join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, displayName, playerId }),
  });
  return parseResponse(res);
}

export async function apiStartLobby(
  lobbyId: string,
  playerId: string,
): Promise<LobbyApiResponse> {
  const res = await fetch("/api/lobby/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lobbyId, playerId }),
  });
  return parseResponse(res);
}

export async function apiLobbyAction(
  lobbyId: string,
  playerId: string,
  action: { type: string; caseNumber?: number },
): Promise<LobbyApiResponse> {
  const res = await fetch("/api/lobby/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lobbyId, playerId, action }),
  });
  return parseResponse(res);
}

export async function apiLobbyHeartbeat(
  lobbyId: string,
  playerId: string,
): Promise<LobbyHeartbeatResponse> {
  const res = await fetch("/api/lobby/heartbeat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lobbyId, playerId }),
  });
  const data = (await res.json()) as LobbyHeartbeatResponse;
  if (!res.ok) {
    throw new Error(
      "error" in data && typeof data.error === "string"
        ? data.error
        : "Request failed",
    );
  }
  return data;
}
