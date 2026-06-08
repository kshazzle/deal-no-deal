import { test, expect } from "@playwright/test";
import { completeGameKeepAll } from "./helpers";

test.describe("Share & images", () => {
  test.beforeEach(async ({ page }) => {
    await completeGameKeepAll(page);
  });

  test("share panel visible on results screen", async ({ page }) => {
    await expect(page.getByText(/Share your squad/i)).toBeVisible();
    await expect(page.getByTestId("share-x")).toBeVisible();
    await expect(page.getByTestId("share-download")).toBeVisible();
  });

  test("download share image triggers without error", async ({ page }) => {
    const downloadPromise = page.waitForEvent("download", { timeout: 30_000 });
    await page.getByTestId("share-download").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/squad-.*\.png/i);
  });

  test("squad rows show player photos or initials (no infinite loop)", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.waitForTimeout(2000);

    await expect(page.getByTestId("squad-results")).toBeVisible();

    const images = page.getByTestId("squad-list").locator("img");
    const count = await images.count();
    expect(count).toBeGreaterThan(0);

    const infiniteLoop = errors.filter((e) =>
      e.includes("getSnapshot") || e.includes("infinite loop"),
    );
    expect(infiniteLoop).toHaveLength(0);
  });

  test("share on X opens composer or shows paste message", async ({
    page,
    context,
  }) => {
    const popupPromise = context.waitForEvent("page", { timeout: 15_000 }).catch(() => null);
    await page.getByTestId("share-x").click();
    await expect(page.getByTestId("share-status")).toBeVisible({
      timeout: 15_000,
    });

    const popup = await popupPromise;
    if (popup) {
      expect(popup.url()).toMatch(/twitter\.com|x\.com/);
      await popup.close();
    }
  });
});

test.describe("Responsive layout", () => {
  test("mobile viewport — game playable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByTestId("start-game").click();
    await expect(page.getByTestId("case-1")).toBeVisible();
    await page.getByTestId("case-1").click();
    await expect(page.getByTestId("keep-case")).toBeVisible();
  });
});
