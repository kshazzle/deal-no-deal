import { test, expect } from "@playwright/test";

test.describe("API edge cases", () => {
  test("football-assets returns bundled photos for known player", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/football-assets?name=Declan%20Rice&club=Arsenal",
    );
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.photoUrl).toMatch(/^https:\/\//);
  });

  test("football-assets rejects missing name", async ({ request }) => {
    const res = await request.get("/api/football-assets?club=Arsenal");
    expect(res.status()).toBe(400);
  });

  test("football-assets batch POST", async ({ request }) => {
    const res = await request.post("/api/football-assets", {
      data: {
        players: [
          { name: "Raphinha", club: "Barcelona" },
          { name: "Erling Haaland", club: "Man City" },
        ],
      },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Object.keys(body).length).toBeGreaterThan(0);
  });

  test("football-assets batch rejects empty body", async ({ request }) => {
    const res = await request.post("/api/football-assets", {
      data: { players: [] },
    });
    expect(res.status()).toBe(400);
  });
});
