"use client";

import { useCallback, useEffect, useState } from "react";
import type { LobbyPlayerRow, LobbyRow, LobbySnapshot } from "./lobby-types";
import {
  apiLobbyHeartbeat,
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
  if (currentIdx > incomingIdx) return current;
  return incoming;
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

function mergeSnapshot(
  current: LobbySnapshot,
  partial: Partial<LobbySnapshot>,
): LobbySnapshot {
  return {
    lobby: partial.lobby
      ? mergeLobbyPhase(current.lobby, partial.lobby)
      : current.lobby,
    players: partial.players
      ? mergePlayers(current.players, partial.players)
      : current.players,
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

    const tick = () => {
      void apiLobbyHeartbeat(lobbyId, playerId)
        .then(applyResponse)
        .catch((err: Error) => setError(err.message));
    };

    tick();
    const interval = setInterval(tick, 15_000);
    return () => clearInterval(interval);
  }, [lobbyId, playerId, applyResponse]);

  return { snapshot, error, applyResponse, setError };
}
