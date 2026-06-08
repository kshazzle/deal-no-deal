import { test, expect } from "@playwright/test";
import {
  startGame,
  pickCase,
  keepCase,
  listenToOffer,
  takeDeal,
  pickAgain,
  advanceRound,
  playRoundKeep,
  playRoundDeal,
  playRoundRepick,
  completeGameKeepAll,
} from "./helpers";

test.describe("Game flow — decision tree", () => {
  test("start game shows 10 cases for striker", async ({ page }) => {
    await startGame(page);
    await expect(
      page.getByRole("heading", { name: /Striker/i }),
    ).toBeVisible();
    for (let i = 1; i <= 10; i++) {
      await expect(page.getByTestId(`case-${i}`)).toBeVisible();
    }
  });

  test("keep case path locks player and advances", async ({ page }) => {
    await startGame(page);
    await pickCase(page, 3);
    await expect(page.getByTestId("keep-case")).toBeVisible();
    await expect(page.getByTestId("listen-offer")).toBeVisible();
    await expect(page.getByTestId("take-deal")).not.toBeVisible();
    await keepCase(page);
    await expect(page.getByTestId("next-round")).toBeVisible();
    await advanceRound(page);
    await expect(page.getByText(/Position 2 of 5/i)).toBeVisible();
  });

  test("listen → take deal path", async ({ page }) => {
    await startGame(page);
    await pickCase(page, 1);
    await listenToOffer(page);
    await expect(page.getByTestId("take-deal")).toBeVisible();
    await expect(page.getByTestId("pick-again")).toBeVisible();
    await expect(page.getByTestId("keep-case")).not.toBeVisible();
    await takeDeal(page);
    await advanceRound(page);
    await expect(page.getByText(/Winger/i)).toBeVisible();
  });

  test("listen → repick path", async ({ page }) => {
    await startGame(page);
    await playRoundRepick(page, 2, 4);
    await expect(page.getByText(/Position 2 of 5/i)).toBeVisible();
  });

  test("cannot pick same case twice in repick", async ({ page }) => {
    await startGame(page);
    await pickCase(page, 5);
    await listenToOffer(page);
    await pickAgain(page);
    await expect(page.getByTestId("case-5")).toBeDisabled();
    await pickCase(page, 7);
    await advanceRound(page);
  });

  test("complete full window with keep-all strategy", async ({ page }) => {
    await completeGameKeepAll(page);
    await expect(page.getByTestId("squad-results")).toContainText(/OVR/i);
    await expect(page.getByTestId("squad-list")).toBeVisible();
    await expect(page.getByTestId("new-window")).toBeVisible();
  });

  test("mixed strategy completes five rounds", async ({ page }) => {
    await startGame(page);
    await playRoundKeep(page, 1);
    await playRoundDeal(page, 2);
    await playRoundRepick(page, 3, 6);
    await playRoundKeep(page, 4);
    await playRoundDeal(page, 5);
    await expect(page.getByTestId("squad-results")).toBeVisible();
  });

  test("play again resets to welcome", async ({ page }) => {
    await completeGameKeepAll(page);
    await page.getByTestId("new-window").click();
    await expect(page.getByTestId("start-game")).toBeVisible();
  });
});
