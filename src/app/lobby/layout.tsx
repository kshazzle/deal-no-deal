import Link from "next/link";

export default function LobbyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950 via-zinc-950 to-zinc-950">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px] opacity-30" />

      <header className="relative border-b border-emerald-800/30 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link href="/">
            <h1
              className="text-2xl tracking-wide text-white sm:text-3xl"
              style={{ fontFamily: "var(--font-bebas)" }}
            >
              TRANSFER DEAL OR NO DEAL
            </h1>
          </Link>
          <span className="text-xs font-semibold uppercase text-emerald-500">
            Multiplayer
          </span>
        </div>
      </header>

      <div className="relative px-4 py-8">{children}</div>
    </main>
  );
}
