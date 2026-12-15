import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import { deleteTransactionCascade } from "../integrity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = ["income", "expense"];
const CATEGORIES: Record<string, string[]> = {
  income: ["Website plan", "Flat fee", "Hosting", "Other"],
  expense: ["Software", "Domain", "Hosting", "Ads", "Transport", "Other"],
};
const METHODS = ["Interac e-Transfer", "Card", "Stripe", "Cash", "Bank transfer", "Other"];

function clean(body: any, partial = false) {
  const out: Record<string, unknown> = {};
  const err = (m: string) => ({ error: m });

  if (body.type !== undefined || !partial) {
    if (!TYPES.includes(body.type)) return err("Type must be income or expense.");
    out.type = body.type;
  }
  if (body.amount !== undefined || !partial) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0 || amount > 1000000) return err("Enter a valid amount.");
    out.amount = Math.round(amount * 100) / 100;
  }
  if (body.category !== undefined || !partial) {
    const type = (out.type as string) || body.type;
    const allowed = type && CATEGORIES[type] ? CATEGORIES[type] : [...CATEGORIES.income, ...CATEGORIES.expense];
    out.category = allowed.includes(body.category) ? body.category : "Other";
  }
  if (body.description !== undefined || !partial) out.description = String(body.description || "").slice(0, 300);
  if (body.date !== undefined || !partial) {
    const d = String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const parsed = new Date(d + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== d) {
      return err("Enter a valid date.");
    }
    out.date = d;
  }
  if (body.client_name !== undefined) out.client_name = body.client_name ? String(body.client_name).slice(0, 200) : null;
  if (body.lead_id !== undefined) out.lead_id = body.lead_id || null;
  if (body.payment_method !== undefined) out.payment_method = METHODS.includes(body.payment_method) ? body.payment_method : (body.payment_method ? "Other" : null);
  if (body.recurring !== undefined) out.recurring = Boolean(body.recurring);
  if (body.notes !== undefined) out.notes = body.notes ? String(body.notes).slice(0, 2000) : null;
  return { data: out };
}

function summarize(rows: any[]) {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  let incomeMonth = 0, expenseMonth = 0, incomeAll = 0, expenseAll = 0;
  const byMonth: Record<string, { income: number; expense: number }> = {};
  for (const r of rows) {
    const amt = Number(r.amount) || 0;
    const key = String(r.date).slice(0, 7);
    byMonth[key] = byMonth[key] || { income: 0, expense: 0 };
    if (r.type === "income") { incomeAll += amt; byMonth[key].income += amt; if (key === ym) incomeMonth += amt; }
    else { expenseAll += amt; byMonth[key].expense += amt; if (key === ym) expenseMonth += amt; }
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    incomeMonth: round(incomeMonth), expenseMonth: round(expenseMonth),
    netMonth: round(incomeMonth - expenseMonth),
    incomeAll: round(incomeAll), expenseAll: round(expenseAll),
    netAll: round(incomeAll - expenseAll),
    byMonth: Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({ month, income: round(v.income), expense: round(v.expense), net: round(v.income - v.expense) })),
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase
    .from("transactions").select("*").order("date", { ascending: false }).order("created_at", { ascending: false }).limit(1000);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const rows = data ?? [];
  // Annotate rows linked to an invoice so the UI can warn before
  // edit/delete cascades (deleting reverts the paid invoice).
  const { data: linked } = await auth.supabase.from("invoices")
    .select("id,invoice_number,status,total,transaction_id")
    .not("transaction_id", "is", null).limit(5000);
  const byTx = new Map((linked || []).map((i: any) => [i.transaction_id, i]));
  for (const r of rows) {
    const inv = byTx.get(r.id);
    if (inv) r.linked_invoice = { id: inv.id, invoice_number: inv.invoice_number, status: inv.status, total: Number(inv.total) || 0 };
  }
  return NextResponse.json({ ok: true, transactions: rows, summary: summarize(rows) });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const { data: insert, error: bad } = clean(body) as any;
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  const { data, error } = await auth.supabase.from("transactions").insert(insert).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, transaction: data });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  if (!body.id || typeof body.id !== "string") return NextResponse.json({ ok: false, error: "Missing transaction id." }, { status: 400 });
  const { data: existing } = await auth.supabase.from("transactions").select("*").eq("id", body.id).single();
  if (!existing) return NextResponse.json({ ok: false, error: "Transaction not found." }, { status: 404 });
  // Merge first so category is validated against the final type, and a
  // type switch without a category resets to that type's default.
  const merged = { ...existing, ...body };
  if (body.type !== undefined && body.category === undefined && !CATEGORIES[body.type]?.includes(existing.category)) {
    merged.category = CATEGORIES[body.type]?.[0] || "Other";
  }
  const { data: update, error: bad } = clean(merged, true) as any;
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  // Linked to a paid invoice? Amount/method/client edits sync to the
  // invoice so paid total == income. Type flip is blocked: delete the
  // transaction (reverts invoice) or void the invoice instead.
  const { data: linkedInv } = await auth.supabase.from("invoices")
    .select("*").eq("transaction_id", body.id).maybeSingle();
  if (linkedInv?.status === "paid" && update.type && update.type !== "income") {
    return NextResponse.json({ ok: false, error: `This transaction is the payment for paid invoice ${linkedInv.invoice_number} — it can't become an expense. Delete it to revert the invoice, or void the invoice.` }, { status: 400 });
  }
  update.updated_at = new Date().toISOString();
  const { data, error } = await auth.supabase.from("transactions").update(update).eq("id", body.id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  let syncedInvoice = null;
  if (linkedInv?.status === "paid") {
    const amount = Number(data.amount) || 0;
    const gstRate = Number(linkedInv.gst_rate) || 0;
    const subtotal = Math.round((amount / (1 + gstRate / 100)) * 100) / 100;
    const items = Array.isArray(linkedInv.line_items) && linkedInv.line_items.length === 1
      ? [{ ...linkedInv.line_items[0], amount: subtotal }] : linkedInv.line_items;
    const { data: inv2 } = await auth.supabase.from("invoices").update({
      total: amount, subtotal, gst_amount: Math.round((amount - subtotal) * 100) / 100,
      line_items: items,
      payment_method: data.payment_method || linkedInv.payment_method,
      client_name: data.client_name || linkedInv.client_name,
      updated_at: new Date().toISOString(),
    }).eq("id", linkedInv.id).select().single();
    syncedInvoice = inv2;
  }
  return NextResponse.json({ ok: true, transaction: data, syncedInvoice });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = body.id || req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Missing transaction id." }, { status: 400 });
  // Cascade: linked paid invoice reverts to sent/overdue, receipt
  // markers cleared, recurring cycle rolled back. email_log kept.
  const res: any = await deleteTransactionCascade(auth.supabase, id);
  if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: res.status || 500 });
  return NextResponse.json(res);
}
