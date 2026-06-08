import { test, expect } from "@playwright/test";

test.describe("Welcome & navigation", () => {
  test("landing page shows title and start button", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header h1")).toHaveText(
      /TRANSFER DEAL OR NO DEAL/i,
    );
    await expect(page.getByTestId("start-game")).toBeVisible();
    await expect(page.getByTestId("leaderboard-link")).toBeVisible();
  });

  test("leaderboard page loads from header link", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("leaderboard-link").click();
    await expect(page).toHaveURL(/\/leaderboard/);
    await expect(
      page.getByRole("heading", { name: /LEADERBOARD/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to game/i })).toBeVisible();
  });

  test("view leaderboard link on welcome panel", async ({ page }) => {
    await page.goto("/");
    const viewLb = page.getByTestId("view-leaderboard");
    if (await viewLb.isVisible()) {
      await viewLb.click();
      await expect(page).toHaveURL(/\/leaderboard/);
    }
  });
});
