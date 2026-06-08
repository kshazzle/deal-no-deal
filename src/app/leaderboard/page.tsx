import { LeaderboardPageView } from "@/components/Leaderboard";
import { fetchLeaderboard, isSupabaseConfigured } from "@/lib/supabase";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Leaderboard · Transfer Deal or No Deal",
  description: "Top squad ratings from Transfer Deal or No Deal.",
};

export const revalidate = 60;

export default async function LeaderboardPage() {
  const entries = isSupabaseConfigured() ? await fetchLeaderboard(50) : [];

  return <LeaderboardPageView entries={entries} />;
}
