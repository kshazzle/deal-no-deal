import { expect, test } from "@playwright/test";
import { randomUUID } from "crypto";
import {
  createLobbyViaApi,
  createTwoPlayerLobbyViaApi,
  hasMultiplayerEnv,
  joinLobbyViaApi,
  lobbyActionViaApi,
  startLobbyViaApi,
} from "./multiplayer-helpers";

test.describe("Multiplayer API — edge cases", () => {
  test.skip(!hasMultiplayerEnv(), "Requires SUPABASE_SERVICE_ROLE_KEY");

  test("create lobby returns 6-char code and two player slots", async ({
    request,
  }) => {
    const lobby = await createLobbyViaApi(request, "ApiHost", 2);
    expect(lobby.code).toMatch(/^[A-Z0-9]{6}$/);
    expect(lobby.players).toHaveLength(1);
    expect(lobby.players[0].display_name).toBe("ApiHost");
    expect(lobby.lobby.status).toBe("waiting");
  });

  test("join with invalid code returns 404", async ({ request }) => {
    const res = await request.post("/api/lobby/join", {
      data: {
        code: "NOPE00",
        displayName: "Ghost",
        playerId: randomUUID(),
      },
    });
    expect(res.status()).toBe(404);
  });

  test("join full lobby returns 409", async ({ request }) => {
    const host = await createLobbyViaApi(request, "FullHost", 2);
    const guestOk = await request.post("/api/lobby/join", {
      data: {
        code: host.code,
        displayName: "Guest1",
        playerId: randomUUID(),
      },
    });
    expect(guestOk.ok()).toBeTruthy();

    const overflow = await request.post("/api/lobby/join", {
      data: {
        code: host.code,
        displayName: "Guest2",
        playerId: randomUUID(),
      },
    });
    expect(overflow.status()).toBe(409);
    const body = await overflow.json();
    expect(body.error).toMatch(/full/i);
  });

  test("duplicate display name in lobby is rejected", async ({ request }) => {
    const host = await createLobbyViaApi(request, "SameName", 3);
    const first = await request.post("/api/lobby/join", {
      data: {
        code: host.code,
        displayName: "Twin",
        playerId: randomUUID(),
      },
    });
    expect(first.ok()).toBeTruthy();

    const duplicate = await request.post("/api/lobby/join", {
      data: {
        code: host.code,
        displayName: "Twin",
        playerId: randomUUID(),
      },
    });
    expect(duplicate.status()).toBe(400);
    const body = await duplicate.json();
    expect(body.error).toMatch(/name already taken/i);
  });

  test("only host can start the lobby", async ({ request }) => {
    const { host, guest } = await createTwoPlayerLobbyViaApi(request);

    const guestStart = await request.post("/api/lobby/start", {
      data: { lobbyId: host.lobbyId, playerId: guest.playerId },
    });
    expect(guestStart.status()).toBe(400);
    const body = await guestStart.json();
    expect(body.error).toMatch(/host/i);

    await startLobbyViaApi(request, host.lobbyId, host.playerId);
    const state = await request.get(
      `/api/lobby/state?code=${host.code}&playerId=${host.playerId}`,
    );
    expect(state.ok()).toBeTruthy();
    const data = await state.json();
    expect(data.lobby.status).toBe("playing");
  });

  test("host cannot start with only one player", async ({ request }) => {
    const host = await createLobbyViaApi(request, "LonelyHost", 2);
    const res = await request.post("/api/lobby/start", {
      data: { lobbyId: host.lobbyId, playerId: host.playerId },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/2 players/i);
  });

  test("rejoin with same playerId returns existing membership", async ({
    request,
  }) => {
    const host = await createLobbyViaApi(request, "ReturnHost", 2);
    const playerId = host.playerId;

    const again = await request.post("/api/lobby/join", {
      data: {
        code: host.code,
        displayName: "Ignored",
        playerId,
      },
    });
    expect(again.ok()).toBeTruthy();
    const data = await again.json();
    expect(data.playerId).toBe(playerId);
    expect(data.players).toHaveLength(1);
  });

  test("cannot pick when it is not your turn", async ({ request }) => {
    const { host, guest } = await createTwoPlayerLobbyViaApi(request);
    await startLobbyViaApi(request, host.lobbyId, host.playerId);

    const outOfTurn = await lobbyActionViaApi(
      request,
      host.lobbyId,
      guest.playerId,
      { type: "PICK", caseNumber: 5 },
    );
    expect(outOfTurn.status).toBe(400);
    expect(outOfTurn.body.error).toMatch(/not your turn/i);
  });

  test("cannot pick an already taken case", async ({ request }) => {
    const { host, guest } = await createTwoPlayerLobbyViaApi(request);
    await startLobbyViaApi(request, host.lobbyId, host.playerId);

    const hostPick = await lobbyActionViaApi(
      request,
      host.lobbyId,
      host.playerId,
      { type: "PICK", caseNumber: 4 },
    );
    expect(hostPick.ok).toBeTruthy();

    const clash = await lobbyActionViaApi(
      request,
      host.lobbyId,
      guest.playerId,
      { type: "PICK", caseNumber: 4 },
    );
    expect(clash.status).toBe(400);
    expect(clash.body.error).toMatch(/already taken/i);
  });

  test("shared banker deal completes after all players pick", async ({
    request,
  }) => {
    const { host, guest } = await createTwoPlayerLobbyViaApi(request);
    await startLobbyViaApi(request, host.lobbyId, host.playerId);

    await lobbyActionViaApi(request, host.lobbyId, host.playerId, {
      type: "PICK",
      caseNumber: 1,
    });
    await lobbyActionViaApi(request, guest.lobbyId, guest.playerId, {
      type: "PICK",
      caseNumber: 2,
    });

    const deal = await lobbyActionViaApi(request, host.lobbyId, host.playerId, {
      type: "DEAL",
    });
    expect(deal.ok).toBeTruthy();
    const hostPlayer = (deal.body.players as Array<{ id: string; squad: unknown[] }>).find(
      (p) => p.id === host.playerId,
    );
    expect(hostPlayer?.squad).toHaveLength(1);

    await lobbyActionViaApi(request, guest.lobbyId, guest.playerId, {
      type: "KEEP_CASE",
    });

    const state = await request.get(
      `/api/lobby/state?code=${host.code}&playerId=${host.playerId}`,
    );
    const data = await state.json();
    expect(data.lobby.lobby_phase).toBe("reveal");
  });

  test("NEXT_ROUND advances to position 2 after all players pick", async ({
    request,
  }) => {
    const { host, guest } = await createTwoPlayerLobbyViaApi(request);
    await startLobbyViaApi(request, host.lobbyId, host.playerId);

    await lobbyActionViaApi(request, host.lobbyId, host.playerId, {
      type: "PICK",
      caseNumber: 1,
    });
    await lobbyActionViaApi(request, guest.lobbyId, guest.playerId, {
      type: "PICK",
      caseNumber: 2,
    });
    await lobbyActionViaApi(request, host.lobbyId, host.playerId, {
      type: "KEEP_CASE",
    });
    await lobbyActionViaApi(request, guest.lobbyId, guest.playerId, {
      type: "KEEP_CASE",
    });

    const advance = await lobbyActionViaApi(request, host.lobbyId, host.playerId, {
      type: "NEXT_ROUND",
    });
    expect(advance.ok).toBeTruthy();
    expect((advance.body.lobby as { round_index: number }).round_index).toBe(1);
    expect((advance.body.lobby as { lobby_phase: string }).lobby_phase).toBe(
      "picking",
    );
  });

  test("lobby state endpoint returns 404 for unknown code", async ({
    request,
  }) => {
    const res = await request.get("/api/lobby/state?code=BADBAD");
    expect(res.status()).toBe(404);
  });
});
