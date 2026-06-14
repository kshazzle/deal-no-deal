"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import MultiplayerGame from "@/components/MultiplayerGame";
import { apiJoinLobby } from "@/lib/lobby-client";
import {
  getOrCreatePlayerId,
  getRememberedLobbyPlayer,
  rememberLobbyPlayer,
} from "@/lib/lobby-player-id";
import type { LobbySnapshot } from "@/lib/lobby-types";
import Link from "next/link";

type StateResponse = {
  lobbyId: string;
  code: string;
  playerId: string;
  isMember: boolean;
  lobby: LobbySnapshot["lobby"];
  players: LobbySnapshot["players"];
};

export default function LobbyPage() {
  const params = useParams<{ code: string }>();
  const code = params.code?.toUpperCase() ?? "";

  const [snapshot, setSnapshot] = useState<LobbySnapshot | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [lobbyId, setLobbyId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [joining, setJoining] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsJoin, setNeedsJoin] = useState(false);

  useEffect(() => {
    if (!code) return;

    async function init() {
      setLoading(true);
      setError(null);
      setNeedsJoin(false);

      const remembered = getRememberedLobbyPlayer(code);
      const pid = remembered ?? getOrCreatePlayerId();

      try {
        const res = await fetch(
          `/api/lobby/state?code=${encodeURIComponent(code)}&playerId=${encodeURIComponent(pid)}`,
        );
        if (!res.ok) {
          setError(
            "This lobby code is not active. Ask the host for the link again, or create a new lobby.",
          );
          return;
        }

        const data = (await res.json()) as StateResponse;

        if (data.isMember) {
          setSnapshot({ lobby: data.lobby, players: data.players });
          setPlayerId(data.playerId);
          setLobbyId(data.lobbyId);
          rememberLobbyPlayer(code, data.playerId);
          return;
        }

        setPlayerId(pid);
        setNeedsJoin(true);
      } catch {
        setError("Failed to load lobby. Check your connection and try again.");
      } finally {
        setLoading(false);
      }
    }

    void init();
  }, [code]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const name = displayName.trim();
    if (!name || !code) return;

    setJoining(true);
    setError(null);
    try {
      const pid = playerId ?? getOrCreatePlayerId();
      const data = await apiJoinLobby(code, name, pid);
      setSnapshot({ lobby: data.lobby, players: data.players });
      setPlayerId(data.playerId);
      setLobbyId(data.lobbyId);
      rememberLobbyPlayer(code, data.playerId);
      setNeedsJoin(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join");
    } finally {
      setJoining(false);
    }
  }

  if (needsJoin && !snapshot) {
    return (
      <div className="mx-auto max-w-md space-y-6 rounded-2xl border border-emerald-700/40 bg-zinc-900/80 p-8">
        <div className="text-center">
          <p className="text-xs uppercase tracking-widest text-emerald-500">
            Join lobby
          </p>
          <p className="mt-1 font-mono text-3xl font-black text-white">{code}</p>
        </div>
        <form onSubmit={(e) => void handleJoin(e)} className="space-y-4">
          <input
            type="text"
            data-testid="lobby-join-name"
            maxLength={30}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-white"
          />
          <button
            type="submit"
            data-testid="lobby-join-submit"
            disabled={!displayName.trim() || joining}
            className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white disabled:opacity-50"
          >
            {joining ? "Joining…" : "Join lobby"}
          </button>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </form>
        <p className="text-center">
          <Link href="/lobby/create" className="text-sm text-emerald-400">
            Create a new lobby
          </Link>
        </p>
      </div>
    );
  }

  if (!snapshot || !playerId || !lobbyId) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="text-zinc-400">{loading ? "Loading lobby…" : error}</p>
        {!loading && error && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl border border-zinc-600 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
          >
            Retry
          </button>
        )}
        {!loading && (
          <Link href="/lobby/create" className="block text-sm text-emerald-400">
            Create a new lobby
          </Link>
        )}
      </div>
    );
  }

  return (
    <MultiplayerGame
      initial={snapshot}
      playerId={playerId}
      lobbyId={lobbyId}
    />
  );
}
