import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripeMode, verifyStripeWebhook } from "../../stripeServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Stripe webhook: keeps recurring_payments.status in sync when a
// subscription is paused/resumed/cancelled in Stripe (dashboard or API).
// Configure in Stripe (SANDBOX/test mode first):
//   endpoint https://www.webstridestudios.ca/api/stripe/webhook
//   events: customer.subscription.updated, customer.subscription.deleted,
//           customer.subscription.paused, customer.subscription.resumed
//   signing secret -> Vercel env STRIPE_WEBHOOK_SECRET (whsec_...)
// Never mix modes: events whose livemode doesn't match STRIPE_SECRET_KEY
// (sk_test_ = sandbox) are ignored.
const HANDLED = new Set([
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

function localStatus(eventType: string, sub: any): "active" | "paused" | "cancelled" {
  if (eventType === "customer.subscription.deleted" || sub?.status === "canceled") return "cancelled";
  if (eventType === "customer.subscription.paused" || sub?.status === "paused" || sub?.pause_collection) return "paused";
  return "active";
}

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET || "";
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Webhook secret not configured." }, { status: 503 });
  }
  const rawBody = await req.text();
  const verified: any = verifyStripeWebhook(rawBody, req.headers.get("stripe-signature"), secret);
  if (verified.error) return NextResponse.json({ ok: false, error: verified.error }, { status: 400 });

  let event: any;
  try { event = JSON.parse(rawBody); } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  // Mode guard: sandbox key only accepts test events, live key only live.
  const mode = stripeMode();
  if (mode === "sandbox" && event.livemode) {
    return NextResponse.json({ ok: true, ignored: "live event received in sandbox mode" });
  }
  if (mode === "live" && !event.livemode) {
    return NextResponse.json({ ok: true, ignored: "test event received in live mode" });
  }
  if (!HANDLED.has(event.type)) {
    return NextResponse.json({ ok: true, ignored: event.type });
  }

  const sub = event.data?.object || {};
  if (!sub.id) return NextResponse.json({ ok: true, ignored: "no subscription id" });

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false, error: "Server not configured." }, { status: 500 });
  }
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

  const status = localStatus(event.type, sub);
  const update: Record<string, unknown> = {
    status,
    active: status === "active",
    updated_at: new Date().toISOString(),
  };
  if (typeof sub.customer === "string" && sub.customer) update.stripe_customer_id = sub.customer;

  let { data, error } = await supabase
    .from("recurring_payments").update(update)
    .eq("stripe_subscription_id", sub.id).select("id");
  if (error && /status|stripe_customer_id/.test(error.message)) {
    // recurring-stripe.sql not run yet: sync the legacy active flag only.
    const retry = await supabase.from("recurring_payments")
      .update({ active: status === "active", updated_at: update.updated_at })
      .eq("stripe_subscription_id", sub.id).select("id");
    data = retry.data; error = retry.error;
  }
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({
    ok: true, status, matched: data?.length || 0,
    ...(data?.length ? {} : { ignored: "no local recurring payment linked to this subscription" }),
  });
}
