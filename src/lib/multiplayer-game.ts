import type { RoundResult } from "./squad-game";
import type {
  LobbyAction,
  LobbyPlayerRow,
  LobbyRow,
  LobbySnapshot,
  TakenCase,
} from "./lobby-types";
import {
  buildRoundCases,
  generateBankerOffer,
  POSITIONS,
  rateSquad,
  type CaseOption,
  type SquadPlayer,
} from "./squad-pools";

export class LobbyActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LobbyActionError";
  }
}

function takenNumbers(taken: TakenCase[]): number[] {
  return taken.map((t) => t.caseNumber);
}

/** Cases that must stay visually open for everyone (picked / revealed this round). */
export function getRevealedCaseNumbers(
  takenCases: TakenCase[],
  players: LobbyPlayerRow[],
): number[] {
  const nums = new Set(takenNumbers(takenCases));
  for (const player of players) {
    if (player.pending_case !== null) {
      nums.add(player.pending_case);
    }
  }
  return [...nums].sort((a, b) => a - b);
}

export function mergeTakenCases(
  current: TakenCase[],
  incoming: TakenCase[],
): TakenCase[] {
  const byCase = new Map<number, TakenCase>();
  for (const taken of current) {
    byCase.set(taken.caseNumber, taken);
  }
  for (const taken of incoming) {
    byCase.set(taken.caseNumber, taken);
  }
  return [...byCase.values()].sort((a, b) => a.caseNumber - b.caseNumber);
}

function allSquadNames(players: LobbyPlayerRow[]): string[] {
  return players.flatMap((p) => p.squad.map((s) => s.name));
}

function sortedPlayers(players: LobbyPlayerRow[]): LobbyPlayerRow[] {
  return [...players].sort((a, b) => a.seat_order - b.seat_order);
}

function playerCount(players: LobbyPlayerRow[]): number {
  return players.length;
}

function getPlayer(players: LobbyPlayerRow[], playerId: string): LobbyPlayerRow {
  const player = players.find((p) => p.id === playerId);
  if (!player) throw new LobbyActionError("Player not found in lobby");
  return player;
}

function getPlayerBySeat(
  players: LobbyPlayerRow[],
  seat: number,
): LobbyPlayerRow | undefined {
  return players.find((p) => p.seat_order === seat);
}

function pickOrderSeats(lobby: LobbyRow, count: number): number[] {
  return Array.from(
    { length: count },
    (_, i) => (lobby.round_first_seat + i) % count,
  );
}

function reversePickOrderSeats(lobby: LobbyRow, count: number): number[] {
  return [...pickOrderSeats(lobby, count)].reverse();
}

function nextSeatInOrder(
  order: number[],
  afterSeat: number,
  eligible: Set<number>,
): number | null {
  const startIdx = order.indexOf(afterSeat);
  const from = startIdx === -1 ? -1 : startIdx;
  for (let i = 1; i <= order.length; i++) {
    const seat = order[(from + i) % order.length];
    if (eligible.has(seat)) return seat;
  }
  return null;
}

function allInitialPicksIn(players: LobbyPlayerRow[]): boolean {
  return players.every(
    (p) => p.pending_case !== null && !p.picked_this_round,
  );
}

function everyoneFinalized(players: LobbyPlayerRow[]): boolean {
  return players.every((p) => p.picked_this_round);
}

function pendingBankerDecisions(players: LobbyPlayerRow[]): boolean {
  return players.some((p) => p.personal_phase === "banker_decision");
}

function decliners(players: LobbyPlayerRow[]): LobbyPlayerRow[] {
  return players.filter(
    (p) => p.personal_phase === "declined" || p.personal_phase === "repick",
  );
}

function finalizePlayerForPosition(
  lobby: LobbyRow,
  player: LobbyPlayerRow,
  players: LobbyPlayerRow[],
  finalPlayer: SquadPlayer,
  finalCase: number | null,
  fromOffer: boolean,
  hostMessage: string,
): LobbySnapshot {
  const position = POSITIONS[lobby.round_index];
  const roundResult: RoundResult = {
    positionId: position.id,
    label: position.label,
    cases: lobby.shared_cases,
    finalPlayer,
    finalCase,
    fromOffer,
  };

  const updatedPlayer: LobbyPlayerRow = {
    ...player,
    personal_phase: null,
    pending_player: null,
    pending_case: null,
    banker_offer: null,
    picked_this_round: true,
    squad: [...player.squad, finalPlayer],
    round_results: [...player.round_results, roundResult],
  };

  const nextPlayers = players.map((p) =>
    p.id === player.id ? updatedPlayer : p,
  );

  return afterPlayerFinalized(
    { lobby: { ...lobby, host_message: hostMessage }, players: nextPlayers },
    updatedPlayer,
  );
}

function afterPlayerFinalized(
  snapshot: LobbySnapshot,
  finalizedPlayer: LobbyPlayerRow,
): LobbySnapshot {
  const { lobby, players } = snapshot;

  if (lobby.lobby_phase === "repick") {
    const order = reversePickOrderSeats(lobby, playerCount(players));
    const waitingRepick = new Set(
      players
        .filter((p) => p.personal_phase === "repick" && !p.picked_this_round)
        .map((p) => p.seat_order),
    );

    if (waitingRepick.size === 0) {
      return enterRevealIfReady(snapshot);
    }

    const nextSeat = nextSeatInOrder(
      order,
      finalizedPlayer.seat_order,
      waitingRepick,
    );

    if (nextSeat === null) {
      return enterRevealIfReady(snapshot);
    }

    const nextPlayer = getPlayerBySeat(players, nextSeat)!;
    return {
      lobby: {
        ...lobby,
        turn_seat: nextSeat,
        host_message: `${nextPlayer.display_name} — pick again from the pool.`,
      },
      players,
    };
  }

  if (lobby.lobby_phase === "banker") {
    if (pendingBankerDecisions(players)) {
      return snapshot;
    }

    const toRepick = players.filter((p) => p.personal_phase === "declined");
    if (toRepick.length > 0) {
      return enterRepickPhase(snapshot);
    }

    return enterRevealIfReady(snapshot);
  }

  return enterRevealIfReady(snapshot);
}

function enterRevealIfReady(snapshot: LobbySnapshot): LobbySnapshot {
  if (!everyoneFinalized(snapshot.players)) {
    return snapshot;
  }

  return {
    ...snapshot,
    lobby: {
      ...snapshot.lobby,
      lobby_phase: "reveal",
      host_message: "Everyone signed — here's what stayed on the board.",
    },
  };
}

function enterBankerPhase(snapshot: LobbySnapshot): LobbySnapshot {
  const { lobby, players } = snapshot;
  const position = POSITIONS[lobby.round_index];
  const offer = generateBankerOffer(
    position.id,
    lobby.shared_cases,
    allSquadNames(players),
  );

  return {
    lobby: {
      ...lobby,
      lobby_phase: "banker",
      shared_banker_offer: offer,
      host_message: `The Banker offers ${offer.name} to everyone who hasn't kept their case.`,
    },
    players: players.map((p) =>
      p.picked_this_round
        ? p
        : {
            ...p,
            personal_phase: "banker_decision" as const,
            banker_offer: offer,
          },
    ),
  };
}

function enterRepickPhase(snapshot: LobbySnapshot): LobbySnapshot {
  const { lobby, players } = snapshot;
  const count = playerCount(players);
  const order = reversePickOrderSeats(lobby, count);
  const repickSeats = new Set(
    players.filter((p) => p.personal_phase === "declined").map((p) => p.seat_order),
  );
  const firstSeat =
    order.find((seat) => repickSeats.has(seat)) ?? lobby.turn_seat;
  const firstPlayer = getPlayerBySeat(players, firstSeat)!;

  return {
    lobby: {
      ...lobby,
      lobby_phase: "repick",
      turn_seat: firstSeat,
      host_message: `${firstPlayer.display_name} picks again — reverse order.`,
    },
    players: players.map((p) =>
      p.personal_phase === "declined"
        ? { ...p, personal_phase: "repick" as const }
        : p,
    ),
  };
}

export function createLobbyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function buildInitialRoundBoard(
  roundIndex: number,
  players: LobbyPlayerRow[],
): CaseOption[] {
  const position = POSITIONS[roundIndex];
  return buildRoundCases(position.id, allSquadNames(players));
}

export function startLobbyGame(snapshot: LobbySnapshot): LobbySnapshot {
  if (snapshot.lobby.status !== "waiting") {
    throw new LobbyActionError("Lobby already started");
  }
  if (snapshot.players.length < 2) {
    throw new LobbyActionError("Need at least 2 players to start");
  }

  const sharedCases = buildInitialRoundBoard(0, snapshot.players);
  const position = POSITIONS[0];
  const firstPlayer = getPlayerBySeat(snapshot.players, 0)!;

  return {
    lobby: {
      ...snapshot.lobby,
      status: "playing",
      round_index: 0,
      lobby_phase: "picking",
      shared_cases: sharedCases,
      taken_cases: [],
      shared_banker_offer: null,
      turn_seat: 0,
      round_first_seat: 0,
      host_message: `${position.hostLine} ${firstPlayer.display_name} picks first.`,
    },
    players: snapshot.players.map((p) => ({
      ...p,
      picked_this_round: false,
      personal_phase: null,
      pending_player: null,
      pending_case: null,
      banker_offer: null,
    })),
  };
}

export function applyLobbyAction(
  snapshot: LobbySnapshot,
  playerId: string,
  action: LobbyAction,
): LobbySnapshot {
  if (snapshot.lobby.status === "finished") {
    throw new LobbyActionError("Game is finished");
  }

  switch (action.type) {
    case "PICK":
      return applyPick(snapshot, playerId, action.caseNumber);
    case "KEEP_CASE":
      return applyKeep(snapshot, playerId);
    case "DEAL":
      return applyDeal(snapshot, playerId);
    case "REPICK":
      return applyDeclineDeal(snapshot, playerId);
    case "NEXT_ROUND":
      return applyNextRound(snapshot, playerId);
    default:
      throw new LobbyActionError("Unknown action");
  }
}

function applyPick(
  snapshot: LobbySnapshot,
  playerId: string,
  caseNumber: number,
): LobbySnapshot {
  const { lobby, players } = snapshot;
  const player = getPlayer(players, playerId);
  const count = playerCount(players);

  if (lobby.lobby_phase === "picking") {
    if (player.seat_order !== lobby.turn_seat) {
      throw new LobbyActionError("Not your turn");
    }
    if (player.pending_case !== null) {
      throw new LobbyActionError("Already picked this round");
    }

    const taken = takenNumbers(lobby.taken_cases);
    if (taken.includes(caseNumber)) {
      throw new LobbyActionError("Case already taken");
    }

    const picked = lobby.shared_cases.find((c) => c.caseNumber === caseNumber);
    if (!picked) throw new LobbyActionError("Invalid case pick");

    const newTaken: TakenCase[] = [
      ...lobby.taken_cases,
      { caseNumber, playerId },
    ];

    const updatedPlayer: LobbyPlayerRow = {
      ...player,
      pending_player: picked.player,
      pending_case: caseNumber,
    };

    const nextPlayers = players.map((p) =>
      p.id === playerId ? updatedPlayer : p,
    );

    if (allInitialPicksIn(nextPlayers)) {
      return enterBankerPhase({
        lobby: { ...lobby, taken_cases: newTaken },
        players: nextPlayers,
      });
    }

    const order = pickOrderSeats(lobby, count);
    const waiting = new Set(
      nextPlayers
        .filter((p) => p.pending_case === null)
        .map((p) => p.seat_order),
    );
    const nextSeat = nextSeatInOrder(order, player.seat_order, waiting)!;
    const nextPlayer = getPlayerBySeat(nextPlayers, nextSeat)!;

    return {
      lobby: {
        ...lobby,
        taken_cases: newTaken,
        turn_seat: nextSeat,
        host_message: `${nextPlayer.display_name}'s turn to pick.`,
      },
      players: nextPlayers,
    };
  }

  if (lobby.lobby_phase === "repick") {
    if (player.personal_phase !== "repick" || player.seat_order !== lobby.turn_seat) {
      throw new LobbyActionError("Not your turn to repick");
    }

    const taken = takenNumbers(lobby.taken_cases);
    if (taken.includes(caseNumber)) {
      throw new LobbyActionError("Case already taken");
    }

    const picked = lobby.shared_cases.find((c) => c.caseNumber === caseNumber);
    if (!picked) throw new LobbyActionError("Invalid case pick");

    const newTaken: TakenCase[] = [
      ...lobby.taken_cases,
      { caseNumber, playerId },
    ];

    return finalizePlayerForPosition(
      { ...lobby, taken_cases: newTaken },
      player,
      players,
      picked.player,
      caseNumber,
      false,
      `${player.display_name} locked in ${picked.player.name} on the repick.`,
    );
  }

  throw new LobbyActionError("Not in picking phase");
}

function applyKeep(snapshot: LobbySnapshot, playerId: string): LobbySnapshot {
  const player = getPlayer(snapshot.players, playerId);
  if (snapshot.lobby.lobby_phase !== "banker") {
    throw new LobbyActionError("Cannot keep case now");
  }
  if (player.personal_phase !== "banker_decision" || !player.pending_player) {
    throw new LobbyActionError("No case to keep");
  }

  return finalizePlayerForPosition(
    snapshot.lobby,
    player,
    snapshot.players,
    player.pending_player,
    player.pending_case,
    false,
    `${player.display_name} kept ${player.pending_player.name} from their case.`,
  );
}

function applyDeal(snapshot: LobbySnapshot, playerId: string): LobbySnapshot {
  const player = getPlayer(snapshot.players, playerId);
  const offer = snapshot.lobby.shared_banker_offer;

  if (snapshot.lobby.lobby_phase !== "banker") {
    throw new LobbyActionError("Cannot take deal now");
  }
  if (player.personal_phase !== "banker_decision" || !offer) {
    throw new LobbyActionError("No banker offer available");
  }

  return finalizePlayerForPosition(
    snapshot.lobby,
    player,
    snapshot.players,
    offer,
    null,
    true,
    `${player.display_name} took the Banker's deal — ${offer.name}.`,
  );
}

function applyDeclineDeal(
  snapshot: LobbySnapshot,
  playerId: string,
): LobbySnapshot {
  const { lobby, players } = snapshot;
  const player = getPlayer(players, playerId);

  if (lobby.lobby_phase !== "banker") {
    throw new LobbyActionError("Cannot decline deal now");
  }
  if (player.personal_phase !== "banker_decision") {
    throw new LobbyActionError("No banker decision pending");
  }

  const updatedPlayer: LobbyPlayerRow = {
    ...player,
    personal_phase: "declined",
    pending_player: null,
    pending_case: null,
    banker_offer: null,
  };

  const nextPlayers = players.map((p) =>
    p.id === playerId ? updatedPlayer : p,
  );

  const nextSnapshot: LobbySnapshot = {
    lobby: {
      ...lobby,
      host_message: `${player.display_name} will pick again from the pool.`,
    },
    players: nextPlayers,
  };

  if (pendingBankerDecisions(nextPlayers)) {
    return nextSnapshot;
  }

  const toRepick = nextPlayers.filter((p) => p.personal_phase === "declined");
  if (toRepick.length > 0) {
    return enterRepickPhase(nextSnapshot);
  }

  return enterRevealIfReady(nextSnapshot);
}

function applyNextRound(
  snapshot: LobbySnapshot,
  _playerId: string,
): LobbySnapshot {
  const { lobby, players } = snapshot;

  if (lobby.status !== "playing") {
    throw new LobbyActionError("Game not in progress");
  }
  if (lobby.lobby_phase !== "reveal") {
    throw new LobbyActionError("Wait for all players to finish this round");
  }

  const nextIndex = lobby.round_index + 1;

  if (nextIndex >= POSITIONS.length) {
    const rated = sortedPlayers(players).map((p) => {
      const score = rateSquad(p.squad).score;
      return { ...p, final_score: score };
    });

    return {
      lobby: {
        ...lobby,
        status: "finished",
        lobby_phase: "finished",
        round_index: nextIndex,
        shared_banker_offer: null,
        host_message: "Transfer window closed. Compare squads!",
      },
      players: rated,
    };
  }

  const count = playerCount(players);
  const roundFirstSeat = nextIndex % count;
  const sharedCases = buildInitialRoundBoard(nextIndex, players);
  const position = POSITIONS[nextIndex];
  const firstPlayer = getPlayerBySeat(players, roundFirstSeat)!;

  return {
    lobby: {
      ...lobby,
      round_index: nextIndex,
      lobby_phase: "picking",
      shared_cases: sharedCases,
      taken_cases: [],
      shared_banker_offer: null,
      turn_seat: roundFirstSeat,
      round_first_seat: roundFirstSeat,
      host_message: `${position.hostLine} ${firstPlayer.display_name} picks first.`,
    },
    players: players.map((p) => ({
      ...p,
      picked_this_round: false,
      personal_phase: null,
      pending_player: null,
      pending_case: null,
      banker_offer: null,
    })),
  };
}

export function getLobbyRankings(
  players: LobbyPlayerRow[],
): Array<LobbyPlayerRow & { rank: number; grade: string; score: number }> {
  const rated = sortedPlayers(players).map((p) => {
    const rating = rateSquad(p.squad);
    return {
      ...p,
      score: p.final_score ?? rating.score,
      grade: rating.grade,
    };
  });

  rated.sort((a, b) => b.score - a.score);

  return rated.map((p, i) => ({ ...p, rank: i + 1 }));
}

export function parseLobbyRow(row: Record<string, unknown>): LobbyRow {
  return {
    id: row.id as string,
    code: row.code as string,
    host_player_id: row.host_player_id as string,
    max_players: row.max_players as number,
    status: row.status as LobbyRow["status"],
    round_index: row.round_index as number,
    lobby_phase: row.lobby_phase as LobbyRow["lobby_phase"],
    shared_cases: (row.shared_cases as CaseOption[]) ?? [],
    taken_cases: (row.taken_cases as TakenCase[]) ?? [],
    shared_banker_offer: (row.shared_banker_offer as SquadPlayer | null) ?? null,
    turn_seat: row.turn_seat as number,
    round_first_seat: row.round_first_seat as number,
    host_message: (row.host_message as string) ?? "",
    seed: (row.seed as string) ?? "",
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

export function parseLobbyPlayerRow(
  row: Record<string, unknown>,
): LobbyPlayerRow {
  return {
    id: row.id as string,
    lobby_id: row.lobby_id as string,
    display_name: row.display_name as string,
    seat_order: row.seat_order as number,
    personal_phase: (row.personal_phase as LobbyPlayerRow["personal_phase"]) ?? null,
    pending_player: (row.pending_player as SquadPlayer | null) ?? null,
    pending_case: (row.pending_case as number | null) ?? null,
    banker_offer: (row.banker_offer as SquadPlayer | null) ?? null,
    squad: (row.squad as SquadPlayer[]) ?? [],
    round_results: (row.round_results as RoundResult[]) ?? [],
    picked_this_round: Boolean(row.picked_this_round),
    final_score: (row.final_score as number | null) ?? null,
    last_seen_at: row.last_seen_at as string,
  };
}
