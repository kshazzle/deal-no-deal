import { expect, test } from "@playwright/test";
import {
  closeContexts,
  createLobbyInBrowser,
  createTwoPlayerLobbyViaApi,
  hasMultiplayerEnv,
  joinLobbyInBrowser,
  lobbyActionViaApi,
  openLobbyContexts,
  playSharedRoundKeepAll,
  keepBankerDecision,
  waitForBankerPhase,
  waitForRoundReveal,
  takeBankerDeal,
  declineBankerDeal,
  startLobbyInBrowser,
  playRoundKeepAllViaApi,
  startLobbyViaApi,
} from "./multiplayer-helpers";

test.describe("Multiplayer UI — flows and edge cases", () => {
  test.skip(!hasMultiplayerEnv(), "Requires SUPABASE_SERVICE_ROLE_KEY");

  test("home page links to multiplayer create", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("multiplayer-link").click();
    await expect(page).toHaveURL(/\/lobby\/create/);
    await expect(page.getByTestId("create-lobby")).toBeVisible();
  });

  test("host waiting room shows code, player list, and disabled start with one player", async ({
    page,
  }) => {
    await createLobbyInBrowser(page, "SoloHost", 2);
    await expect(page.getByTestId("lobby-players")).toContainText("SoloHost");
    await expect(page.getByTestId("start-lobby")).toBeDisabled();
    await expect(page.getByTestId("copy-lobby-link")).toBeVisible();
  });

  test("invalid lobby code shows not found", async ({ page }) => {
    await page.goto("/lobby/ZZZZZZ");
    await expect(page.getByText(/lobby not found/i)).toBeVisible({
      timeout: 10_000,
    });
  });

  test("guest does not see host start button", async ({ browser }) => {
    const { contexts, pages } = await openLobbyContexts(browser, 2);
    const [hostPage, guestPage] = pages;

    const code = await createLobbyInBrowser(hostPage, "Host", 2);
    await joinLobbyInBrowser(guestPage, code, "Guest");

    await expect(hostPage.getByTestId("start-lobby")).toBeVisible();
    await expect(guestPage.getByTestId("start-lobby")).toHaveCount(0);
    await expect(guestPage.getByText(/waiting for host/i)).toBeVisible();

    await closeContexts(contexts);
  });

  test("two players: turn order, taken case, and round reveal", async ({
    browser,
  }) => {
    const { contexts, pages } = await openLobbyContexts(browser, 2);
    const [hostPage, guestPage] = pages;

    const code = await createLobbyInBrowser(hostPage, "Host", 2);
    await joinLobbyInBrowser(guestPage, code, "Guest");
    await startLobbyInBrowser(hostPage);

    await hostPage.getByTestId("case-1").click();
    await expect(hostPage.getByTestId("waiting-for-others-pick")).toBeVisible();
    await expect(guestPage.getByTestId("case-1")).toBeDisabled();

    await guestPage.getByTestId("case-2").click();
    await waitForBankerPhase([hostPage, guestPage]);
    await keepBankerDecision(hostPage);
    await keepBankerDecision(guestPage);
    await waitForRoundReveal([hostPage, guestPage]);

    await closeContexts(contexts);
  });

  test("take shared deal after all players pick", async ({ browser }) => {
    const { contexts, pages } = await openLobbyContexts(browser, 2);
    const [hostPage, guestPage] = pages;

    const code = await createLobbyInBrowser(hostPage, "Dealer", 2);
    await joinLobbyInBrowser(guestPage, code, "Rival");
    await startLobbyInBrowser(hostPage);

    await hostPage.getByTestId("case-3").click();
    await guestPage.getByTestId("case-4").click();
    await waitForBankerPhase([hostPage, guestPage]);
    await takeBankerDeal(hostPage);
    await keepBankerDecision(guestPage);
    await waitForRoundReveal([hostPage, guestPage]);

    await closeContexts(contexts);
  });

  test("decline deal and repick in reverse order", async ({ browser }) => {
    const { contexts, pages } = await openLobbyContexts(browser, 2);
    const [hostPage, guestPage] = pages;

    const code = await createLobbyInBrowser(hostPage, "Gambler", 2);
    await joinLobbyInBrowser(guestPage, code, "Rival");
    await startLobbyInBrowser(hostPage);

    await hostPage.getByTestId("case-5").click();
    await guestPage.getByTestId("case-6").click();
    await waitForBankerPhase([hostPage, guestPage]);
    await declineBankerDeal(hostPage);
    await keepBankerDecision(guestPage);
    await expect(hostPage.getByTestId("case-7")).toBeEnabled({ timeout: 20_000 });
    await hostPage.getByTestId("case-7").click();
    await waitForRoundReveal([hostPage, guestPage]);

    await closeContexts(contexts);
  });

  test("three players must all pick before round reveal", async ({ browser }) => {
    const { contexts, pages } = await openLobbyContexts(browser, 3);
    const [hostPage, p2, p3] = pages;

    const code = await createLobbyInBrowser(hostPage, "ThreeHost", 3);
    await joinLobbyInBrowser(p2, code, "P2");
    await joinLobbyInBrowser(p3, code, "P3");
    await startLobbyInBrowser(hostPage);

    await playSharedRoundKeepAll(pages, [1, 2, 3]);

    await closeContexts(contexts);
  });

  test("opponent squads sidebar updates after picks", async ({ browser }) => {
    const { contexts, pages } = await openLobbyContexts(browser, 2);
    const [hostPage, guestPage] = pages;

    const code = await createLobbyInBrowser(hostPage, "Alpha", 2);
    await joinLobbyInBrowser(guestPage, code, "Beta");
    await startLobbyInBrowser(hostPage);

    await hostPage.getByTestId("case-1").click();
    await guestPage.getByTestId("case-2").click();
    await waitForBankerPhase([hostPage, guestPage]);
    await hostPage.getByTestId("keep-case").click();
    await expect(guestPage.locator("aside")).toContainText(/\d{2}/, {
      timeout: 20_000,
    });

    await closeContexts(contexts);
  });

  test("full five-round game ends with ranked match results", async ({
    browser,
    request,
  }) => {
    const { host, guest } = await createTwoPlayerLobbyViaApi(
      request,
      "Winner",
      "Runner",
    );
    await startLobbyViaApi(request, host.lobbyId, host.playerId);

    for (let round = 0; round < 5; round++) {
      await playRoundKeepAllViaApi(
        request,
        host.lobbyId,
        host.code,
        host.playerId,
        [1, 2],
      );
    }

    const stateRes = await request.get(
      `/api/lobby/state?code=${host.code}&playerId=${host.playerId}`,
    );
    const state = await stateRes.json();
    expect(state.lobby.status).toBe("finished");

    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(
      ({ code, playerId }) => {
        sessionStorage.setItem("dond-player-id", playerId);
        sessionStorage.setItem(`dond-lobby-code-${code}`, playerId);
      },
      { code: host.code, playerId: host.playerId },
    );
    await page.goto(`/lobby/${host.code}`);
    await expect(page.getByTestId("lobby-finished")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/#1/)).toBeVisible();
    await expect(page.getByText(/#2/)).toBeVisible();
    await context.close();
  });

  test("player can rejoin lobby after reload with remembered session", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    const code = await createLobbyInBrowser(page, "Returner", 2);
    await page.reload();
    await expect(page.getByTestId("lobby-waiting")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("lobby-code")).toHaveText(code);

    await context.close();
  });
});
