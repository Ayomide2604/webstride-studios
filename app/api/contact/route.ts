import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

// Contact-form backend: stores the lead in Supabase and emails an alert
// via Resend. All keys are server-only env vars (never NEXT_PUBLIC_*).
// Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY
// Optional: CONTACT_EMAIL — server-side lead-alert recipient
//           (defaults to webstridestudios@gmail.com; not shown publicly.
//           Public contact email on the site is info@webstridestudios.ca),
//           RESEND_FROM (defaults to Resend's onboarding sender —
//           replace with a verified-domain sender, e.g.
//           "Webstride Studios <info@webstridestudios.ca>", once the
//           domain is verified in Resend).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Simple in-memory rate limit: max 5 submissions per IP per 10 minutes.
// Note: this resets on cold starts / across serverless instances, so it
// is a basic spam brake, not a hard guarantee. For stronger protection
// later, use Upstash Redis rate limiting or a CAPTCHA (e.g. Turnstile).
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real visitors never fill this hidden field. Pretend success.
  if (clean(body.hp) || clean(body.website)) {
    return NextResponse.json({ ok: true });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many submissions. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const name = clean(body.name, 120);
  const business = clean(body.business, 160);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 40);
  const type = clean(body.type ?? body.businessType, 80);
  const plan = clean(body.plan, 120);
  const message = clean(body.message, 4000);
  const extras = Array.isArray(body.extras)
    ? body.extras.map((e) => clean(e, 80)).filter(Boolean).slice(0, 20)
    : [];
  const estimateRaw = Number(body.estimate);
  const estimate = Number.isFinite(estimateRaw) && estimateRaw >= 0 ? estimateRaw : null;

  if (!name || !business || !email || !EMAIL_RE.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please add your name, business name, and a valid email address." },
      { status: 400 }
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  const contactEmail = process.env.CONTACT_EMAIL || "webstridestudios@gmail.com";
  // TODO: replace with a verified-domain sender once the domain is
  // verified in Resend, e.g. "Webstride Studios <info@webstridestudios.ca>".
  // Until then Resend's onboarding sender only delivers to the Resend
  // account owner's email address.
  const from = process.env.RESEND_FROM || "Webstride Studios <onboarding@resend.dev>";

  if (!supabaseUrl || !serviceRoleKey || !resendKey) {
    console.error("Contact form env vars missing (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / RESEND_API_KEY).");
    return NextResponse.json(
      { ok: false, error: "Something went wrong sending your details." },
      { status: 500 }
    );
  }

  // 1) Store the lead in Supabase (service role bypasses RLS; the table
  //    has RLS enabled with no public policies, so only this server
  //    route can read/write it).
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  const { error: dbError } = await supabase.from("leads").insert({
    name,
    business,
    email,
    phone: phone || null,
    plan: plan || null,
    extras,
    estimate,
    message: [type ? `Business type: ${type}` : "", message].filter(Boolean).join("\n\n") || null,
    status: "new",
  });
  if (dbError) {
    console.error("Supabase insert failed:", dbError.message);
    return NextResponse.json(
      { ok: false, error: "Something went wrong sending your details." },
      { status: 500 }
    );
  }

  // 2) Email alert to Webstride + auto-reply to the client. Email
  //    failures don't fail the request — the lead is already saved.
  const resend = new Resend(resendKey);
  const estimateLine =
    estimate !== null ? `$${estimate}${plan.includes("/month") ? "/month" : ""}` : "Not specified";
  const details = [
    `Name: ${name}`,
    `Business: ${business}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : "",
    type ? `Business type: ${type}` : "",
    plan ? `Plan: ${plan}` : "",
    extras.length ? `Extras: ${extras.join(", ")}` : "",
    `Estimate: ${estimateLine}`,
    message ? `\nWhat they need:\n${message}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await resend.emails.send({
      from,
      to: contactEmail,
      replyTo: email,
      subject: `New website lead — ${business}`,
      text: `New lead from the Webstride Studios website:\n\n${details}\n\nSaved in Supabase (leads table, status: new).`,
    });
  } catch (err) {
    console.error("Resend alert email failed:", err);
  }

  try {
    await resend.emails.send({
      from,
      to: email,
      subject: "Thanks for contacting Webstride Studios",
      text:
        `Hi ${name},\n\nThanks for reaching out about a website for ${business}. ` +
        `We've received your enquiry${plan ? ` (${plan})` : ""} and will reply with next steps and a quote shortly.\n\n` +
        `If anything is urgent, reply to this email or call 437-685-5676.\n\n— Webstride Studios, Edmonton`,
    });
  } catch (err) {
    console.error("Resend auto-reply failed:", err);
  }

  return NextResponse.json({ ok: true });
}
