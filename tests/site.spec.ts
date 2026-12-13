import { expect, test } from "@playwright/test";

test.describe("front page", () => {
  test("leads with the claim and links to every section", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The prescription, finally kept.");
    for (const id of ["visit", "doctors", "patients", "access"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
    await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", /platform\.ariamed\.ai/);
    await expect(page.getByText("Data stays in India.")).toBeVisible();
  });

  test("the hero demo plays through to a finished prescription", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("[data-demo-step]");
    await expect(demo).toHaveAttribute("data-demo-complete", "false");
    await expect(demo).toHaveAttribute("data-demo-complete", "true", { timeout: 15_000 });
    await expect(demo.getByText("Ready for your signature")).toBeVisible();
    // and loops: it goes back to the start after the hold
    await expect(demo).toHaveAttribute("data-demo-complete", "false", { timeout: 10_000 });
  });

  test("with reduced motion the prescription is shown finished, without looping", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    const demo = page.locator("[data-demo-step]");
    await expect(demo).toHaveAttribute("data-demo-complete", "true");
    await page.waitForTimeout(1500);
    await expect(demo).toHaveAttribute("data-demo-complete", "true");
    await context.close();
  });

  test("does not scroll sideways on a phone", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await context.close();
  });
});

test.describe("access request", () => {
  test("confirms the address after a successful request", async ({ page }) => {
    await page.goto("/");
    await page.locator("#access input[type=email]").fill("doctor@clinic.in");
    await page.locator("#access button[type=submit]").click();
    await expect(page.locator("#access [role=status]")).toContainText("doctor@clinic.in");
  });

  test("says so when the request fails", async ({ page }) => {
    await page.route("**/api/waitlist", (route) => route.fulfill({ status: 500, body: "{}" }));
    await page.goto("/waitlist");
    await page.locator("input[type=email]").fill("doctor@clinic.in");
    await page.locator("button[type=submit]").click();
    await expect(page.locator("form [role=alert]")).toContainText("didn't go through");
  });

  test("the API rejects bad input and accepts a plain email", async ({ request }) => {
    expect((await request.post("/api/waitlist", { data: { email: "not-an-email" } })).status()).toBe(400);
    expect((await request.post("/api/waitlist", { data: "nope", headers: { "Content-Type": "application/json" } })).status()).toBe(400);
    const ok = await request.post("/api/waitlist", {
      data: { email: "reception@clinic.in", name: "Dr Sharma" },
      headers: { "cf-connecting-ip": "203.0.113.1" },
    });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toEqual({ success: true });
  });

  // Each test below uses its own IP and addresses: they share one server.
  test("the API limits requests per IP", async ({ request }) => {
    const headers = { "cf-connecting-ip": "203.0.113.2" };
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await request.post("/api/waitlist", { data: { email: `ip-${i}@clinic.in` }, headers })).status());
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    const other = await request.post("/api/waitlist", { data: { email: "ip-other@clinic.in" }, headers: { "cf-connecting-ip": "203.0.113.3" } });
    expect(other.status()).toBe(200);
  });

  test("the API limits repeat requests for one address, whatever the IP or case", async ({ request }) => {
    const send = (email: string, ip: string) => request.post("/api/waitlist", { data: { email }, headers: { "cf-connecting-ip": ip } });
    expect((await send("repeat@clinic.in", "203.0.113.4")).status()).toBe(200);
    const again = await send("Repeat@Clinic.in", "203.0.113.5");
    expect(again.status()).toBe(429);
    expect((await again.json()).error).toContain("Wait a minute");
  });

  test("the API rejects oversized bodies and quietly drops honeypot submissions", async ({ request }) => {
    const headers = { "cf-connecting-ip": "203.0.113.6" };
    const big = await request.post("/api/waitlist", { data: { email: "big@clinic.in", name: "x".repeat(3000) }, headers });
    expect(big.status()).toBe(413);
    // A bot gets the same answer as a person and does not use up the address.
    const bot = await request.post("/api/waitlist", { data: { email: "trap@clinic.in", website: "spam" }, headers });
    expect(bot.status()).toBe(200);
    expect(await bot.json()).toEqual({ success: true });
    expect((await request.post("/api/waitlist", { data: { email: "trap@clinic.in" }, headers })).status()).toBe(200);
  });

  test("the form tells the doctor to wait when rate limited", async ({ page }) => {
    await page.route("**/api/waitlist", (route) => route.fulfill({ status: 429, body: "{}" }));
    await page.goto("/waitlist");
    await page.locator("input[type=email]").fill("doctor@clinic.in");
    await page.locator("button[type=submit]").click();
    await expect(page.locator("form [role=alert]")).toContainText("Wait a minute");
  });

  test("the honeypot field is hidden from people", async ({ page }) => {
    await page.goto("/");
    const trap = page.locator("#access input[name=website]");
    await expect(trap).toHaveCount(1);
    await expect(trap).toHaveAttribute("tabindex", "-1");
    const box = await trap.boundingBox();
    expect(box === null || box.x + box.width <= 0).toBe(true);
  });
});

test("pages send security headers and no framework banner", async ({ request }) => {
  const res = await request.get("/");
  const headers = res.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
  expect(headers["strict-transport-security"]).toContain("max-age=31536000");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("the page makes no claims the platform doesn't support", async ({ page }) => {
  await page.goto("/");
  const text = await page.locator("body").innerText();
  for (const claim of [/ABHA|ABDM/, /eighteen more/i, /what you said is what gets prescribed/i, /upload lab reports/i, /any doctor, anywhere/i]) {
    expect(text).not.toMatch(claim);
  }
  await expect(page.getByText("Hindi, Telugu, Tamil and Kannada", { exact: false })).toBeVisible();
  const keywords = await page.locator('meta[name="keywords"]').getAttribute("content");
  expect(keywords ?? "").not.toMatch(/ABHA/);
});

test("the support page gives a contact address and links to the privacy policy", async ({ page }) => {
  const res = await page.goto("/support");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Support");
  await expect(page.getByRole("link", { name: "support@ariamed.ai" })).toHaveAttribute("href", "mailto:support@ariamed.ai");
  await expect(page.getByRole("main").getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy");
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Support" })).toHaveAttribute("href", "/support");
});

test("privacy and 404 pages share the site chrome", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy Policy");
  await expect(page.getByRole("link", { name: "Request access" })).toBeVisible();
  const missing = await page.goto("/nothing-here");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("nothing at this address");
});
