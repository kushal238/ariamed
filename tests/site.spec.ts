import { expect, test } from "@playwright/test";

test.describe("front page", () => {
  test("leads with the claim, then the pile, then access", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The prescription, finally kept.");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(["You've been writing all day.", "Just talk.", "Put the pen down."]);
    await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", /platform\.ariamed\.ai/);
    for (const id of ["visit", "doctors", "patients"]) await expect(page.locator(`#${id}`)).toHaveCount(0);
    // Every same-page link has somewhere to land.
    const hashes = await page.locator('a[href^="/#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href")!.slice(2)));
    expect(hashes.length).toBeGreaterThan(0);
    for (const id of new Set(hashes)) await expect(page.locator(`#${id}`)).toHaveCount(1);
  });

  test("the hero demo plays through to a finished prescription", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("[data-demo-step]");
    await expect(demo).toHaveAttribute("data-demo-complete", "false");
    await expect(demo).toHaveAttribute("data-demo-complete", "true", { timeout: 15_000 });
    await expect(demo.getByText("Ready for you to check")).toBeVisible();
    // and loops: it goes back to the start after the hold
    await expect(demo).toHaveAttribute("data-demo-complete", "false", { timeout: 10_000 });
  });

  test("everything on the demo sheet is said in the consultation", async ({ page }) => {
    await page.goto("/");
    const spoken = (await page.locator("[data-demo-line]").allTextContents()).join(" ");
    const sheet = await page.getByLabel("Prescription drafted by Aria").textContent();
    const pairs: [string, string][] = [
      ["Fever and body ache for 3 days", "Teen din se. Body pain"],
      ["Throat congested, chest clear", "Throat congested, chest clear"],
      ["Viral fever", "Viral fever"],
      ["Paracetamol 650 mg", "Paracetamol six-fifty"],
      ["1-0-1, 5 days, after food", "one-zero-one, five days, after food"],
      ["Fluids, rest", "Fluids lo, rest karo"],
      ["In 5 days if not better", "Five days mein theek na ho toh wapas aana"],
    ];
    for (const [written, said] of pairs) {
      expect(sheet).toContain(written);
      expect(spoken).toContain(said);
    }
    expect(sheet).not.toContain("Sign");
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

  test("scrolling buries the line in sixty slips, then puts them on the phone", async ({ page }) => {
    await page.goto("/");
    const pile = page.locator("[data-pile]");
    await expect(pile).toHaveAttribute("data-pile", "0");
    const scrollTo = (progress: number) =>
      pile.evaluate((el, p) => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + p * (el.clientHeight - window.innerHeight), behavior: "instant" });
      }, progress);
    await scrollTo(0.66);
    await expect(pile.locator('[data-slip="down"]')).toHaveCount(60);
    await scrollTo(0.9);
    await expect(pile.locator('[data-slip="kept"]')).toHaveCount(60);
    // No paper is left on screen and the phone is, at phone size too.
    const leftovers = () => pile.locator("[data-slip]").evaluateAll((slips) => slips.filter((s) => getComputedStyle(s).opacity !== "0").length);
    await expect(pile.locator("[data-phone]")).toBeInViewport({ ratio: 1 });
    await expect.poll(leftovers).toBe(0);
    for (const written of ["Pantoprazole 40 mg tablet", "1-0-0", "5 days", "On an empty stomach"]) await expect(pile.getByText(written, { exact: true })).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await scrollTo(0.9);
    await expect.poll(leftovers).toBe(0);
    await expect(pile.locator("[data-phone]")).toBeInViewport({ ratio: 1 });
    // Without any more scrolling, the prescription is written once and stays
    // while the same instruction goes through all four languages.
    const sheet = pile.locator("[data-sheet]");
    await scrollTo(0);
    await scrollTo(0.9);
    await expect(sheet).toHaveAttribute("data-sheet", "false");
    for (const lang of ["hi", "te", "ta", "kn", "hi"]) {
      await expect(pile.locator('[data-said="true"]')).toHaveAttribute("lang", lang);
      if (lang !== "hi") await expect(sheet).toHaveAttribute("data-sheet", "true");
    }
    await expect(sheet).toHaveAttribute("data-sheet", "true");
    // The words never run into the phone or off the screen.
    for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 1024, height: 700 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(size);
      await scrollTo(0.9);
      const phone = (await pile.locator("[data-phone]").boundingBox())!;
      for (const line of await pile.locator("[data-said]").all()) {
        const box = (await line.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        // A short phone screen crops the phone's lower half, never the dose.
        await expect(pile.getByText("1-0-0", { exact: true })).toBeInViewport({ ratio: 1 });
        if (size.width < 1024) {
          expect(box.y + box.height).toBeLessThanOrEqual(phone.y);
          expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        } else expect(box.x + box.width).toBeLessThanOrEqual(phone.x);
      }
    }
    await scrollTo(0);
    await expect(pile.locator('[data-slip="waiting"]')).toHaveCount(60);
  });

  test("scrolling stops until the prescription is written, each time down from the top", async ({ page }) => {
    await page.goto("/");
    const pile = page.locator("[data-pile]");
    const y = () => page.evaluate(() => window.scrollY);
    await page.mouse.move(600, 400);
    while ((await pile.getAttribute("data-pile")) !== "kept") await page.mouse.wheel(0, 300);
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
    const start = Date.now();
    const stopped = await y();
    while (Date.now() - start < 4000) await page.mouse.wheel(0, 600);
    await expect(pile.locator("[data-sheet]")).toHaveAttribute("data-sheet", "true");
    expect(Math.abs((await y()) - stopped)).toBeLessThan(5);
    await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
    await page.mouse.wheel(0, 600);
    await expect.poll(y).toBeGreaterThan(stopped + 300);
    // Back up a little and down again: no second stop.
    while ((await pile.getAttribute("data-pile")) === "kept") await page.mouse.wheel(0, -300);
    while ((await pile.getAttribute("data-pile")) !== "kept") await page.mouse.wheel(0, 300);
    await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
    // From the top, for the next person being shown it: it stops again.
    while ((await pile.getAttribute("data-pile")) !== "0") await page.mouse.wheel(0, -600);
    while ((await pile.getAttribute("data-pile")) !== "kept") await page.mouse.wheel(0, 300);
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  });

  test("on a laptop the pinned section takes few wheel clicks, and few after the phone", async ({ page }) => {
    const pile = page.locator("[data-pile]");
    await page.goto("/");
    await page.mouse.move(600, 400);
    const pinned = async () => {
      const box = (await pile.boundingBox())!;
      return box.y <= 0 && box.y + box.height >= 720;
    };
    let clicks = 0;
    let afterPhone = 0;
    while (!(await pinned())) await page.mouse.wheel(0, 100);
    while (await pinned()) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(50);
      await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden", { timeout: 6000 });
      clicks++;
      if ((await pile.getAttribute("data-pile")) === "kept") afterPhone++;
    }
    expect(clicks).toBeLessThanOrEqual(22);
    expect(afterPhone).toBeLessThanOrEqual(7);
  });

  test("Request access goes to the form without stopping on the way", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Request access" }).click();
    await expect(page.locator("#access input[type=email]")).toBeInViewport({ timeout: 4000 });
    await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
    // Scrolling through it themselves afterwards still stops.
    const pile = page.locator("[data-pile]");
    await page.mouse.move(600, 400);
    while ((await pile.getAttribute("data-pile")) !== "0") await page.mouse.wheel(0, -600);
    while ((await pile.getAttribute("data-pile")) !== "kept") await page.mouse.wheel(0, 300);
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  });

  test("with reduced motion the pile is still and takes no extra scrolling", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator('[data-slip="down"]')).toHaveCount(60);
    expect((await page.locator("[data-pile]").boundingBox())!.height).toBeLessThan(2400);
    await context.close();
  });

  for (const path of ["/", "/waitlist", "/support"]) {
    test(`${path} does not scroll sideways on a 360px phone`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("access request", () => {
  test("the email box is full height on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    expect((await page.locator("#access input[type=email]").boundingBox())?.height).toBeGreaterThanOrEqual(44);
  });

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

test("no page makes claims the platform doesn't support", async ({ page }) => {
  const claims = [
    /ABHA|ABDM/,
    /eighteen more/i,
    /what you said is what gets prescribed/i,
    /lab reports/i,
    /any doctor, anywhere/i,
    /stays? in India/i,
    /on their phone|patient's phone|to the patient as a PDF/i,
    /for you and the patient/i,
    /in their language/i,
    /reminders?/i,
    /sign and send/i,
    /\d+\s?%/,
  ];
  for (const path of ["/support", "/waitlist", "/"]) {
    await page.goto(path);
    const text = await page.locator("body").innerText();
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    for (const claim of claims) expect(`${description} ${text}`, path).not.toMatch(claim);
  }
  // What the page has to own up to.
  await expect(page.getByText("only tested it on computer-generated voices")).toBeVisible();
  await expect(page.getByText("Hindi, Telugu, Tamil and Kannada", { exact: false })).toBeVisible();
  const preview = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await page.request.get(new URL(preview!).pathname)).headers()["content-type"]).toBe("image/png");
  const keywords = await page.locator('meta[name="keywords"]').getAttribute("content");
  expect(keywords ?? "").not.toMatch(/ABHA|diagnosis|telehealth/i);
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
