import { expect, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { randomUUID } from "crypto";

export type LobbySession = {
  lobbyId: string;
  code: string;
  playerId: string;
  displayName: string;
};

export type LobbyApiPayload = {
  lobbyId: string;
  code: string;
  playerId: string;
  lobby: {
    id: string;
    code: string;
    status: string;
    host_player_id: string;
    turn_seat?: number;
    lobby_phase?: string;
  };
  players: Array<{ id: string; display_name: string; seat_order: number }>;
};

export function hasMultiplayerEnv(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function createLobbyViaApi(
  request: APIRequestContext,
  displayName: string,
  maxPlayers = 2,
  playerId = randomUUID(),
): Promise<LobbySession & LobbyApiPayload> {
  const res = await request.post("/api/lobby/create", {
    data: { displayName, maxPlayers, playerId },
  });
  expect(res.ok()).toBeTruthy();
  const data = (await res.json()) as LobbyApiPayload;
  return {
    lobbyId: data.lobbyId,
    code: data.code,
    playerId: data.playerId,
    displayName,
    ...data,
  };
}

export async function joinLobbyViaApi(
  request: APIRequestContext,
  code: string,
  displayName: string,
  playerId = randomUUID(),
): Promise<LobbySession & LobbyApiPayload> {
  const res = await request.post("/api/lobby/join", {
    data: { code, displayName, playerId },
  });
  return {
    ...(await res.json()),
    displayName,
    status: res.status(),
  } as LobbySession & LobbyApiPayload & { status: number };
}

export async function startLobbyViaApi(
  request: APIRequestContext,
  lobbyId: string,
  playerId: string,
): Promise<LobbyApiPayload> {
  const res = await request.post("/api/lobby/start", {
    data: { lobbyId, playerId },
  });
  expect(res.ok()).toBeTruthy();
  return res.json() as Promise<LobbyApiPayload>;
}

export async function lobbyActionViaApi(
  request: APIRequestContext,
  lobbyId: string,
  playerId: string,
  action: { type: string; caseNumber?: number },
): Promise<{ ok: boolean; status: number; body: Record<string, unknown> }> {
  const res = await request.post("/api/lobby/action", {
    data: { lobbyId, playerId, action },
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { ok: res.ok(), status: res.status(), body };
}

export async function createTwoPlayerLobbyViaApi(
  request: APIRequestContext,
  hostName = "Host",
  guestName = "Guest",
) {
  const host = await createLobbyViaApi(request, hostName, 2);
  const guestRes = await request.post("/api/lobby/join", {
    data: {
      code: host.code,
      displayName: guestName,
      playerId: randomUUID(),
    },
  });
  expect(guestRes.ok()).toBeTruthy();
  const guest = (await guestRes.json()) as LobbyApiPayload;
  return {
    host: { ...host, playerId: host.playerId },
    guest: {
      lobbyId: guest.lobbyId,
      code: guest.code,
      playerId: guest.playerId,
      displayName: guestName,
    },
  };
}

export async function createLobbyInBrowser(
  page: Page,
  displayName: string,
  maxPlayers = 2,
): Promise<string> {
  await page.goto("/lobby/create");
  await page.getByTestId("lobby-display-name").fill(displayName);
  await page.getByTestId("lobby-max-players").selectOption(String(maxPlayers));
  await page.getByTestId("create-lobby").click();
  await expect(page.getByTestId("lobby-waiting")).toBeVisible({ timeout: 15_000 });
  const code = await page.getByTestId("lobby-code").innerText();
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  return code;
}

export async function joinLobbyInBrowser(
  page: Page,
  code: string,
  displayName: string,
) {
  await page.goto(`/lobby/${code}`);
  await page.getByTestId("lobby-join-name").fill(displayName);
  await page.getByTestId("lobby-join-submit").click();
  await expect(page.getByTestId("lobby-waiting")).toBeVisible({ timeout: 15_000 });
}

export async function startLobbyInBrowser(page: Page) {
  await page.getByTestId("start-lobby").click();
  await expect(page.getByText(/Position 1 of 5/i)).toBeVisible({ timeout: 15_000 });
}

export async function pickCase(page: Page, caseNumber: number) {
  await page.getByTestId(`case-${caseNumber}`).click();
}

export async function waitForBankerPhase(pages: Page[]) {
  for (const page of pages) {
    await expect(page.getByTestId("keep-case")).toBeVisible({ timeout: 20_000 });
  }
}

export async function keepBankerDecision(page: Page) {
  await expect(page.getByTestId("keep-case")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("keep-case").click();
  await expect(page.getByTestId("keep-case")).toBeHidden({ timeout: 15_000 });
}

export async function takeBankerDeal(page: Page) {
  await expect(page.getByTestId("take-deal")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("take-deal").click();
  await expect(page.getByTestId("take-deal")).toBeHidden({ timeout: 15_000 });
}

export async function declineBankerDeal(page: Page) {
  await expect(page.getByTestId("pick-again")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("pick-again").click();
  await expect(page.getByTestId("pick-again")).toBeHidden({ timeout: 15_000 });
}

export async function waitForRoundReveal(pages: Page[]) {
  for (const page of pages) {
    await expect(page.getByTestId("next-round")).toBeVisible({ timeout: 20_000 });
  }
}

export async function pickAndKeep(page: Page, caseNumber: number) {
  await pickCase(page, caseNumber);
  await keepBankerDecision(page);
}

export async function pickAndDeal(page: Page, caseNumber: number) {
  await pickCase(page, caseNumber);
  await takeBankerDeal(page);
}

export async function playSharedRoundKeepAll(
  pages: Page[],
  caseNumbers: number[],
) {
  for (let i = 0; i < pages.length; i++) {
    await pickCase(pages[i], caseNumbers[i] ?? i + 1);
    if (i < pages.length - 1) {
      await expect(pages[i].getByTestId("waiting-for-others-pick")).toBeVisible({
        timeout: 10_000,
      });
    }
  }

  await waitForBankerPhase(pages);

  for (const page of pages) {
    await keepBankerDecision(page);
  }

  await waitForRoundReveal(pages);
}

export async function openLobbyContexts(
  browser: Browser,
  count: number,
): Promise<{ contexts: Awaited<ReturnType<Browser["newContext"]>>[]; pages: Page[] }> {
  const contexts = await Promise.all(
    Array.from({ length: count }, () => browser.newContext()),
  );
  const pages = await Promise.all(contexts.map((ctx) => ctx.newPage()));
  return { contexts, pages };
}

export async function playRoundKeepAllViaApi(
  request: APIRequestContext,
  lobbyId: string,
  code: string,
  hostPlayerId: string,
  caseNumbers: [number, number] = [1, 2],
): Promise<void> {
  const stateRes = await request.get(
    `/api/lobby/state?code=${encodeURIComponent(code)}`,
  );
  const state = (await stateRes.json()) as LobbyApiPayload;
  const players = [...state.players].sort((a, b) => a.seat_order - b.seat_order);
  const count = players.length;
  const firstSeat = state.lobby.turn_seat ?? 0;

  for (let i = 0; i < count; i++) {
    const seat = (firstSeat + i) % count;
    const player = players.find((p) => p.seat_order === seat);
    if (!player) throw new Error("Missing player for seat");
    const caseNumber = caseNumbers[i] ?? i + 1;
    const pick = await lobbyActionViaApi(request, lobbyId, player.id, {
      type: "PICK",
      caseNumber,
    });
    expect(pick.ok).toBeTruthy();
  }

  for (const player of players) {
    const keep = await lobbyActionViaApi(request, lobbyId, player.id, {
      type: "KEEP_CASE",
    });
    expect(keep.ok).toBeTruthy();
  }

  const advance = await lobbyActionViaApi(request, lobbyId, hostPlayerId, {
    type: "NEXT_ROUND",
  });
  expect(advance.ok).toBeTruthy();
}

export async function closeContexts(
  contexts: Awaited<ReturnType<Browser["newContext"]>>[],
) {
  await Promise.all(contexts.map((ctx) => ctx.close()));
}
