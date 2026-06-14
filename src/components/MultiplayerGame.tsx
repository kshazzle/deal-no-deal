"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CASE_COUNT,
  getHostReaction,
  POSITIONS,
  TIER_STYLES,
  type CaseOption,
  type SquadPlayer,
} from "@/lib/squad-pools";
import {
  apiLobbyAction,
  apiStartLobby,
  isLobbyRealtimeConfigured,
} from "@/lib/lobby-client";
import {
  getLobbyRankings,
  getRevealedCaseNumbers,
} from "@/lib/multiplayer-game";
import type { LobbyPlayerRow, LobbySnapshot, TakenCase } from "@/lib/lobby-types";
import { useLobbyState } from "@/lib/lobby-realtime";
import {
  ClubNameWithLogo,
  PlayerCutout,
  PlayerPhoto,
  PlayerWithClub,
} from "@/components/PlayerVisuals";
import {
  prefetchPlayerAssetsBatch,
  subscribeAssets,
  getStableImageStats,
  getServerImageStats,
} from "@/lib/player-assets";
import { useSyncExternalStore } from "react";

type Props = {
  initial: LobbySnapshot;
  playerId: string;
  lobbyId: string;
};

function TierBadge({ tier }: { tier: SquadPlayer["tier"] }) {
  const style = TIER_STYLES[tier];
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.badge}`}
    >
      {style.label}
    </span>
  );
}

function BankerBubble({ message }: { message: string }) {
  return (
    <div className="flex gap-3 rounded-xl border border-red-900/40 bg-zinc-900/90 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-950 text-lg">
        📞
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-red-400">
          The Banker
        </p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-200">{message}</p>
      </div>
    </div>
  );
}

function PlayerCard({
  player,
  label,
  highlight,
}: {
  player: SquadPlayer;
  label?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-xl border p-4 text-center",
        highlight
          ? "border-emerald-400/60 bg-emerald-950/60"
          : "border-zinc-600 bg-zinc-800/80",
      ].join(" ")}
    >
      {label && (
        <span className="mb-2 inline-block rounded-full bg-zinc-700 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
          {label}
        </span>
      )}
      <PlayerCutout name={player.name} club={player.club} />
      <p className="mt-2 font-bold text-white">{player.name}</p>
      <ClubNameWithLogo name={player.name} club={player.club} />
      <p className="mt-3 font-mono text-2xl font-black text-amber-400">
        {player.rating}
      </p>
      <div className="mt-2">
        <TierBadge tier={player.tier} />
      </div>
    </div>
  );
}

function MultiplayerCaseGrid({
  cases,
  takenCases,
  revealedCases,
  lockedCase,
  revealAll,
  onPick,
  disabled,
  players,
}: {
  cases: CaseOption[];
  takenCases: TakenCase[];
  revealedCases: number[];
  lockedCase: number | null;
  revealAll: boolean;
  onPick?: (n: number) => void;
  disabled: boolean;
  players: LobbyPlayerRow[];
}) {
  const ownerByCase = useMemo(() => {
    const map = new Map<number, string>();
    for (const t of takenCases) {
      const p = players.find((pl) => pl.id === t.playerId);
      map.set(t.caseNumber, p?.display_name ?? "?");
    }
    for (const p of players) {
      if (p.pending_case !== null && !map.has(p.pending_case)) {
        map.set(p.pending_case, p.display_name);
      }
    }
    return map;
  }, [takenCases, players]);

  const openedCases = revealedCases;

  return (
    <div className="grid grid-cols-5 gap-2 sm:gap-3">
      {cases.map(({ caseNumber, player }) => {
        const isOpened = openedCases.includes(caseNumber);
        const isLocked = lockedCase === caseNumber;
        const isRevealed = revealAll || isOpened;
        const owner = ownerByCase.get(caseNumber);
        const clickable = !disabled && !isOpened && onPick;

        return (
          <button
            key={caseNumber}
            type="button"
            data-testid={`case-${caseNumber}`}
            disabled={!clickable}
            onClick={() => onPick?.(caseNumber)}
            className={[
              "relative flex min-h-[88px] flex-col items-center justify-center rounded-lg border-2 p-1.5 transition-all sm:min-h-[108px]",
              !isRevealed
                ? "border-amber-500 bg-gradient-to-br from-amber-600 to-amber-800 hover:scale-105 hover:shadow-lg hover:shadow-amber-500/30 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
                : isLocked
                  ? "border-emerald-400 bg-emerald-950/80 ring-2 ring-emerald-400/40"
                  : "border-zinc-700 bg-zinc-900/60 opacity-60",
            ].join(" ")}
          >
            {!isRevealed ? (
              <>
                <span className="text-xl font-black text-amber-100 sm:text-2xl">
                  {caseNumber}
                </span>
                <span className="text-[9px] text-amber-200/60">CASE</span>
                {owner && (
                  <span className="absolute -top-1.5 max-w-full truncate rounded-full bg-zinc-800 px-1.5 text-[8px] text-zinc-200">
                    {owner}
                  </span>
                )}
              </>
            ) : (
              <>
                <PlayerPhoto
                  name={player.name}
                  club={player.club}
                  size="sm"
                  className="mb-1"
                />
                <p className="w-full truncate text-center text-[9px] font-bold leading-tight text-white sm:text-[10px]">
                  {player.name.split(" ").pop()}
                </p>
                <p className="font-mono text-[10px] text-amber-400">
                  {player.rating}
                </p>
                {owner && (
                  <span className="absolute -top-1.5 max-w-full truncate rounded-full bg-zinc-700 px-1.5 text-[8px] text-zinc-200">
                    {owner}
                  </span>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

function OpponentSidebar({
  players,
  meId,
}: {
  players: LobbyPlayerRow[];
  meId: string;
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
        Squads
      </h3>
      {players.map((p) => (
        <div
          key={p.id}
          className={[
            "rounded-xl border p-3",
            p.id === meId
              ? "border-emerald-600/50 bg-emerald-950/30"
              : "border-zinc-700/50 bg-zinc-900/40",
          ].join(" ")}
        >
          <p className="text-sm font-semibold text-white">
            {p.display_name}
            {p.id === meId && (
              <span className="ml-2 text-[10px] text-emerald-400">(you)</span>
            )}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {p.squad.length === 0 ? (
              <span className="text-xs text-zinc-500">No signings yet</span>
            ) : (
              p.squad.map((s, i) => (
                <span
                  key={`${s.name}-${i}`}
                  className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300"
                >
                  {s.name.split(" ").pop()} {s.rating}
                </span>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MultiplayerGame({ initial, playerId, lobbyId }: Props) {
  const { snapshot, error, applyResponse, setError } = useLobbyState(
    lobbyId,
    playerId,
    initial,
  );
  const [acting, setActing] = useState(false);
  const [copied, setCopied] = useState(false);

  const lobby = snapshot?.lobby;
  const players = snapshot?.players ?? [];
  const me = players.find((p) => p.id === playerId);
  const isHost = lobby?.host_player_id === playerId;

  const visiblePlayers = useMemo(() => {
    if (!lobby || !me) return [];
    const list: { name: string; club: string }[] = [];
    for (const c of lobby.shared_cases) {
      list.push({ name: c.player.name, club: c.player.club });
    }
    if (lobby.shared_banker_offer) {
      list.push({
        name: lobby.shared_banker_offer.name,
        club: lobby.shared_banker_offer.club,
      });
    }
    if (me.banker_offer) {
      list.push({ name: me.banker_offer.name, club: me.banker_offer.club });
    }
    if (me.pending_player) {
      list.push({ name: me.pending_player.name, club: me.pending_player.club });
    }
    for (const p of me.squad) {
      list.push({ name: p.name, club: p.club });
    }
    return list;
  }, [lobby, me]);

  const revealedCases = useMemo(
    () =>
      lobby && players.length > 0
        ? getRevealedCaseNumbers(lobby.taken_cases, players)
        : [],
    [lobby, players],
  );

  useEffect(() => {
    if (visiblePlayers.length === 0) return;
    void prefetchPlayerAssetsBatch(visiblePlayers);
  }, [visiblePlayers]);

  useSyncExternalStore(
    subscribeAssets,
    () => getStableImageStats(visiblePlayers),
    getServerImageStats,
  );

  async function runAction(action: {
    type: string;
    caseNumber?: number;
  }) {
    if (!lobbyId || !playerId) return;
    setActing(true);
    setError(null);
    try {
      const data = await apiLobbyAction(lobbyId, playerId, action);
      applyResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActing(false);
    }
  }

  async function handleStart() {
    if (!lobbyId || !playerId) return;
    setActing(true);
    setError(null);
    try {
      const data = await apiStartLobby(lobbyId, playerId);
      applyResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start");
    } finally {
      setActing(false);
    }
  }

  function copyLink() {
    if (!lobby?.code) return;
    const url = `${window.location.origin}/lobby/${lobby.code}`;
    void navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!isLobbyRealtimeConfigured()) {
    return (
      <p className="text-center text-sm text-red-400">
        Multiplayer requires Supabase configuration.
      </p>
    );
  }

  if (!lobby || !me) {
    return <p className="text-center text-zinc-400">Loading lobby…</p>;
  }

  if (lobby.status === "waiting") {
    return (
      <div
        data-testid="lobby-waiting"
        className="mx-auto max-w-lg space-y-6 rounded-2xl border border-emerald-700/40 bg-zinc-900/80 p-8"
      >
        <div className="text-center">
          <p className="text-xs uppercase tracking-widest text-emerald-500">
            Lobby code
          </p>
          <p
            data-testid="lobby-code"
            className="mt-1 font-mono text-4xl font-black tracking-widest text-white"
          >
            {lobby.code}
          </p>
        </div>

        <ul className="space-y-2" data-testid="lobby-players">
          {players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-zinc-700/50 bg-zinc-800/50 px-4 py-2 text-sm"
            >
              <span className="text-white">{p.display_name}</span>
              {p.id === lobby.host_player_id && (
                <span className="text-[10px] uppercase text-amber-400">
                  Host
                </span>
              )}
            </li>
          ))}
        </ul>

        <p className="text-center text-xs text-zinc-500">
          {players.length} / {lobby.max_players} players
        </p>

        <button
          type="button"
          data-testid="copy-lobby-link"
          onClick={copyLink}
          className="w-full rounded-xl border border-zinc-600 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
        >
          {copied ? "Link copied!" : "Copy invite link"}
        </button>

        {isHost && (
          <button
            type="button"
            data-testid="start-lobby"
            disabled={acting || players.length < 2}
            onClick={() => void handleStart()}
            className="w-full rounded-xl bg-amber-500 py-3 font-bold text-amber-950 disabled:opacity-50"
          >
            Start game ({players.length} players)
          </button>
        )}

        {!isHost && (
          <p className="text-center text-sm text-zinc-400">
            Waiting for host to start…
          </p>
        )}

        {error && (
          <p className="text-center text-sm text-red-400">{error}</p>
        )}
      </div>
    );
  }

  if (lobby.status === "finished") {
    const rankings = getLobbyRankings(players);
    return (
      <div data-testid="lobby-finished" className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-amber-500/40 bg-zinc-900/90 p-8 text-center">
          <p className="text-sm uppercase tracking-widest text-amber-400">
            Match results
          </p>
          <p className="mt-2 text-2xl font-bold text-white">Window closed</p>
        </div>
        <ol className="space-y-3">
          {rankings.map((p) => (
            <li
              key={p.id}
              className={[
                "flex items-center justify-between rounded-xl border px-4 py-3",
                p.id === playerId
                  ? "border-emerald-600/50 bg-emerald-950/30"
                  : "border-zinc-700/50 bg-zinc-900/40",
              ].join(" ")}
            >
              <div>
                <span className="mr-3 font-mono text-lg text-amber-400">
                  #{p.rank}
                </span>
                <span className="font-semibold text-white">{p.display_name}</span>
              </div>
              <div className="text-right">
                <span className="font-mono text-xl font-black text-white">
                  {p.grade}
                </span>
                <span className="ml-2 text-sm text-amber-400">{p.score} OVR</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const position = POSITIONS[lobby.round_index];
  const activePlayer = players.find((p) => p.seat_order === lobby.turn_seat);
  const isPickingTurn =
    lobby.lobby_phase === "picking" &&
    me.seat_order === lobby.turn_seat &&
    me.pending_case === null;
  const isRepickTurn =
    lobby.lobby_phase === "repick" &&
    me.personal_phase === "repick" &&
    me.seat_order === lobby.turn_seat;
  const pickingEnabled = (isPickingTurn || isRepickTurn) && !acting;
  const lockedCase =
    me.personal_phase === "banker_decision" ? me.pending_case : null;
  const sharedOffer = lobby.shared_banker_offer ?? me.banker_offer;
  const lastResult = me.round_results[me.round_results.length - 1];
  const missedReaction =
    lobby.lobby_phase === "reveal" && lastResult
      ? getHostReaction(
          lastResult.finalPlayer,
          lastResult.cases,
          lastResult.finalCase,
          lastResult.fromOffer,
        )
      : "";

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_240px]">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-emerald-500">
              Position {lobby.round_index + 1} of {POSITIONS.length} · Lobby{" "}
              {lobby.code}
            </p>
            <h2 className="text-xl font-bold text-white">
              {position?.emoji} {position?.label}
            </h2>
          </div>
          <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400">
            {CASE_COUNT} shared cases
          </span>
        </div>

        {!isPickingTurn && !isRepickTurn && !me.personal_phase && (
          <>
            {lobby.lobby_phase === "picking" && me.pending_case !== null && (
              <p
                data-testid="waiting-for-others-pick"
                className="rounded-lg border border-zinc-700 bg-zinc-900/60 px-4 py-2 text-center text-sm text-zinc-400"
              >
                You picked case {me.pending_case} — waiting for other players…
              </p>
            )}
            {lobby.lobby_phase === "picking" && me.pending_case === null && (
              <p
                data-testid="waiting-for-turn"
                className="rounded-lg border border-zinc-700 bg-zinc-900/60 px-4 py-2 text-center text-sm text-zinc-400"
              >
                Waiting for {activePlayer?.display_name ?? "next player"}…
              </p>
            )}
            {lobby.lobby_phase === "banker" && me.picked_this_round && (
              <p className="rounded-lg border border-zinc-700 bg-zinc-900/60 px-4 py-2 text-center text-sm text-zinc-400">
                Waiting for other players to decide…
              </p>
            )}
            {lobby.lobby_phase === "repick" && me.picked_this_round && (
              <p className="rounded-lg border border-zinc-700 bg-zinc-900/60 px-4 py-2 text-center text-sm text-zinc-400">
                Waiting for repicks…
              </p>
            )}
          </>
        )}

        <BankerBubble message={lobby.host_message} />

        {lobby.lobby_phase === "reveal" ? (
          <>
            {missedReaction && <BankerBubble message={missedReaction} />}
            <MultiplayerCaseGrid
              cases={lobby.shared_cases}
              takenCases={lobby.taken_cases}
              revealedCases={revealedCases}
              lockedCase={null}
              revealAll
              disabled
              players={players}
            />
            <button
              type="button"
              data-testid="next-round"
              disabled={acting}
              onClick={() => void runAction({ type: "NEXT_ROUND" })}
              className="w-full rounded-xl bg-amber-500 py-3 font-bold text-amber-950 disabled:opacity-50"
            >
              {lobby.round_index + 1 >= POSITIONS.length
                ? "Rate squads"
                : `Next — ${POSITIONS[lobby.round_index + 1].label}`}
            </button>
          </>
        ) : (
          <>
            <MultiplayerCaseGrid
              cases={lobby.shared_cases}
              takenCases={lobby.taken_cases}
              revealedCases={revealedCases}
              lockedCase={lockedCase}
              revealAll={false}
              disabled={!pickingEnabled}
              players={players}
              onPick={(n) => void runAction({ type: "PICK", caseNumber: n })}
            />

            {me.personal_phase === "banker_decision" &&
              me.pending_player &&
              sharedOffer && (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <PlayerCard
                      player={me.pending_player}
                      label="Your case"
                    />
                    <PlayerCard
                      player={sharedOffer}
                      label="Banker offer (same for everyone)"
                      highlight
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <button
                      type="button"
                      data-testid="keep-case"
                      disabled={acting}
                      onClick={() => void runAction({ type: "KEEP_CASE" })}
                      className="rounded-xl border border-zinc-600 py-3 font-bold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
                    >
                      Keep case
                    </button>
                    <button
                      type="button"
                      data-testid="take-deal"
                      disabled={acting}
                      onClick={() => void runAction({ type: "DEAL" })}
                      className="rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Take the deal
                    </button>
                    <button
                      type="button"
                      data-testid="pick-again"
                      disabled={acting}
                      onClick={() => void runAction({ type: "REPICK" })}
                      className="rounded-xl bg-red-700 py-3 font-bold text-white hover:bg-red-600 disabled:opacity-50"
                    >
                      Pick again
                    </button>
                  </div>
                </div>
              )}

            {me.personal_phase === "repick" && (
              <p
                data-testid="repick-prompt"
                className="rounded-lg border border-amber-600/40 bg-amber-950/30 px-4 py-2 text-center text-sm text-amber-200"
              >
                {isRepickTurn
                  ? "Pick again from the pool — reverse order."
                  : "Waiting for your turn to repick…"}
              </p>
            )}
          </>
        )}

        {error && (
          <p className="text-center text-sm text-red-400">{error}</p>
        )}
      </div>

      <aside className="lg:sticky lg:top-4 lg:self-start">
        <OpponentSidebar players={players} meId={playerId} />
      </aside>
    </div>
  );
}
