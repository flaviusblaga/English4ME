import { test, expect } from "@playwright/test";

// A seeded, still-valid session restores straight to the picker; the Worker's
// answer about the account's family is played by a stand-in. All invented.
const WORKER = /workers\.dev/;
const SESSION = {
  accessToken: "test-token",
  expiresAt: Date.now() + 3600_000,
  email: "tata@example.com",
  name: "Tata",
};
const adult = { id: "tata", name: "Tata", emoji: "💼", kind: "adult", profileId: "business-conversational", img: "assets/socatei/tata-sticker.png", emails: ["tata@example.com"] };
const kid = { id: "copil1", name: "Copil Test", emoji: "🦫", kind: "kid", profileId: null, img: "assets/socatei/bobo-sticker.png", emails: ["copil1@example.com"] };
const HOME_ADMIN = { familyName: "Familia Test", members: [adult, kid], superAdmin: true, serverState: true, reportTo: [] };

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };

// Must be called before page.goto(); a later call wins over the one in beforeEach.
function workerAnswers(page, body, status = 200) {
  return page.route(WORKER, (route) =>
    route.request().url().endsWith("/me/family") || route.request().method() === "OPTIONS"
      ? route.fulfill({ status: route.request().method() === "OPTIONS" ? 204 : status, headers: CORS, json: route.request().method() === "OPTIONS" ? undefined : body })
      : route.abort()
  );
}

test.beforeEach(async ({ page }) => {
  await page.route(
    /accounts\.google\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|www\.googleapis\.com/,
    (route) => route.abort()
  );
  await page.addInitScript((session) => {
    try {
      localStorage.setItem("engleza-familie:session", JSON.stringify(session));
    } catch { /* private mode — test will just land on login */ }
  }, SESSION);
  await workerAnswers(page, HOME_ADMIN);
});

test("an invited parent sees their own family, without the admin area", async ({ page }) => {
  await workerAnswers(page, { ...HOME_ADMIN, superAdmin: false, serverState: false });
  await page.goto("/index.html");
  await expect(page.locator("#profile-picker-list")).toContainText("Tata");
  await expect(page.locator("#profile-picker-list")).toContainText("Copil Test");
  await expect(page.locator(".section-card--admin")).toHaveCount(0);
});

test("a child sees only their own tile", async ({ page }) => {
  await workerAnswers(page, { ...HOME_ADMIN, members: [kid], superAdmin: false, reportTo: ["tata@example.com"] });
  await page.goto("/index.html");
  await expect(page.locator(".kid-card")).toHaveCount(1);
  await expect(page.locator(".adult-card, .section-card")).toHaveCount(0);
});

test("an account in no family is told so", async ({ page }) => {
  await workerAnswers(page, { error: "not_enrolled" }, 403);
  await page.goto("/index.html");
  await expect(page.locator(".profile-picker-empty")).toContainText("isn't enrolled");
});

test("a server outage is not reported as 'not enrolled'", async ({ page }) => {
  await page.route(WORKER, (route) => route.abort());
  await page.goto("/index.html");
  await expect(page.locator(".profile-picker-empty")).toContainText("Couldn't load your family");
});

test("after one visit the picker survives a server outage", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator(".section-card--admin")).toBeVisible();
  await page.route(WORKER, (route) => route.abort());
  await page.reload();
  await expect(page.locator(".section-card--admin")).toBeVisible();
});

test("super-admin lands on the section hub and can drill into a group", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/index.html");

  // The seeded account (tata@example.com) is a super-admin, so it lands on
  // the sectioned hub (Adult / Teens / Kids / Admin), NOT the member tiles.
  await expect(page.locator("#screen-profile-picker")).toBeVisible();
  await expect(page.locator(".section-card--adult")).toBeVisible();
  await expect(page.locator(".section-card--kid")).toBeVisible();
  await expect(page.locator(".section-card--admin")).toBeVisible();
  // Members are not shown until a section is opened.
  await expect(page.locator("#profile-picker-list")).not.toContainText("Tata");

  // Drilling into Adult reveals the adult member(s); Back returns to the hub,
  // and Kids reveals the children.
  await page.locator(".section-card--adult").click();
  await expect(page.locator("#profile-picker-list")).toContainText("Tata");
  await page.locator(".section-back").click();
  await expect(page.locator(".section-card--kid")).toBeVisible();
  await page.locator(".section-card--kid").click();
  await expect(page.locator("#profile-picker-list")).toContainText("Copil Test");

  expect(errors, `uncaught page errors:\n${errors.join("\n")}`).toEqual([]);
});

test("does not eagerly load the Did-you-know fact bank at boot", async ({ page }) => {
  const requested = [];
  page.on("request", (req) => requested.push(req.url()));
  await page.goto("/index.html");
  await expect(page.locator("#screen-profile-picker")).toBeVisible();
  // The ~840-line fact bank is lazy-loaded only when "Did you know?" is opened,
  // so it must not be fetched during a normal boot.
  expect(requested.some((u) => u.includes("didyouknow.data.js"))).toBe(false);
});

test("does not eagerly load the Advanced/Expert grammar banks at boot", async ({ page }) => {
  const requested = [];
  page.on("request", (req) => requested.push(req.url()));
  await page.goto("/index.html");
  await expect(page.locator("#screen-profile-picker")).toBeVisible();
  // grammar-extra.js + grammar-extra2.js are ~91 KB of Advanced/Expert/Teen
  // question banks, lazy-loaded (lesson-structure.js ensureGrammarExtras) only
  // when one of those tiers is entered. A Beginner/Intermediate boot — and the
  // picker itself — must never fetch them.
  expect(requested.some((u) => u.includes("grammar-extra.js"))).toBe(false);
  expect(requested.some((u) => u.includes("grammar-extra2.js"))).toBe(false);
});

test("avatar-picker dialog opens, then closes on Escape", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator("#screen-profile-picker")).toBeVisible();

  // Member tiles (and their "change picture" edit badge) live inside a hub
  // section for the super-admin, so open the Adults section first.
  await page.locator(".section-card--adult").click();
  await page.locator(".profile-avatar-edit").first().click();
  await expect(page.locator("#avatar-picker")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator("#avatar-picker")).toBeHidden();
});
