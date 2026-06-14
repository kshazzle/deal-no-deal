"use client";

import { useCallback, useEffect, useState } from "react";
import type { LobbyPlayerRow, LobbyRow, LobbySnapshot } from "./lobby-types";
import { mergeTakenCases } from "./multiplayer-game";
import {
  apiLobbyHeartbeat,
  isLobbyApiResponse,
  subscribeLobby,
  type LobbyApiResponse,
} from "./lobby-client";

const LOBBY_PHASE_ORDER = [
  "picking",
  "banker",
  "repick",
  "reveal",
  "finished",
] as const;

function mergeLobbyPhase(current: LobbyRow, incoming: LobbyRow): LobbyRow {
  const currentIdx = LOBBY_PHASE_ORDER.indexOf(current.lobby_phase);
  const incomingIdx = LOBBY_PHASE_ORDER.indexOf(incoming.lobby_phase);
  const taken_cases = mergeTakenCases(current.taken_cases, incoming.taken_cases);
  if (currentIdx > incomingIdx) {
    return { ...current, taken_cases };
  }
  return { ...incoming, taken_cases };
}

function mergePlayer(
  current: LobbyPlayerRow,
  incoming: LobbyPlayerRow,
): LobbyPlayerRow {
  if (current.picked_this_round && !incoming.picked_this_round) {
    return current;
  }
  if (current.squad.length > incoming.squad.length) {
    return current;
  }
  if (
    current.personal_phase === null &&
    incoming.personal_phase !== null &&
    current.pending_case === null &&
    incoming.pending_case !== null
  ) {
    return incoming;
  }
  return incoming;
}

function mergePlayers(
  current: LobbyPlayerRow[],
  incoming: LobbyPlayerRow[],
): LobbyPlayerRow[] {
  return incoming.map((player) => {
    const prev = current.find((p) => p.id === player.id);
    return prev ? mergePlayer(prev, player) : player;
  });
}

function mergePlayerUpdates(
  current: LobbyPlayerRow[],
  updates: LobbyPlayerRow[],
): LobbyPlayerRow[] {
  if (updates.length === 0) return current;
  const byId = new Map(current.map((player) => [player.id, player]));
  for (const update of updates) {
    const prev = byId.get(update.id);
    byId.set(update.id, prev ? mergePlayer(prev, update) : update);
  }
  return [...byId.values()].sort((a, b) => a.seat_order - b.seat_order);
}

function mergeSnapshot(
  current: LobbySnapshot,
  partial: Partial<LobbySnapshot> & { playerUpdates?: LobbyPlayerRow[] },
): LobbySnapshot {
  const players = partial.players
    ? mergePlayers(current.players, partial.players)
    : partial.playerUpdates
      ? mergePlayerUpdates(current.players, partial.playerUpdates)
      : current.players;

  return {
    lobby: partial.lobby
      ? mergeLobbyPhase(current.lobby, partial.lobby)
      : current.lobby,
    players,
  };
}

export function useLobbyState(
  lobbyId: string | null,
  playerId: string | null,
  initial: LobbySnapshot | null,
) {
  const [snapshot, setSnapshot] = useState<LobbySnapshot | null>(initial);
  const [error, setError] = useState<string | null>(null);

  const applyResponse = useCallback((data: LobbyApiResponse) => {
    setSnapshot({ lobby: data.lobby, players: data.players });
    setError(null);
  }, []);

  useEffect(() => {
    if (!lobbyId || !playerId) return;

    const unsubscribe = subscribeLobby(lobbyId, (partial) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        return mergeSnapshot(prev, partial);
      });
    });

    return unsubscribe;
  }, [lobbyId, playerId]);

  useEffect(() => {
    if (!lobbyId || !playerId) return;
    if (snapshot?.lobby.status !== "waiting") return;

    const tick = () => {
      void apiLobbyHeartbeat(lobbyId, playerId)
        .then((data) => {
          if (isLobbyApiResponse(data)) applyResponse(data);
        })
        .catch((err: Error) => setError(err.message));
    };

    tick();
    const interval = setInterval(tick, 15_000);
    return () => clearInterval(interval);
  }, [lobbyId, playerId, snapshot?.lobby.status, applyResponse]);

  return { snapshot, error, applyResponse, setError };
}
