"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiCreateLobby } from "@/lib/lobby-client";
import { getOrCreatePlayerId, rememberLobbyPlayer } from "@/lib/lobby-player-id";
import Link from "next/link";

export default function CreateLobbyPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const name = displayName.trim();
    if (!name) return;

    setLoading(true);
    setError(null);
    try {
      const playerId = getOrCreatePlayerId();
      const data = await apiCreateLobby(name, maxPlayers, playerId);
      rememberLobbyPlayer(data.code, data.playerId);
      router.push(`/lobby/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create lobby");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-black text-white">Multiplayer lobby</h2>
        <p className="mt-2 text-sm text-zinc-400">
          2–5 players · shared briefcase pool · real-time
        </p>
      </div>

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="space-y-4 rounded-2xl border border-emerald-700/40 bg-zinc-900/80 p-6"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-zinc-500">
            Your name
          </label>
          <input
            type="text"
            data-testid="lobby-display-name"
            maxLength={30}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-white"
            placeholder="Manager name"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-zinc-500">
            Max players
          </label>
          <select
            data-testid="lobby-max-players"
            value={maxPlayers}
            onChange={(e) => setMaxPlayers(Number(e.target.value))}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-white"
          >
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} players
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          data-testid="create-lobby"
          disabled={!displayName.trim() || loading}
          className="w-full rounded-xl bg-amber-500 py-3 font-bold text-amber-950 disabled:opacity-50"
        >
          {loading ? "Creating…" : "Create lobby"}
        </button>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </form>

      <div className="rounded-2xl border border-zinc-700/50 bg-zinc-900/40 p-6">
        <p className="mb-3 text-xs font-semibold uppercase text-zinc-500">
          Or join with code
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            data-testid="join-code-input"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={6}
            placeholder="ABC123"
            className="min-w-0 flex-1 rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 font-mono uppercase text-white"
          />
          <Link
            href={joinCode.trim() ? `/lobby/${joinCode.trim()}` : "#"}
            data-testid="go-join-lobby"
            className="flex shrink-0 items-center rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white aria-disabled:pointer-events-none aria-disabled:opacity-50"
            aria-disabled={!joinCode.trim()}
          >
            Join
          </Link>
        </div>
      </div>

      <p className="text-center">
        <Link href="/" className="text-sm text-emerald-400 hover:underline">
          ← Solo mode
        </Link>
      </p>
    </div>
  );
}
