import { createClient } from "@supabase/supabase-js";

export type LeaderboardEntry = {
  id: string;
  display_name: string;
  final_value: number;
  took_deal: boolean;
  rounds_played: number;
  created_at: string;
};

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  return createClient(url, key);
}

export async function fetchLeaderboard(
  limit = 10,
): Promise<LeaderboardEntry[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("dond_results")
    .select("*")
    .order("final_value", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Leaderboard fetch error:", error.message);
    return [];
  }

  return data ?? [];
}

export async function saveGameResult(
  displayName: string,
  finalValue: number,
  tookDeal: boolean,
  roundsPlayed: number,
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const { error } = await supabase.from("dond_results").insert({
    display_name: displayName.slice(0, 30),
    final_value: finalValue,
    took_deal: tookDeal,
    rounds_played: roundsPlayed,
  });

  if (error) {
    console.error("Save result error:", error.message);
    return false;
  }

  return true;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
