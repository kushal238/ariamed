import { z } from "zod";

// Abuse limits for POST /api/waitlist. In production the Workers rate-limit
// bindings in wrangler.jsonc count across isolates and must use the same
// numbers; memoryLimiter stands in under `next start` and in tests.
export const MAX_BODY_BYTES = 2048;
export const IP_LIMIT = { limit: 5, windowMs: 60_000 };
export const EMAIL_LIMIT = { limit: 1, windowMs: 60_000 };

// The shape of a Workers rate-limit binding.
export type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

export function memoryLimiter({ limit, windowMs }: { limit: number; windowMs: number }, now = Date.now): Limiter {
  const hits = new Map<string, number[]>();
  return {
    async limit({ key }) {
      const t = now();
      // Bounded memory: forgetting everyone at once only loosens the limit briefly.
      if (hits.size > 10_000) hits.clear();
      const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);
      const success = recent.length < limit;
      if (success) recent.push(t);
      hits.set(key, recent);
      return { success };
    },
  };
}

// Control characters would end up in the notification's subject line.
const plainText = (max: number) =>
  z
    .string()
    .max(max)
    // eslint-disable-next-line no-control-regex -- matching control characters is the point
    .transform((value) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim());

export const requestSchema = z.object({
  email: z.string().trim().max(254).email(),
  name: plainText(100).optional(),
  // Honeypot: hidden from people, so anything in it came from a bot.
  website: z.string().max(200).optional(),
});

export type ParsedRequest =
  | { kind: "ok"; email: string; name?: string; isBot: boolean }
  | { kind: "too-large" }
  | { kind: "invalid" };

export function parseRequest(body: string): ParsedRequest {
  if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) return { kind: "too-large" };
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return { kind: "invalid" };
  }
  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) return { kind: "invalid" };
  const { email, name, website } = parsed.data;
  return { kind: "ok", email: email.toLowerCase(), name: name || undefined, isBot: Boolean(website?.trim()) };
}
