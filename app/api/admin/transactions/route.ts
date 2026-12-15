import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";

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
    const d = String(body.date || new Date().toISOString().slice(0, 10));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return err("Invalid date.");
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
  const { data: update, error: bad } = clean(body, true) as any;
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  update.updated_at = new Date().toISOString();
  const { data, error } = await auth.supabase.from("transactions").update(update).eq("id", body.id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, transaction: data });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = body.id || req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Missing transaction id." }, { status: 400 });
  const { error } = await auth.supabase.from("transactions").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
