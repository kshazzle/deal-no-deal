import {
  applyLobbyAction,
  createLobbyCode,
  LobbyActionError,
  parseLobbyPlayerRow,
  parseLobbyRow,
  startLobbyGame,
} from "./multiplayer-game";
import { getSupabaseServerClient } from "./supabase-server";
import type { LobbyAction, LobbySnapshot } from "./lobby-types";

export async function loadLobbySnapshot(
  lobbyId: string,
): Promise<LobbySnapshot | null> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  const [{ data: lobbyRow, error: lobbyError }, { data: players, error: playersError }] =
    await Promise.all([
      supabase.from("lobbies").select("*").eq("id", lobbyId).single(),
      supabase
        .from("lobby_players")
        .select("*")
        .eq("lobby_id", lobbyId)
        .order("seat_order"),
    ]);

  if (lobbyError || !lobbyRow || playersError || !players) return null;

  return {
    lobby: parseLobbyRow(lobbyRow),
    players: players.map(parseLobbyPlayerRow),
  };
}

export async function loadLobbyByCode(
  code: string,
): Promise<LobbySnapshot | null> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  const { data: lobbyRow, error } = await supabase
    .from("lobbies")
    .select("*")
    .eq("code", code.toUpperCase())
    .single();

  if (error || !lobbyRow) return null;
  return loadLobbySnapshot(lobbyRow.id);
}

async function saveLobbySnapshot(snapshot: LobbySnapshot): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return false;

  const now = new Date().toISOString();
  const { lobby, players } = snapshot;

  for (const player of players) {
    const { error: playerError } = await supabase
      .from("lobby_players")
      .update({
        display_name: player.display_name,
        seat_order: player.seat_order,
        personal_phase: player.personal_phase,
        pending_player: player.pending_player,
        pending_case: player.pending_case,
        banker_offer: player.banker_offer,
        squad: player.squad,
        round_results: player.round_results,
        picked_this_round: player.picked_this_round,
        final_score: player.final_score,
        last_seen_at: player.last_seen_at,
      })
      .eq("id", player.id);

    if (playerError) {
      console.error("Save player error:", playerError.message);
      return false;
    }
  }

  const { error: lobbyError } = await supabase
    .from("lobbies")
    .update({
      host_player_id: lobby.host_player_id,
      max_players: lobby.max_players,
      status: lobby.status,
      round_index: lobby.round_index,
      lobby_phase: lobby.lobby_phase,
      shared_cases: lobby.shared_cases,
      taken_cases: lobby.taken_cases,
      shared_banker_offer: lobby.shared_banker_offer,
      turn_seat: lobby.turn_seat,
      round_first_seat: lobby.round_first_seat,
      host_message: lobby.host_message,
      seed: lobby.seed,
      updated_at: now,
    })
    .eq("id", lobby.id);

  if (lobbyError) {
    console.error("Save lobby error:", lobbyError.message);
    return false;
  }

  return true;
}

export async function createLobby(
  displayName: string,
  maxPlayers: number,
  playerId: string,
): Promise<{ snapshot: LobbySnapshot; playerId: string } | null> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  const code = createLobbyCode();
  const now = new Date().toISOString();

  const { data: lobbyRow, error: lobbyError } = await supabase
    .from("lobbies")
    .insert({
      code,
      host_player_id: playerId,
      max_players: maxPlayers,
      status: "waiting",
      updated_at: now,
    })
    .select("*")
    .single();

  if (lobbyError || !lobbyRow) {
    console.error("Create lobby error:", lobbyError?.message);
    return null;
  }

  const { data: playerRow, error: playerError } = await supabase
    .from("lobby_players")
    .insert({
      id: playerId,
      lobby_id: lobbyRow.id,
      display_name: displayName.slice(0, 30),
      seat_order: 0,
      last_seen_at: now,
    })
    .select("*")
    .single();

  if (playerError || !playerRow) {
    console.error("Create host player error:", playerError?.message);
    return null;
  }

  return {
    snapshot: {
      lobby: parseLobbyRow(lobbyRow),
      players: [parseLobbyPlayerRow(playerRow)],
    },
    playerId,
  };
}

export async function joinLobby(
  code: string,
  displayName: string,
  playerId: string,
): Promise<{ snapshot: LobbySnapshot; playerId: string } | null> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  const snapshot = await loadLobbyByCode(code);
  if (!snapshot) return null;

  if (snapshot.lobby.status !== "waiting") {
    throw new LobbyActionError("Game already started");
  }

  const existing = snapshot.players.find((p) => p.id === playerId);
  if (existing) {
    return { snapshot, playerId };
  }

  if (snapshot.players.length >= snapshot.lobby.max_players) {
    throw new LobbyActionError("Lobby is full");
  }

  const nameTaken = snapshot.players.some(
    (p) => p.display_name.toLowerCase() === displayName.toLowerCase(),
  );
  if (nameTaken) {
    throw new LobbyActionError("Name already taken in this lobby");
  }

  const now = new Date().toISOString();
  const seatOrder = snapshot.players.length;

  const { data: playerRow, error } = await supabase
    .from("lobby_players")
    .insert({
      id: playerId,
      lobby_id: snapshot.lobby.id,
      display_name: displayName.slice(0, 30),
      seat_order: seatOrder,
      last_seen_at: now,
    })
    .select("*")
    .single();

  if (error || !playerRow) {
    console.error("Join lobby error:", error?.message);
    return null;
  }

  return {
    snapshot: {
      lobby: snapshot.lobby,
      players: [...snapshot.players, parseLobbyPlayerRow(playerRow)],
    },
    playerId,
  };
}

export async function startLobby(
  lobbyId: string,
  playerId: string,
): Promise<LobbySnapshot | null> {
  const snapshot = await loadLobbySnapshot(lobbyId);
  if (!snapshot) return null;

  if (snapshot.lobby.host_player_id !== playerId) {
    throw new LobbyActionError("Only the host can start the game");
  }

  const started = startLobbyGame(snapshot);
  const ok = await saveLobbySnapshot(started);
  return ok ? started : null;
}

export async function performLobbyAction(
  lobbyId: string,
  playerId: string,
  action: LobbyAction,
): Promise<LobbySnapshot | null> {
  const snapshot = await loadLobbySnapshot(lobbyId);
  if (!snapshot) return null;

  const next = applyLobbyAction(snapshot, playerId, action);
  const ok = await saveLobbySnapshot(next);
  return ok ? next : null;
}

export async function heartbeatLobby(
  lobbyId: string,
  playerId: string,
): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return false;

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("lobby_players")
    .update({ last_seen_at: now })
    .eq("id", playerId)
    .eq("lobby_id", lobbyId);

  if (error) {
    console.error("Heartbeat error:", error.message);
    return false;
  }

  const snapshot = await loadLobbySnapshot(lobbyId);
  if (!snapshot || snapshot.lobby.status !== "waiting") return true;

  if (snapshot.lobby.host_player_id !== playerId) return true;

  const host = snapshot.players.find((p) => p.id === playerId);
  if (!host) return true;

  const staleMs = 90_000;
  const activePlayers = snapshot.players.filter((p) => {
    if (p.id === playerId) return true;
    return Date.now() - new Date(p.last_seen_at).getTime() < staleMs;
  });

  if (
    activePlayers.some((p) => p.id === snapshot.lobby.host_player_id) ||
    activePlayers.length === 0
  ) {
    return true;
  }

  const newHost = [...activePlayers].sort(
    (a, b) => a.seat_order - b.seat_order,
  )[0];

  const { error: hostError } = await supabase
    .from("lobbies")
    .update({
      host_player_id: newHost.id,
      host_message: `${newHost.display_name} is now the host.`,
      updated_at: now,
    })
    .eq("id", lobbyId);

  return !hostError;
}

export { LobbyActionError };
