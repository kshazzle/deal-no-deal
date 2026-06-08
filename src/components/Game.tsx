"use client";

import { useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import {
  acceptBankerOffer,
  advanceRound,
  chooseRepick,
  createSquadInitialState,
  keepCasePlayer,
  listenToBankerOffer,
  pickCase,
  startSquadGame,
  type SquadGameState,
} from "@/lib/squad-game";
import {
  CASE_COUNT,
  getHostReaction,
  POSITIONS,
  rateSquad,
  TIER_STYLES,
  type CaseOption,
  type SquadPlayer,
} from "@/lib/squad-pools";
import {
  fetchLeaderboard,
  isSupabaseConfigured,
  saveGameResult,
  type LeaderboardEntry,
} from "@/lib/supabase";
import {
  getServerImageStats,
  getStableImageStats,
  prefetchPlayerAssetsBatch,
  subscribeAssets,
} from "@/lib/player-assets";
import {
  ClubNameWithLogo,
  PlayerCutout,
  PlayerPhoto,
  PlayerWithClub,
} from "@/components/PlayerVisuals";
import { LeaderboardPanel } from "@/components/Leaderboard";
import ShareSquad from "@/components/ShareSquad";

type Action =
  | { type: "START" }
  | { type: "PICK"; caseNumber: number }
  | { type: "KEEP_CASE" }
  | { type: "LISTEN" }
  | { type: "DEAL" }
  | { type: "REPICK" }
  | { type: "NEXT_ROUND" }
  | { type: "PLAY_AGAIN" };

function reducer(state: SquadGameState, action: Action): SquadGameState {
  switch (action.type) {
    case "START":
      return { ...state, ...startSquadGame() };
    case "PICK":
      return { ...state, ...pickCase(state, action.caseNumber) };
    case "KEEP_CASE":
      return { ...state, ...keepCasePlayer(state) };
    case "LISTEN":
      return { ...state, ...listenToBankerOffer(state) };
    case "DEAL":
      return { ...state, ...acceptBankerOffer(state) };
    case "REPICK":
      return { ...state, ...chooseRepick(state) };
    case "NEXT_ROUND":
      return { ...state, ...advanceRound(state) };
    case "PLAY_AGAIN":
      return createSquadInitialState();
    default:
      return state;
  }
}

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

function SquadPlayerRow({
  label,
  player,
  fromOffer,
}: {
  label: string;
  player: SquadPlayer;
  fromOffer: boolean;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-xl border border-zinc-700/60 bg-zinc-800/60 px-4 py-4 sm:px-5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <PlayerWithClub
          name={player.name}
          club={player.club}
          nationality={player.nationality}
          size="lg"
        />
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              {label}
            </span>
            {fromOffer && (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-400">
                Via deal
              </span>
            )}
          </div>
          <p className="truncate text-base font-semibold text-white sm:text-lg">
            {player.name}
          </p>
          <div className="mt-1 flex items-center gap-1.5">
            <ClubNameWithLogo name={player.name} club={player.club} />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-center gap-1.5">
        <span className="font-mono text-2xl font-black leading-none text-amber-400">
          {player.rating}
        </span>
        <TierBadge tier={player.tier} />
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

function CaseGrid({
  cases,
  openedCases,
  lockedCase,
  revealAll,
  onPick,
  disabled,
}: {
  cases: CaseOption[];
  openedCases: number[];
  lockedCase: number | null;
  revealAll: boolean;
  onPick?: (n: number) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid grid-cols-5 gap-2 sm:gap-3">
      {cases.map(({ caseNumber, player }) => {
        const isOpened = openedCases.includes(caseNumber);
        const isLocked = lockedCase === caseNumber;
        const isRevealed = revealAll || isOpened;
        const isMissed = revealAll && isOpened && !isLocked;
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
                ? "border-amber-500 bg-gradient-to-br from-amber-600 to-amber-800 hover:scale-105 hover:shadow-lg hover:shadow-amber-500/30 active:scale-95"
                : isLocked
                  ? "border-emerald-400 bg-emerald-950/80 ring-2 ring-emerald-400/40"
                  : isMissed
                    ? "border-zinc-600 bg-zinc-800/80"
                    : "border-zinc-700 bg-zinc-900/60 opacity-50",
            ].join(" ")}
          >
            {!isRevealed ? (
              <>
                <span className="text-xl font-black text-amber-100 sm:text-2xl">
                  {caseNumber}
                </span>
                <span className="text-[9px] text-amber-200/60">CASE</span>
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
                {isLocked && (
                  <span className="absolute -top-1.5 rounded-full bg-emerald-500 px-1.5 text-[8px] font-bold text-emerald-950">
                    YOURS
                  </span>
                )}
                {isMissed && (
                  <span className="absolute -top-1.5 rounded-full bg-zinc-600 px-1.5 text-[8px] text-zinc-200">
                    MISSED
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

function SquadStrip({ squad }: { squad: SquadPlayer[] }) {
  if (squad.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {squad.map((p, i) => (
        <div
          key={`${p.name}-${i}`}
          className="flex items-center gap-2 rounded-full border border-emerald-700/40 bg-emerald-950/50 py-1.5 pl-1.5 pr-3 text-xs"
        >
          <PlayerPhoto name={p.name} club={p.club} size="xs" />
          <span className="max-w-[120px] truncate font-medium text-white sm:max-w-none">
            {p.name}
          </span>
          <span className="font-mono font-bold text-emerald-400">{p.rating}</span>
        </div>
      ))}
    </div>
  );
}

export default function Game() {
  const [state, dispatch] = useReducer(reducer, createSquadInitialState());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    fetchLeaderboard().then(setLeaderboard);
  }, [saved]);

  const visiblePlayers = useMemo(() => {
    const players: { name: string; club: string }[] = [];
    for (const c of state.currentCases) {
      players.push({ name: c.player.name, club: c.player.club });
    }
    if (state.bankerOffer) {
      players.push({
        name: state.bankerOffer.name,
        club: state.bankerOffer.club,
      });
    }
    if (state.pendingPlayer) {
      players.push({
        name: state.pendingPlayer.name,
        club: state.pendingPlayer.club,
      });
    }
    for (const p of state.squad) {
      players.push({ name: p.name, club: p.club });
    }
    if (state.phase === "finished") {
      for (const r of state.roundResults) {
        players.push({
          name: r.finalPlayer.name,
          club: r.finalPlayer.club,
        });
      }
    }
    return players;
  }, [
    state.currentCases,
    state.bankerOffer,
    state.pendingPlayer,
    state.squad,
    state.phase,
    state.roundResults,
  ]);

  useEffect(() => {
    if (visiblePlayers.length === 0) return;
    void prefetchPlayerAssetsBatch(visiblePlayers);
  }, [visiblePlayers]);

  const imageStats = useSyncExternalStore(
    subscribeAssets,
    () => getStableImageStats(visiblePlayers),
    getServerImageStats,
  );

  const position = POSITIONS[state.roundIndex];
  const lastRound = state.roundResults[state.roundResults.length - 1];
  const rating =
    state.phase === "finished" ? rateSquad(state.squad) : null;

  const missedReaction =
    lastRound && state.phase === "reveal_missed"
      ? getHostReaction(
          lastRound.finalPlayer,
          lastRound.cases,
          lastRound.finalCase,
          lastRound.fromOffer,
        )
      : "";

  const lockedCase =
    state.phase === "case_decision" || state.phase === "banker_decision"
      ? state.pendingCase
      : lastRound?.finalCase ?? null;

  const pickingEnabled =
    state.phase === "picking" || state.phase === "repick";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {state.phase === "welcome" && (
        <div className="rounded-2xl border border-emerald-700/40 bg-gradient-to-br from-emerald-950/80 to-zinc-900/90 p-8 text-center shadow-xl">
          <p className="text-5xl">⚽💼</p>
          <h2 className="mt-4 text-3xl font-black text-white">
            Transfer Deal or No Deal
          </h2>
          <p className="mx-auto mt-3 max-w-md text-zinc-400">
            Build a five-man squad through the transfer window. Ten briefcases
            per position — legendary, rare, and common players inside.
          </p>

          <ol className="mx-auto mt-6 max-w-sm space-y-2 text-left text-sm text-zinc-400">
            <li>1. Random board each round — common, rare, legendary & iconic</li>
            <li>2. Pick a briefcase — keep it, or listen to the Banker&apos;s offer</li>
            <li>3. If you listen: take the deal, or pick one last case</li>
            <li>4. Rate your squad when the window closes</li>
          </ol>

          <button
            type="button"
            data-testid="start-game"
            onClick={() => dispatch({ type: "START" })}
            className="mt-8 rounded-xl bg-amber-500 px-10 py-4 text-lg font-black text-amber-950 transition hover:bg-amber-400 active:scale-95"
          >
            Open the window
          </button>
        </div>
      )}

      {state.phase !== "welcome" && state.phase !== "finished" && position && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-emerald-500">
                Position {state.roundIndex + 1} of {POSITIONS.length}
              </p>
              <h2 className="text-xl font-bold text-white">
                {position.emoji} {position.label}
              </h2>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400">
                {CASE_COUNT} cases
              </span>
              {visiblePlayers.length > 0 && (
                <span
                  className={`text-[10px] ${
                    imageStats.withPhoto >= visiblePlayers.length
                      ? "text-emerald-500"
                      : "text-zinc-500"
                  }`}
                  title="Player photos loaded from TheSportsDB"
                >
                  Photos {imageStats.withPhoto}/{visiblePlayers.length}
                  {imageStats.loaded < visiblePlayers.length && " · loading…"}
                </span>
              )}
            </div>
          </div>

          <BankerBubble message={state.hostMessage} />
          <SquadStrip squad={state.squad} />

          {state.phase === "picking" && (
            <p className="text-center text-xs text-zinc-500">
              Fresh board — common, rare, legendary & iconic inside
            </p>
          )}

          {state.phase === "case_decision" && (
            <p className="text-center text-xs text-zinc-500">
              Your case is locked in — decide before moving on.
            </p>
          )}

          {state.phase === "repick" && (
            <p className="rounded-lg border border-amber-600/40 bg-amber-950/30 px-4 py-2 text-center text-sm text-amber-200">
              Last chance — pick one unopened case. You keep whoever is inside.
            </p>
          )}

          <CaseGrid
            cases={state.currentCases}
            openedCases={state.openedCases}
            lockedCase={lockedCase}
            revealAll={state.phase === "reveal_missed"}
            disabled={!pickingEnabled}
            onPick={(n) => dispatch({ type: "PICK", caseNumber: n })}
          />

          {state.phase === "case_decision" && state.pendingPlayer && (
            <div className="space-y-4">
              <PlayerCard player={state.pendingPlayer} label="Your case" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="keep-case"
                  onClick={() => dispatch({ type: "KEEP_CASE" })}
                  className="rounded-xl border border-zinc-600 py-3 font-bold text-zinc-200 hover:bg-zinc-800"
                >
                  Keep case
                </button>
                <button
                  type="button"
                  data-testid="listen-offer"
                  onClick={() => dispatch({ type: "LISTEN" })}
                  className="rounded-xl bg-amber-500 py-3 font-bold text-amber-950 hover:bg-amber-400"
                >
                  Listen to offer
                </button>
              </div>
              <p className="text-center text-xs text-zinc-500">
                Keep your player now, or hear what the Banker is offering.
              </p>
            </div>
          )}

          {state.phase === "banker_decision" &&
            state.pendingPlayer &&
            state.bankerOffer && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <PlayerCard
                    player={state.pendingPlayer}
                    label="Your case"
                  />
                  <PlayerCard
                    player={state.bankerOffer}
                    label="Banker offer"
                    highlight
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="take-deal"
                    onClick={() => dispatch({ type: "DEAL" })}
                    className="rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-500"
                  >
                    Take the deal
                  </button>
                  <button
                    type="button"
                    data-testid="pick-again"
                    onClick={() => dispatch({ type: "REPICK" })}
                    className="rounded-xl bg-red-700 py-3 font-bold text-white hover:bg-red-600"
                  >
                    Pick again
                  </button>
                </div>
                <p className="text-center text-xs text-zinc-500">
                  Pick again lets you open one more case — that&apos;s your final
                  pick for this position.
                </p>
              </div>
            )}

          {state.phase === "reveal_missed" && (
            <>
              <BankerBubble message={missedReaction} />
              <button
                type="button"
                data-testid="next-round"
                onClick={() => dispatch({ type: "NEXT_ROUND" })}
                className="w-full rounded-xl bg-amber-500 py-3 font-bold text-amber-950 hover:bg-amber-400"
              >
                {state.roundIndex + 1 >= POSITIONS.length
                  ? "Rate my squad"
                  : `Next — ${POSITIONS[state.roundIndex + 1].label}`}
              </button>
            </>
          )}
        </>
      )}

      {state.phase === "finished" && rating && (
        <div className="space-y-6">
          <div
            data-testid="squad-results"
            className="rounded-2xl border border-amber-500/40 bg-zinc-900/90 p-8 text-center"
          >
            <p className="text-sm uppercase tracking-widest text-amber-400">
              Squad rating
            </p>
            <p className="mt-2 text-7xl font-black text-white">{rating.grade}</p>
            <p className="text-3xl font-bold text-amber-400">{rating.score} OVR</p>
            <p className="mt-3 text-zinc-400">{rating.verdict}</p>
          </div>

          <div
            data-testid="squad-list"
            className="rounded-2xl border border-zinc-700/50 bg-zinc-900/40 p-4 sm:p-5"
          >
            <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-zinc-500">
              Your squad
            </h3>
            <div className="space-y-2.5">
              {state.roundResults.map((r) => (
                <SquadPlayerRow
                  key={r.positionId}
                  label={r.label}
                  player={r.finalPlayer}
                  fromOffer={r.fromOffer}
                />
              ))}
            </div>
          </div>

          {isSupabaseConfigured() && !saved && (
            <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Save to leaderboard
              </p>
              <div className="flex items-stretch gap-2">
                <input
                  type="text"
                  placeholder="Your name"
                  maxLength={30}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-zinc-600 bg-zinc-800 px-3 text-sm text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  disabled={!name.trim() || saving}
                  onClick={async () => {
                    setSaving(true);
                    const ok = await saveGameResult(
                      name.trim(),
                      rating.score,
                      false,
                      state.roundResults.length,
                    );
                    setSaving(false);
                    if (ok) setSaved(true);
                  }}
                  className="h-11 shrink-0 rounded-lg bg-amber-600 px-5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? "..." : "Save"}
                </button>
              </div>
            </div>
          )}
          {saved && (
            <p className="text-center text-sm text-emerald-400">Score saved!</p>
          )}

          <ShareSquad
            data={{
              grade: rating.grade,
              score: rating.score,
              verdict: rating.verdict,
              players: state.roundResults.map((r) => ({
                label: r.label,
                name: r.finalPlayer.name,
                rating: r.finalPlayer.rating,
                club: r.finalPlayer.club,
              })),
            }}
          />

          <button
            type="button"
            data-testid="new-window"
            onClick={() => {
              setSaved(false);
              setName("");
              dispatch({ type: "PLAY_AGAIN" });
            }}
            className="w-full rounded-xl bg-emerald-700 py-3 font-bold text-white hover:bg-emerald-600"
          >
            New window
          </button>
        </div>
      )}

      {(state.phase === "welcome" || state.phase === "finished") && (
        <LeaderboardPanel entries={leaderboard} limit={5} />
      )}
    </div>
  );
}
