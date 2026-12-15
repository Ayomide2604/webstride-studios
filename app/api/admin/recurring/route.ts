import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import {
  EMAIL_RE, totals, createInvoice, today, markInvoicePaid, round2,
} from "../billing";
import {
  stripeMode, stripeModeLabel, stripePauseSubscription, stripeResumeSubscription,
} from "../../stripeServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const STATUSES = ["active", "paused", "cancelled"];

function statusOf(rec: any): string {
  if (STATUSES.includes(rec.status)) return rec.status;
  return rec.active ? "active" : "paused";
}

function effective(rec: any) {
  const status = statusOf(rec);
  return {
    ...rec, status, active: status === "active",
    stripe_linked: Boolean(rec.stripe_subscription_id),
    overdue: Boolean(status === "active" && rec.next_due_date && String(rec.next_due_date) < today()),
  };
}

function stripeInfo(rec?: any) {
  const mode = stripeMode();
  return {
    mode, label: stripeModeLabel(mode),
    configured: mode === "sandbox" || mode === "live",
    linked: Boolean(rec?.stripe_subscription_id),
  };
}

// If supabase/recurring-stripe.sql hasn't run, retry without the new columns.
async function writeRecurring(supabase: any, run: (payload: any) => PromiseLike<any>, payload: any) {
  let res = await run(payload);
  if (res.error && /stripe_|status/.test(res.error.message || "")) {
    const { stripe_subscription_id, stripe_customer_id, status, ...rest } = payload;
    res = await run(rest);
    if (!res.error) res = { ...res, warning: "Run supabase/recurring-stripe.sql to enable Stripe sync fields." };
  }
  return res;
}

function validDate(v: any) {
  if (!DATE_RE.test(String(v || ""))) return false;
  const d = new Date(String(v) + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function cleanFields(body: any) {
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) return { error: "Enter a monthly amount greater than $0." };
  const clientName = String(body.client_name || "").trim();
  if (!clientName) return { error: "Client name is required." };
  const description = String(body.description || "").trim();
  if (!description) return { error: "Description is required." };
  const email = body.client_email ? String(body.client_email).trim() : null;
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid client email (or leave it blank)." };
  const gst = Number(body.gst_rate ?? 0);
  if (!Number.isFinite(gst) || gst < 0 || gst > 100) return { error: "GST rate must be between 0% and 100%." };
  if (!validDate(body.next_due_date)) return { error: "Enter a valid next due date." };
  if (body.lead_id !== undefined && body.lead_id !== null && typeof body.lead_id !== "string") return { error: "Invalid lead." };
  const subId = body.stripe_subscription_id ? String(body.stripe_subscription_id).trim() : null;
  if (subId && !/^sub_[A-Za-z0-9]+$/.test(subId)) return { error: "Stripe subscription id should look like sub_… (or leave it blank)." };
  const cusId = body.stripe_customer_id ? String(body.stripe_customer_id).trim() : null;
  if (cusId && !/^cus_[A-Za-z0-9]+$/.test(cusId)) return { error: "Stripe customer id should look like cus_… (or leave it blank)." };
  const status = body.status !== undefined ? body.status
    : body.active === undefined ? "active" : body.active ? "active" : "paused";
  if (!STATUSES.includes(status)) return { error: "Status must be active, paused or cancelled." };
  return {
    fields: {
      lead_id: body.lead_id || null,
      client_name: clientName.slice(0, 200),
      client_email: email,
      description: description.slice(0, 300),
      amount: round2(amount),
      gst_rate: round2(gst),
      interval: "monthly",
      next_due_date: body.next_due_date,
      active: status === "active",
      status,
      stripe_subscription_id: subId,
      stripe_customer_id: cusId,
      notes: body.notes ? String(body.notes).slice(0, 2000) : null,
    },
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase
    .from("recurring_payments").select("*")
    .order("active", { ascending: false }).order("next_due_date", { ascending: true }).limit(500);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const recurring = (data ?? []).map(effective);
  const active = recurring.filter((r: any) => r.status === "active");
  const monthlyTotal = round2(active.reduce((s: number, r: any) =>
    s + totals([{ amount: Number(r.amount) || 0 }], r.gst_rate).total, 0));
  return NextResponse.json({
    ok: true, recurring,
    summary: {
      activeCount: active.length, monthlyTotal,
      overdueCount: active.filter((r: any) => r.overdue).length,
      pausedCount: recurring.filter((r: any) => r.status === "paused").length,
      cancelledCount: recurring.filter((r: any) => r.status === "cancelled").length,
    },
    stripe: stripeInfo(),
  });
}

// POST = create recurring payment, or action: mark_paid
// mark_paid: creates this cycle's invoice, marks it paid (income logged +
// receipt auto-sent to the client), and rolls next_due_date +1 month.
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));

  if (body.action === "mark_paid") {
    if (!body.id) return NextResponse.json({ ok: false, error: "Missing recurring payment id." }, { status: 400 });
    const { data: rec, error } = await auth.supabase
      .from("recurring_payments").select("*").eq("id", body.id).single();
    if (error || !rec) return NextResponse.json({ ok: false, error: "Recurring payment not found." }, { status: 404 });
    if (statusOf(rec) !== "active") return NextResponse.json({ ok: false, error: `This recurring payment is ${statusOf(rec)}.` }, { status: 400 });

    const items = [{ description: rec.description || "Website plan", amount: Number(rec.amount) || 0 }];
    const created: any = await createInvoice(auth.supabase, {
      lead_id: rec.lead_id, recurring_id: rec.id,
      client_name: rec.client_name, client_email: rec.client_email,
      description: rec.description, line_items: items,
      ...totals(items, rec.gst_rate),
      status: "sent", issue_date: today(), due_date: rec.next_due_date,
      notes: rec.notes,
    });
    if (created.error) return NextResponse.json({ ok: false, error: created.error }, { status: 500 });

    const res: any = await markInvoicePaid(auth.supabase, created.invoice, body.payment_method);
    if (res.error) return NextResponse.json({ ok: false, error: res.error, invoice: created.invoice }, { status: 400 });

    const { data: updated } = await auth.supabase
      .from("recurring_payments").select("*").eq("id", rec.id).single();
    return NextResponse.json({
      ok: true, invoice: res.invoice, recurring: updated ? effective(updated) : null,
      receiptSent: res.receiptSent, receiptError: res.receiptError,
    });
  }

  const { fields, error: bad } = cleanFields(body) as any;
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  const { data, error, warning } = await writeRecurring(auth.supabase,
    (payload) => auth.supabase.from("recurring_payments").insert(payload).select().single(), fields);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, recurring: effective(data), stripe: stripeInfo(data), warning });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ ok: false, error: "Missing recurring payment id." }, { status: 400 });
  const { data: rec } = await auth.supabase.from("recurring_payments").select("*").eq("id", body.id).single();
  if (!rec) return NextResponse.json({ ok: false, error: "Recurring payment not found." }, { status: 404 });

  // Pause / resume (explicit action, or legacy {active: bool} toggle).
  // With a Stripe subscription linked + secret key configured, this calls
  // Stripe server-side (sandbox sk_test_ while testing). Otherwise it
  // pauses locally only and says so clearly.
  const action = body.action === "pause" || body.action === "resume" ? body.action
    : body.active !== undefined && Object.keys(body).length <= 2 ? (body.active ? "resume" : "pause")
    : null;
  if (action) {
    const current = statusOf(rec);
    if (current === "cancelled") {
      return NextResponse.json({ ok: false, error: "This recurring payment is cancelled — create a new one to restart it." }, { status: 400 });
    }
    const target = action === "pause" ? "paused" : "active";
    const info = stripeInfo(rec);
    let stripeNote: string;
    let customerId = rec.stripe_customer_id || null;

    if (info.linked && info.configured) {
      const res: any = action === "pause"
        ? await stripePauseSubscription(rec.stripe_subscription_id)
        : await stripeResumeSubscription(rec.stripe_subscription_id);
      if (res.error) {
        // Local status unchanged so dashboard and Stripe never disagree silently.
        return NextResponse.json({
          ok: false,
          error: `Stripe (${info.label}) ${action} failed: ${res.error} Local status unchanged.`,
          stripe: info,
        }, { status: 502 });
      }
      if (typeof res.data?.customer === "string") customerId = res.data.customer;
      stripeNote = info.mode === "sandbox"
        ? `🧪 Sandbox: Stripe test subscription ${action === "pause" ? "paused (collection voided)" : "resumed"}. No real money moves in test mode.`
        : `Stripe subscription ${action === "pause" ? "paused" : "resumed"}.`;
    } else if (info.linked && !info.configured) {
      stripeNote = info.mode === "invalid"
        ? "Not linked to Stripe yet — STRIPE_SECRET_KEY is not a recognised sk_test_/sk_live_ key, so this was paused/resumed locally only."
        : "Not linked to Stripe yet — add STRIPE_SECRET_KEY (sk_test_… for sandbox) in Vercel to sync. Paused/resumed locally only.";
    } else {
      stripeNote = "Not linked to Stripe yet — no subscription id on this payment, so this was paused/resumed locally only. Link a (test) sub_… id via ✏️ Edit to sync.";
    }

    const update = {
      status: target, active: target === "active",
      stripe_customer_id: customerId,
      updated_at: new Date().toISOString(),
    };
    const { data, error, warning } = await writeRecurring(auth.supabase,
      (payload) => auth.supabase.from("recurring_payments").update(payload).eq("id", body.id).select().single(),
      update);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({
      ok: true, recurring: effective(data),
      stripe: { ...stripeInfo(data), synced: Boolean(info.linked && info.configured), note: stripeNote },
      warning,
    });
  }

  const { fields, error: bad } = cleanFields({ ...rec, ...body }) as any;
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  const update = { ...fields, updated_at: new Date().toISOString() };
  const { data, error, warning } = await writeRecurring(auth.supabase,
    (payload) => auth.supabase.from("recurring_payments").update(payload).eq("id", body.id).select().single(),
    update);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, recurring: effective(data), stripe: stripeInfo(data), warning });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = body.id || req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Missing recurring payment id." }, { status: 400 });
  // Keep past invoices/transactions; just unlink them (FK does this
  // too, explicit here so the count can be reported).
  const { data: unlinked } = await auth.supabase.from("invoices")
    .update({ recurring_id: null, updated_at: new Date().toISOString() })
    .eq("recurring_id", id).select("id");
  const { error } = await auth.supabase.from("recurring_payments").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, unlinkedInvoices: unlinked?.length || 0 });
}
