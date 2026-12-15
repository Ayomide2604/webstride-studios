import crypto from "crypto";

// Server-only Stripe helpers (never import from client components).
// SANDBOX FIRST: use sk_test_... + the test-mode webhook secret (whsec_...)
// while testing. Never mix modes: a test secret key must only ever touch
// test subscriptions, and the webhook rejects events whose livemode does
// not match the configured secret key. Live mode is not verified yet —
// switching later means replacing BOTH keys and all sub_/cus_ ids together.

export type StripeMode = "sandbox" | "live" | "not_configured" | "invalid";

export function stripeMode(): StripeMode {
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (!key) return "not_configured";
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "sandbox";
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live";
  return "invalid";
}

export function stripeModeLabel(mode: StripeMode): string {
  return mode === "sandbox" ? "🧪 Stripe Sandbox (test mode)"
    : mode === "live" ? "Stripe Live"
    : mode === "invalid" ? "Stripe key not recognised"
    : "Stripe not configured";
}

async function stripePost(path: string, params: Record<string, string>) {
  const key = process.env.STRIPE_SECRET_KEY || "";
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params).toString(),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { error: data?.error?.message || `Stripe request failed (${res.status}).` };
  }
  return { data };
}

// Pause payment collection on a subscription (invoices generated while
// paused are voided). Resume clears pause_collection.
export async function stripePauseSubscription(subscriptionId: string) {
  return stripePost(`/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    "pause_collection[behavior]": "void",
  });
}

export async function stripeResumeSubscription(subscriptionId: string) {
  return stripePost(`/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    pause_collection: "",
  });
}

// Verify a Stripe webhook signature (t=...,v1=...) against the raw body.
export function verifyStripeWebhook(rawBody: string, signatureHeader: string | null, secret: string) {
  if (!signatureHeader) return { error: "Missing Stripe signature." };
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    })
  );
  const timestamp = Number(parts.t);
  if (!timestamp || !parts.v1) return { error: "Malformed Stripe signature." };
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return { error: "Stripe signature timestamp too old." };
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { error: "Invalid Stripe signature." };
  }
  return { ok: true as const };
}
