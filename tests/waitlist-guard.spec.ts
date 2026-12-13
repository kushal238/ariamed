import { expect, test } from "@playwright/test";
import { EMAIL_LIMIT, IP_LIMIT, MAX_BODY_BYTES, memoryLimiter, parseRequest } from "../src/lib/waitlist-guard";

// Pure logic: no browser or server needed.
test.describe("memoryLimiter", () => {
  test("allows `limit` calls per key per window, then refuses until the window passes", async () => {
    let now = 0;
    const limiter = memoryLimiter({ limit: 2, windowMs: 1000 }, () => now);
    const ok = async (key: string) => (await limiter.limit({ key })).success;
    expect([await ok("a"), await ok("a"), await ok("a")]).toEqual([true, true, false]);
    expect(await ok("b")).toBe(true); // keys are independent
    now = 999;
    expect(await ok("a")).toBe(false);
    now = 1000;
    expect(await ok("a")).toBe(true);
  });

  test("refused calls do not extend the wait", async () => {
    let now = 0;
    const limiter = memoryLimiter({ limit: 1, windowMs: 1000 }, () => now);
    await limiter.limit({ key: "a" });
    for (now = 100; now < 1000; now += 100) expect((await limiter.limit({ key: "a" })).success).toBe(false);
    now = 1000;
    expect((await limiter.limit({ key: "a" })).success).toBe(true);
  });

  test("production limits match the wrangler bindings (5 per IP, 1 per address, per minute)", () => {
    expect(IP_LIMIT).toEqual({ limit: 5, windowMs: 60_000 });
    expect(EMAIL_LIMIT).toEqual({ limit: 1, windowMs: 60_000 });
  });
});

test.describe("parseRequest", () => {
  const body = (value: object) => JSON.stringify(value);

  test("accepts an email, lower-cases it, and keeps a clean name", () => {
    expect(parseRequest(body({ email: " Dr.Rao@Clinic.IN ", name: "  Dr\nRao\u0007 " }))).toEqual({
      kind: "ok",
      email: "dr.rao@clinic.in",
      name: "Dr Rao",
      isBot: false,
    });
  });

  test("flags a filled honeypot as a bot, and ignores a blank one", () => {
    expect(parseRequest(body({ email: "a@b.in", website: "http://spam" }))).toMatchObject({ kind: "ok", isBot: true });
    expect(parseRequest(body({ email: "a@b.in", website: "  " }))).toMatchObject({ kind: "ok", isBot: false });
  });

  test("rejects bad input", () => {
    for (const input of ["", "nope", "[]", body({}), body({ email: "x" }), body({ email: `${"a".repeat(250)}@b.in` }), body({ email: "a@b.in", name: "n".repeat(101) })]) {
      expect(parseRequest(input), input.slice(0, 40)).toEqual({ kind: "invalid" });
    }
  });

  test("rejects bodies over the byte limit, counting bytes rather than characters", () => {
    expect(parseRequest("x".repeat(MAX_BODY_BYTES + 1))).toEqual({ kind: "too-large" });
    // 700 three-byte characters: under the limit in characters, over it in bytes.
    expect(parseRequest(body({ email: "a@b.in", name: "अ".repeat(700) }))).toEqual({ kind: "too-large" });
  });
});
