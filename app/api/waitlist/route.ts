import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { EMAIL_LIMIT, IP_LIMIT, MAX_BODY_BYTES, type Limiter, memoryLimiter, parseRequest } from "@/lib/waitlist-guard";

// An access request is an email to the founders' inbox. The site has no
// database of its own (the old Supabase project is paused), so the inbox is
// the record of who asked and when.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const fallback = { ip: memoryLimiter(IP_LIMIT), email: memoryLimiter(EMAIL_LIMIT) };

type LimiterEnv = { WAITLIST_IP_LIMITER?: Limiter; WAITLIST_EMAIL_LIMITER?: Limiter };

const limiters = () => {
  let env: LimiterEnv | undefined;
  try {
    env = getCloudflareContext().env as LimiterEnv;
  } catch {
    // Not on Workers (`next start`, tests): use the in-memory limiters.
  }
  return { ip: env?.WAITLIST_IP_LIMITER ?? fallback.ip, email: env?.WAITLIST_EMAIL_LIMITER ?? fallback.email };
};

const reply = (body: object, status = 200) => NextResponse.json(body, { status });

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return reply({ error: "Request too large" }, 413);
  const parsed = parseRequest(await request.text());
  if (parsed.kind === "too-large") return reply({ error: "Request too large" }, 413);
  if (parsed.kind === "invalid") return reply({ error: "Enter a valid email address" }, 400);

  // Answer a bot as if it worked, so it learns nothing, and send nothing.
  if (parsed.isBot) return reply({ success: true });

  // Cloudflare sets cf-connecting-ip and overwrites any client-sent value.
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { ip: byIp, email: byEmail } = limiters();
  if (!(await byIp.limit({ key: ip })).success || !(await byEmail.limit({ key: parsed.email })).success) {
    return reply({ error: "Too many requests. Wait a minute and try again." }, 429);
  }

  // Tests and local runs without mail credentials set WAITLIST_DRY_RUN=1.
  if (process.env.WAITLIST_DRY_RUN === "1") return reply({ success: true });

  const notificationEmail = process.env.NOTIFICATION_EMAIL;
  if (!resend || !notificationEmail) {
    console.error("Waitlist: RESEND_API_KEY or NOTIFICATION_EMAIL is not set; an access request was not recorded");
    return reply({ error: "Server misconfiguration" }, 500);
  }

  const { email, name } = parsed;
  let failure: string | undefined;
  try {
    // Resend reports most failures in `error` rather than throwing.
    const { error } = await resend.emails.send({
      from: "Aria access requests <onboarding@resend.dev>",
      to: notificationEmail,
      replyTo: email,
      subject: `Access request: ${name ? `${name} <${email}>` : email}`,
      text: [`Email: ${email}`, name ? `Name: ${name}` : null, `When: ${new Date().toISOString()}`]
        .filter(Boolean)
        .join("\n"),
    });
    if (error) failure = error.name;
  } catch (thrown) {
    failure = thrown instanceof Error ? thrown.name : "unknown";
  }
  if (failure) {
    // The error type only: provider messages can echo the address.
    console.error("Waitlist: notification email failed:", failure);
    return reply({ error: "Failed to record request" }, 502);
  }

  return reply({ success: true });
}
