import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import {
  EMAIL_RE, totals, createInvoice, today, markInvoicePaid, round2,
} from "../billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function effective(rec: any) {
  return { ...rec, overdue: Boolean(rec.active && rec.next_due_date && String(rec.next_due_date) < today()) };
}

function cleanFields(body: any) {
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < 0 || amount > 1000000) return { error: "Enter a valid amount." };
  const email = body.client_email ? String(body.client_email).trim() : null;
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid client email (or leave it blank)." };
  const gst = Number(body.gst_rate ?? 0);
  return {
    fields: {
      lead_id: body.lead_id || null,
      client_name: String(body.client_name || "").slice(0, 200),
      client_email: email,
      description: String(body.description || "Website plan").slice(0, 300),
      amount: round2(amount),
      gst_rate: Number.isFinite(gst) && gst >= 0 && gst <= 100 ? round2(gst) : 0,
      interval: "monthly",
      next_due_date: DATE_RE.test(body.next_due_date || "") ? body.next_due_date : today(),
      active: body.active === undefined ? true : Boolean(body.active),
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
  const active = recurring.filter((r: any) => r.active);
  const monthlyTotal = round2(active.reduce((s: number, r: any) =>
    s + totals([{ amount: Number(r.amount) || 0 }], r.gst_rate).total, 0));
  return NextResponse.json({
    ok: true, recurring,
    summary: {
      activeCount: active.length, monthlyTotal,
      overdueCount: active.filter((r: any) => r.overdue).length,
    },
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
    if (!rec.active) return NextResponse.json({ ok: false, error: "This recurring payment is paused." }, { status: 400 });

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
  const { data, error } = await auth.supabase.from("recurring_payments").insert(fields).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, recurring: effective(data) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ ok: false, error: "Missing recurring payment id." }, { status: 400 });
  const { data: rec } = await auth.supabase.from("recurring_payments").select("*").eq("id", body.id).single();
  if (!rec) return NextResponse.json({ ok: false, error: "Recurring payment not found." }, { status: 404 });
  let update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.active !== undefined && Object.keys(body).length <= 2) {
    update.active = Boolean(body.active);
  } else {
    const { fields, error: bad } = cleanFields({ ...rec, ...body }) as any;
    if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
    update = { ...update, ...fields };
  }
  const { data, error } = await auth.supabase
    .from("recurring_payments").update(update).eq("id", body.id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, recurring: effective(data) });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = body.id || req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Missing recurring payment id." }, { status: 400 });
  const { error } = await auth.supabase.from("recurring_payments").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
