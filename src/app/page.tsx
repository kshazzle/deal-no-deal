import Game from "@/components/Game";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950 via-zinc-950 to-zinc-950">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px] opacity-30" />

      <header className="relative border-b border-emerald-800/30 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div>
            <h1
              className="text-2xl tracking-wide text-white sm:text-3xl"
              style={{ fontFamily: "var(--font-bebas)" }}
            >
              TRANSFER DEAL OR NO DEAL
            </h1>
            <p className="text-xs text-emerald-500/80">
              Build your squad · beat the Banker
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/lobby/create"
              data-testid="multiplayer-link"
              className="rounded-lg border border-amber-600/40 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-400 transition hover:border-amber-500/60 hover:bg-amber-900/40 hover:text-amber-300"
            >
              👥 Multiplayer
            </Link>
            <Link
              href="/leaderboard"
              data-testid="leaderboard-link"
              className="rounded-lg border border-emerald-700/40 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-400 transition hover:border-emerald-600/60 hover:bg-emerald-900/40 hover:text-emerald-300"
            >
              🏆 Leaderboard
            </Link>
            <span className="text-3xl">⚽💼</span>
          </div>
        </div>
      </header>

      <div className="relative px-4 py-8">
        <Game />
      </div>

      <footer className="relative border-t border-zinc-800/50 py-6 text-center text-xs text-zinc-600">
        Player ratings are illustrative
      </footer>
    </main>
  );
}
