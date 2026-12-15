import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import {
  EMAIL_RE, cleanLineItems, totals, createInvoice, today,
  sendInvoiceEmail, sendReceiptEmail, markInvoicePaid, round2, METHODS,
} from "../billing";
import { deleteInvoiceCascade, voidInvoiceCascade } from "../integrity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["draft", "sent", "paid", "overdue", "void"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function effective(inv: any) {
  const overdue = inv.status === "sent" && inv.due_date && String(inv.due_date) < today();
  return { ...inv, effective_status: overdue ? "overdue" : inv.status };
}

function validDate(v: any) {
  if (!DATE_RE.test(String(v || ""))) return false;
  const d = new Date(String(v) + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function cleanFields(body: any) {
  const { items, error } = cleanLineItems(body);
  if (error) return { error };
  if (!items!.length || items!.reduce((s, i) => s + i.amount, 0) <= 0) {
    return { error: "Add at least one line item with an amount greater than $0." };
  }
  const clientName = String(body.client_name || "").trim();
  if (!clientName) return { error: "Client name is required." };
  const email = body.client_email ? String(body.client_email).trim() : null;
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid client email (or leave it blank)." };
  const gst = Number(body.gst_rate ?? 0);
  if (!Number.isFinite(gst) || gst < 0 || gst > 100) return { error: "GST rate must be between 0% and 100%." };
  const issue = body.issue_date ? String(body.issue_date).slice(0, 10) : today();
  if (!validDate(issue)) return { error: "Enter a valid issue date." };
  const due = body.due_date ? String(body.due_date).slice(0, 10) : null;
  if (due && !validDate(due)) return { error: "Enter a valid due date." };
  if (due && due < issue) return { error: "Due date can't be before the issue date." };
  return {
    fields: {
      lead_id: body.lead_id || null,
      recurring_id: body.recurring_id || null,
      client_name: clientName.slice(0, 200),
      client_email: email,
      description: String(body.description || items![0]?.description || "").trim().slice(0, 300),
      line_items: items,
      ...totals(items!, gst),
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

  // Voiding (incl. a PAID invoice) cascades: linked income transaction
  // is deleted and the recurring cycle rolled back, so bookkeeping
  // never keeps income for a void invoice.
  if (body.status === "void" && inv.status !== "void") {
    const res: any = await voidInvoiceCascade(auth.supabase, inv);
    if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
    return NextResponse.json({ ...res, invoice: effective(res.invoice) });
  }

  let update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  // Paid invoices are financial records: amounts/client/line items are locked.
  // Only notes + payment method may be corrected (method syncs to the linked
  // bookkeeping transaction). Void invoices: notes only.
  if (inv.status === "paid" || inv.status === "void") {
    const locked = ["client_name", "client_email", "description", "line_items", "amount",
      "subtotal", "gst_rate", "gst_amount", "total", "issue_date", "due_date",
      "lead_id", "recurring_id", "status"];
    if (locked.some((k) => body[k] !== undefined)) {
      return NextResponse.json({
        ok: false,
        error: inv.status === "paid"
          ? "Paid invoices are locked — only notes and payment method can be edited."
          : "Void invoices are locked — only notes can be edited.",
      }, { status: 400 });
    }
    if (inv.status === "void" && body.payment_method !== undefined) {
      return NextResponse.json({ ok: false, error: "Void invoices are locked — only notes can be edited." }, { status: 400 });
    }
    if (body.notes !== undefined) update.notes = body.notes ? String(body.notes).slice(0, 2000) : null;
    // Corrected paid total: explicit field only (direct total stays
    // locked). Syncs the linked transaction below.
    if (inv.status === "paid" && body.corrected_total !== undefined) {
      const total = round2(Number(body.corrected_total));
      if (!Number.isFinite(total) || total <= 0 || total > 1000000) {
        return NextResponse.json({ ok: false, error: "Enter a corrected total greater than $0." }, { status: 400 });
      }
      const gstRate = Number(inv.gst_rate) || 0;
      const subtotal = round2(total / (1 + gstRate / 100));
      update.total = total; update.subtotal = subtotal;
      update.gst_amount = round2(total - subtotal);
      if (Array.isArray(inv.line_items) && inv.line_items.length === 1) {
        update.line_items = [{ ...inv.line_items[0], amount: subtotal }];
      }
    }
    if (body.payment_method !== undefined) {
      if (!METHODS.includes(body.payment_method)) {
        return NextResponse.json({ ok: false, error: "Choose a valid payment method." }, { status: 400 });
      }
      update.payment_method = body.payment_method;
    }
    if (Object.keys(update).length === 1) {
      return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
    }
  } else {
    // Draft / sent (overdue is just sent past due): full edit.
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status) || body.status === "paid") {
        return NextResponse.json({ ok: false, error: "Use Mark paid to mark an invoice paid (it logs income + sends the receipt)." }, { status: 400 });
      }
      update.status = body.status;
    }
    const editable = ["client_name", "client_email", "description", "line_items", "gst_rate",
      "issue_date", "due_date", "lead_id", "notes"];
    if (editable.some((k) => body[k] !== undefined)) {
      const { fields, error: bad } = cleanFields({ ...inv, ...body }) as any;
      if (bad) return NextResponse.json({ ok: false, error: bad }, { status: 400 });
      // Never let an edit move the invoice to a different recurring plan.
      update = { ...update, ...fields, recurring_id: inv.recurring_id };
    }
    if (Object.keys(update).length === 1) {
      return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
    }
  }

  const { data, error } = await auth.supabase.from("invoices").update(update).eq("id", body.id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  // Keep bookkeeping in step: paid method + corrected total sync to
  // the linked transaction (paid total == income, always).
  if (inv.status === "paid" && inv.transaction_id &&
      (update.payment_method || update.total !== undefined)) {
    const txPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (update.payment_method) txPatch.payment_method = update.payment_method;
    if (update.total !== undefined) { txPatch.amount = update.total; txPatch.type = "income"; }
    await auth.supabase.from("transactions").update(txPatch).eq("id", inv.transaction_id);
  }
  return NextResponse.json({ ok: true, invoice: effective(data) });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = body.id || req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Missing invoice id." }, { status: 400 });
  // Paid invoices CAN be deleted now — cascade removes the linked
  // income transaction and rolls the recurring cycle back, so no
  // orphan income/receipt record remains. email_log history is kept.
  const res: any = await deleteInvoiceCascade(auth.supabase, id);
  if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: res.status || 500 });
  return NextResponse.json(res);
}
