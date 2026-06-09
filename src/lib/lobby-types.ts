import type { CaseOption, SquadPlayer } from "./squad-pools";
import type { RoundResult } from "./squad-game";

export type LobbyStatus = "waiting" | "playing" | "finished";
export type LobbyPhase = "picking" | "banker" | "repick" | "reveal" | "finished";
export type PersonalPhase = "banker_decision" | "repick" | "declined" | null;

export type TakenCase = {
  caseNumber: number;
  playerId: string;
};

export type LobbyRow = {
  id: string;
  code: string;
  host_player_id: string;
  max_players: number;
  status: LobbyStatus;
  round_index: number;
  lobby_phase: LobbyPhase;
  shared_cases: CaseOption[];
  taken_cases: TakenCase[];
  shared_banker_offer: SquadPlayer | null;
  turn_seat: number;
  round_first_seat: number;
  host_message: string;
  seed: string;
  created_at: string;
  updated_at: string;
};

export type LobbyPlayerRow = {
  id: string;
  lobby_id: string;
  display_name: string;
  seat_order: number;
  personal_phase: PersonalPhase;
  pending_player: SquadPlayer | null;
  pending_case: number | null;
  banker_offer: SquadPlayer | null;
  squad: SquadPlayer[];
  round_results: RoundResult[];
  picked_this_round: boolean;
  final_score: number | null;
  last_seen_at: string;
};

export type LobbyActionType =
  | "PICK"
  | "KEEP_CASE"
  | "DEAL"
  | "REPICK"
  | "NEXT_ROUND";

export type LobbyAction =
  | { type: "PICK"; caseNumber: number }
  | { type: "KEEP_CASE" }
  | { type: "DEAL" }
  | { type: "REPICK" }
  | { type: "NEXT_ROUND" };

export type LobbySnapshot = {
  lobby: LobbyRow;
  players: LobbyPlayerRow[];
};
