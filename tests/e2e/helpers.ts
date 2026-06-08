import { expect, type Page } from "@playwright/test";

export async function startGame(page: Page) {
  await page.goto("/");
  await page.getByTestId("start-game").click();
  await expect(page.getByText(/Position 1 of 5/i)).toBeVisible();
}

export async function pickCase(page: Page, caseNumber: number) {
  await page.getByTestId(`case-${caseNumber}`).click();
}

export async function keepCase(page: Page) {
  await expect(page.getByTestId("keep-case")).toBeVisible();
  await page.getByTestId("keep-case").click();
}

export async function listenToOffer(page: Page) {
  await expect(page.getByTestId("listen-offer")).toBeVisible();
  await page.getByTestId("listen-offer").click();
}

export async function takeDeal(page: Page) {
  await expect(page.getByTestId("take-deal")).toBeVisible();
  await page.getByTestId("take-deal").click();
}

export async function pickAgain(page: Page) {
  await expect(page.getByTestId("pick-again")).toBeVisible();
  await page.getByTestId("pick-again").click();
}

export async function advanceRound(page: Page) {
  await expect(page.getByTestId("next-round")).toBeVisible();
  await page.getByTestId("next-round").click();
}

export async function playRoundKeep(page: Page, caseNumber: number) {
  await pickCase(page, caseNumber);
  await keepCase(page);
  await advanceRound(page);
}

export async function playRoundDeal(page: Page, caseNumber: number) {
  await pickCase(page, caseNumber);
  await listenToOffer(page);
  await expect(page.getByTestId("take-deal")).toBeVisible();
  await takeDeal(page);
  await advanceRound(page);
}

export async function playRoundRepick(
  page: Page,
  firstCase: number,
  secondCase: number,
) {
  await pickCase(page, firstCase);
  await listenToOffer(page);
  await pickAgain(page);
  await expect(page.getByText(/Last chance/i)).toBeVisible();
  await pickCase(page, secondCase);
  await advanceRound(page);
}

export async function completeGameKeepAll(page: Page) {
  await startGame(page);
  for (let i = 1; i <= 5; i++) {
    await playRoundKeep(page, i);
  }
  await expect(page.getByTestId("squad-results")).toBeVisible({
    timeout: 30_000,
  });
}

export async function assertNoConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (
        !text.includes("hydration") &&
        !text.includes("favicon") &&
        !text.includes("404")
      ) {
        errors.push(text);
      }
    }
  });
  return errors;
}
