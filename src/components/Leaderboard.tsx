import type { LeaderboardEntry } from "@/lib/supabase";
import Link from "next/link";

function Medal({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-amber-400">🥇</span>;
  if (rank === 2) return <span className="text-zinc-300">🥈</span>;
  if (rank === 3) return <span className="text-amber-700">🥉</span>;
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-700/80 font-mono text-xs text-zinc-400">
      {rank}
    </span>
  );
}

export function LeaderboardList({
  entries,
  compact = false,
}: {
  entries: LeaderboardEntry[];
  compact?: boolean;
}) {
  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-700/60 bg-zinc-900/30 px-6 py-10 text-center">
        <p className="text-3xl">🏆</p>
        <p className="mt-3 text-sm font-medium text-zinc-300">No scores yet</p>
        <p className="mt-1 text-xs text-zinc-500">
          Finish a window and save your squad to claim the top spot.
        </p>
      </div>
    );
  }

  return (
    <ol className={compact ? "space-y-2" : "space-y-2.5"}>
      {entries.map((entry, i) => {
        const rank = i + 1;
        const isTopThree = rank <= 3;

        return (
          <li
            key={entry.id}
            className={[
              "flex items-center justify-between rounded-xl border px-4",
              compact ? "py-3" : "py-3.5 sm:px-5 sm:py-4",
              isTopThree
                ? "border-amber-500/30 bg-amber-950/20"
                : "border-zinc-700/40 bg-zinc-800/50",
            ].join(" ")}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-7 shrink-0 text-center">
                <Medal rank={rank} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-zinc-200 sm:text-base">
                  {entry.display_name}
                </p>
                {!compact && (
                  <p className="text-[11px] text-zinc-500">
                    {new Date(entry.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <span className="font-mono text-lg font-black text-amber-400 sm:text-xl">
                {Math.round(Number(entry.final_value))}
              </span>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                OVR
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function LeaderboardPanel({
  entries,
  limit = 10,
}: {
  entries: LeaderboardEntry[];
  limit?: number;
}) {
  const preview = entries.slice(0, limit);

  return (
    <div className="rounded-2xl border border-zinc-700/50 bg-zinc-900/40 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
          Top squads
        </h3>
        <Link
          href="/leaderboard"
          data-testid="view-leaderboard"
          className="text-xs font-semibold text-emerald-500 hover:text-emerald-400"
        >
          View leaderboard →
        </Link>
      </div>
      <LeaderboardList entries={preview} compact />
    </div>
  );
}

export function LeaderboardPageView({
  entries,
}: {
  entries: LeaderboardEntry[];
}) {
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950 via-zinc-950 to-zinc-950">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px] opacity-30" />

      <header className="relative border-b border-emerald-800/30 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
          <div>
            <Link
              href="/"
              className="text-xs font-semibold text-emerald-500 hover:text-emerald-400"
            >
              ← Back to game
            </Link>
            <h1
              className="mt-2 text-3xl tracking-wide text-white"
              style={{ fontFamily: "var(--font-bebas)" }}
            >
              LEADERBOARD
            </h1>
            <p className="text-xs text-emerald-500/80">
              Highest squad ratings all time
            </p>
          </div>
          <span className="text-3xl">🏆</span>
        </div>
      </header>

      <div className="relative mx-auto max-w-2xl px-4 py-8">
        <div className="mb-6 rounded-2xl border border-zinc-700/50 bg-zinc-900/40 p-4 sm:p-5">
          <p className="text-sm text-zinc-400">
            {entries.length > 0
              ? `${entries.length} squad${entries.length === 1 ? "" : "s"} ranked by average OVR.`
              : "Be the first to post a score."}
          </p>
        </div>
        <LeaderboardList entries={entries} />
      </div>
    </main>
  );
}
