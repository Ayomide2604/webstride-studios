import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import {
  EMAIL_RE, cleanLineItems, totals, createInvoice, today,
  sendInvoiceEmail, sendReceiptEmail, markInvoicePaid, round2,
} from "../billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["draft", "sent", "paid", "overdue", "void"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function effective(inv: any) {
  const overdue = inv.status === "sent" && inv.due_date && String(inv.due_date) < today();
  return { ...inv, effective_status: overdue ? "overdue" : inv.status };
}

function cleanFields(body: any) {
  const { items, error } = cleanLineItems(body);
  if (error) return { error };
  const email = body.client_email ? String(body.client_email).trim() : null;
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid client email (or leave it blank)." };
  const issue = DATE_RE.test(body.issue_date || "") ? body.issue_date : today();
  const due = DATE_RE.test(body.due_date || "") ? body.due_date : null;
  return {
    fields: {
      lead_id: body.lead_id || null,
      recurring_id: body.recurring_id || null,
      client_name: String(body.client_name || "").slice(0, 200),
      client_email: email,
      description: String(body.description || items![0]?.description || "").slice(0, 300),
      line_items: items,
      ...totals(items!, body.gst_rate),
      issue_date: issue,
      due_date: due,
      notes: body.notes ? String(body.notes).slice(0, 2000) : null,
    },
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase
    .from("invoices").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const invoices = (data ?? []).map(effective);
  const unpaid = invoices.filter((i: any) => ["sent", "overdue"].includes(i.effective_status));
  const overdue = invoices.filter((i: any) => i.effective_status === "overdue");
  const sum = (rows: any[]) => round2(rows.reduce((s, i) => s + (Number(i.total) || 0), 0));
  return NextResponse.json({
    ok: true, invoices,
    summary: {
      unpaidTotal: sum(unpaid), unpaidCount: unpaid.length,
      overdueTotal: sum(overdue), overdueCount: overdue.length,
      draftCount: invoices.filter((i: any) => i.effective_status === "draft").length,
      paidTotal: sum(invoices.filter((i: any) => i.effective_status === "paid")),
    },
  });
}

// POST = create invoice, or action: send | mark_paid | resend_receipt
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));

  if (body.action) {
    if (!body.id) return NextResponse.json({ ok: false, error: "Missing invoice id." }, { status: 400 });
    const { data: inv, error } = await auth.supabase.from("invoices").select("*").eq("id", body.id).single();
    if (error || !inv) return NextResponse.json({ ok: false, error: "Invoice not found." }, { status: 404 });
    if (body.action === "send") {
      if (inv.status === "paid") return NextResponse.json({ ok: false, error: "Already paid — resend the receipt instead." }, { status: 400 });
      if (inv.status === "void") return NextResponse.json({ ok: false, error: "This invoice is void." }, { status: 400 });
      const res: any = await sendInvoiceEmail(auth.supabase, inv);
      if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: 502 });
      return NextResponse.json({ ok: true, invoice: effective(res.invoice) });
    }
    if (body.action === "mark_paid") {
      const res: any = await markInvoicePaid(auth.supabase, inv, body.payment_method);
      if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
      return NextResponse.json({ ...res, invoice: effective(res.invoice) });
    }
    if (body.action === "resend_receipt") {
      if (inv.status !== "paid") return NextResponse.json({ ok: false, error: "Only paid invoices have receipts." }, { status: 400 });
      const res: any = await sendReceiptEmail(auth.supabase, inv);
      if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: 502 });
      return NextResponse.json({ ok: true, invoice: effective(res.invoice) });
    }
    return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400 });
  }

  const { fields, error: bad } = cleanFields(body) as any;
  if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
  const res: any = await createInvoice(auth.supabase, { ...fields, status: "draft" });
  if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  return NextResponse.json({ ok: true, invoice: effective(res.invoice) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ ok: false, error: "Missing invoice id." }, { status: 400 });
  const { data: inv } = await auth.supabase.from("invoices").select("*").eq("id", body.id).single();
  if (!inv) return NextResponse.json({ ok: false, error: "Invoice not found." }, { status: 404 });
  if (inv.status === "paid") return NextResponse.json({ ok: false, error: "Paid invoices can't be edited." }, { status: 400 });

  let update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status) || body.status === "paid") {
      return NextResponse.json({ ok: false, error: "Use Mark paid to mark an invoice paid (it logs income + sends the receipt)." }, { status: 400 });
    }
    update.status = body.status;
  } else {
    const { fields, error: bad } = cleanFields({ ...inv, ...body }) as any;
    if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
    update = { ...update, ...fields };
  }
  const { data, error } = await auth.supabase.from("invoices").update(update).eq("id", body.id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, invoice: effective(data) });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = body.id || req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Missing invoice id." }, { status: 400 });
  const { data: inv } = await auth.supabase.from("invoices").select("status").eq("id", id).single();
  if (inv?.status === "paid") {
    return NextResponse.json({ ok: false, error: "Paid invoices are kept for your records — they can't be deleted." }, { status: 400 });
  }
  const { error } = await auth.supabase.from("invoices").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
