import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyLobbyAction,
  getRevealedCaseNumbers,
  LobbyActionError,
  mergeTakenCases,
  startLobbyGame,
} from "../src/lib/multiplayer-game";
import type { LobbyPlayerRow, LobbyRow } from "../src/lib/lobby-types";

function makePlayer(
  id: string,
  seat: number,
  name: string,
  overrides: Partial<LobbyPlayerRow> = {},
): LobbyPlayerRow {
  return {
    id,
    lobby_id: "lobby-1",
    display_name: name,
    seat_order: seat,
    personal_phase: null,
    pending_player: null,
    pending_case: null,
    banker_offer: null,
    squad: [],
    round_results: [],
    picked_this_round: false,
    final_score: null,
    last_seen_at: new Date().toISOString(),
    ...overrides,
  };
}

function waitingLobby(players: LobbyPlayerRow[]) {
  const lobby: LobbyRow = {
    id: "lobby-1",
    code: "TEST01",
    host_player_id: players[0].id,
    max_players: 5,
    status: "waiting",
    round_index: 0,
    lobby_phase: "picking",
    shared_cases: [],
    taken_cases: [],
    shared_banker_offer: null,
    turn_seat: 0,
    round_first_seat: 0,
    host_message: "",
    seed: "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  return { lobby, players };
}

describe("multiplayer-game", () => {
  it("starts a lobby with shared board and first turn", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    const started = startLobbyGame(waitingLobby([p1, p2]));

    assert.equal(started.lobby.status, "playing");
    assert.equal(started.lobby.shared_cases.length, 10);
    assert.equal(started.lobby.turn_seat, 0);
  });

  it("rotates turn after pick until all players have chosen", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 1 });

    assert.equal(state.lobby.turn_seat, 1);
    assert.equal(state.lobby.lobby_phase, "picking");
    assert.equal(
      state.players.find((p) => p.id === "p1")?.pending_case,
      1,
    );
  });

  it("enters banker phase when all players have picked", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 1 });
    state = applyLobbyAction(state, "p2", { type: "PICK", caseNumber: 2 });

    assert.equal(state.lobby.lobby_phase, "banker");
    assert.ok(state.lobby.shared_banker_offer);
    assert.equal(
      state.players.find((p) => p.id === "p1")?.personal_phase,
      "banker_decision",
    );
  });

  it("enters reveal when all players keep or take the shared deal", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 1 });
    state = applyLobbyAction(state, "p2", { type: "PICK", caseNumber: 2 });
    state = applyLobbyAction(state, "p1", { type: "KEEP_CASE" });
    state = applyLobbyAction(state, "p2", { type: "KEEP_CASE" });

    assert.equal(state.lobby.lobby_phase, "reveal");
    assert.equal(state.players.find((p) => p.id === "p1")?.squad.length, 1);
  });

  it("shared deal goes to accepting player", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 1 });
    state = applyLobbyAction(state, "p2", { type: "PICK", caseNumber: 2 });
    const offer = state.lobby.shared_banker_offer;
    state = applyLobbyAction(state, "p1", { type: "DEAL" });

    const alice = state.players.find((p) => p.id === "p1");
    assert.equal(alice?.squad[0]?.name, offer?.name);
    assert.equal(alice?.round_results[0]?.fromOffer, true);
  });

  it("declined deal enters repick in reverse order", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 1 });
    state = applyLobbyAction(state, "p2", { type: "PICK", caseNumber: 2 });
    state = applyLobbyAction(state, "p1", { type: "REPICK" });
    state = applyLobbyAction(state, "p2", { type: "KEEP_CASE" });

    assert.equal(state.lobby.lobby_phase, "repick");
    assert.equal(state.lobby.turn_seat, 0);
    assert.deepEqual(state.lobby.taken_cases.map((t) => t.caseNumber), [1, 2]);
    assert.equal(
      state.players.find((p) => p.id === "p1")?.personal_phase,
      "repick",
    );
  });

  it("picked cases stay open and cannot be picked again", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 3 });
    state = applyLobbyAction(state, "p2", { type: "PICK", caseNumber: 4 });
    state = applyLobbyAction(state, "p1", { type: "REPICK" });
    state = applyLobbyAction(state, "p2", { type: "KEEP_CASE" });

    assert.throws(
      () => applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 3 }),
      (err: unknown) =>
        err instanceof LobbyActionError && /already taken/i.test(err.message),
    );
  });

  it("blocks picking a taken case during initial picks", () => {
    const p1 = makePlayer("p1", 0, "Alice");
    const p2 = makePlayer("p2", 1, "Bob");
    let state = startLobbyGame(waitingLobby([p1, p2]));

    state = applyLobbyAction(state, "p1", { type: "PICK", caseNumber: 3 });

    assert.throws(
      () => applyLobbyAction(state, "p2", { type: "PICK", caseNumber: 3 }),
      (err: unknown) =>
        err instanceof LobbyActionError && /already taken/i.test(err.message),
    );
  });

  it("revealed cases include pending picks before lobby sync", () => {
    const p1 = makePlayer("p1", 0, "Alice", { pending_case: 5 });
    const p2 = makePlayer("p2", 1, "Bob");

    assert.deepEqual(
      getRevealedCaseNumbers([{ caseNumber: 2, playerId: "p2" }], [p1, p2]),
      [2, 5],
    );
  });

  it("mergeTakenCases keeps all opened cases", () => {
    const merged = mergeTakenCases(
      [{ caseNumber: 1, playerId: "p1" }],
      [{ caseNumber: 2, playerId: "p2" }],
    );

    assert.deepEqual(
      merged.map((t) => t.caseNumber),
      [1, 2],
    );
  });
});
