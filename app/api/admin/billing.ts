import { Resend } from "resend";
import { render } from "@react-email/render";
import InvoiceEmail from "../../emails/InvoiceEmail";
import ReceiptEmail from "../../emails/ReceiptEmail";
import type { BillingData } from "../../emails/BillingShell";

// Shared server logic for invoices + recurring payments.
// Manual payment confirmation only (no Stripe yet): Ayomide marks paid,
// we log income + auto-send the branded receipt.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const METHODS = ["Interac e-Transfer", "Card", "Stripe", "Cash", "Bank transfer", "Other"];
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const today = () => new Date().toISOString().slice(0, 10);

export function addOneMonth(dateStr: string): string {
  const d = new Date(String(dateStr).slice(0, 10) + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.toISOString().slice(0, 10);
}

export function cleanLineItems(body: any): { items?: { description: string; amount: number }[]; error?: string } {
  let raw = Array.isArray(body.line_items) ? body.line_items : null;
  if (!raw || !raw.length) {
    const amount = Number(body.amount ?? body.subtotal);
    if (!Number.isFinite(amount) || amount < 0) return { error: "Enter a valid amount." };
    raw = [{ description: String(body.description || "Website services").slice(0, 300), amount }];
  }
  const items: { description: string; amount: number }[] = raw.slice(0, 20).map((i: any) => ({
    description: String(i?.description || "").slice(0, 300) || "Item",
    amount: round2(Number(i?.amount)),
  }));
  if (items.some((i) => !Number.isFinite(i.amount) || i.amount < 0 || i.amount > 1000000)) {
    return { error: "Every line item needs a valid amount." };
  }
  return { items };
}

export function totals(items: { amount: number }[], gstRateRaw: any) {
  const gstRate = Number(gstRateRaw ?? 0);
  const rate = Number.isFinite(gstRate) && gstRate >= 0 && gstRate <= 100 ? round2(gstRate) : 0;
  const subtotal = round2(items.reduce((s, i) => s + i.amount, 0));
  const gstAmount = round2(subtotal * rate / 100);
  return { subtotal, gst_rate: rate, gst_amount: gstAmount, total: round2(subtotal + gstAmount) };
}

async function nextInvoiceNumber(supabase: any): Promise<string> {
  const year = new Date().getFullYear();
  const { data } = await supabase
    .from("invoices").select("invoice_number")
    .like("invoice_number", `WS-${year}-%`)
    .order("invoice_number", { ascending: false }).limit(1);
  const last = data?.[0]?.invoice_number?.match(/-(\d+)$/)?.[1];
  return `WS-${year}-${String((last ? parseInt(last, 10) : 0) + 1).padStart(3, "0")}`;
}

export async function createInvoice(supabase: any, fields: Record<string, unknown>) {
  // Retry on invoice_number unique collision (concurrent creates).
  for (let attempt = 0; attempt < 5; attempt++) {
    const invoice_number = await nextInvoiceNumber(supabase);
    const { data, error } = await supabase
      .from("invoices").insert({ ...fields, invoice_number }).select().single();
    if (!error) return { invoice: data };
    if (!String(error.message).includes("invoice_number") && error.code !== "23505") return { error: error.message };
    // bump past the collision by inserting count offset next loop
    await new Promise((r) => setTimeout(r, 60));
  }
  return { error: "Could not generate an invoice number — try again." };
}

export function toBillingData(inv: any): BillingData {
  return {
    invoiceNumber: inv.invoice_number,
    clientName: inv.client_name || "",
    description: inv.description || "",
    lineItems: Array.isArray(inv.line_items) && inv.line_items.length
      ? inv.line_items
      : [{ description: inv.description || "Website services", amount: Number(inv.subtotal) || 0 }],
    subtotal: Number(inv.subtotal) || 0,
    gstRate: Number(inv.gst_rate) || 0,
    gstAmount: Number(inv.gst_amount) || 0,
    total: Number(inv.total) || 0,
    issueDate: inv.issue_date,
    dueDate: inv.due_date,
    paidAt: inv.paid_at,
    paymentMethod: inv.payment_method,
    notes: inv.notes,
  };
}

async function sendBillingEmail(supabase: any, inv: any, kind: "invoice" | "receipt") {
  if (!inv.client_email || !EMAIL_RE.test(inv.client_email)) {
    return { error: "No valid client email on this invoice." };
  }
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { error: "Resend not configured." };
  const from = process.env.RESEND_FROM || "Webstride Studios <info@webstridestudios.ca>";
  const data = toBillingData(inv);
  const element = kind === "invoice" ? InvoiceEmail({ data }) : ReceiptEmail({ data });
  const subject = kind === "invoice"
    ? `Invoice ${inv.invoice_number} from Webstride Studios`
    : `Receipt — invoice ${inv.invoice_number} paid ✓`;
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  const { error } = await new Resend(resendKey).emails.send({
    from, to: inv.client_email, replyTo: "info@webstridestudios.ca", subject, html, text,
  });
  if (error) return { error: error.message };
  const logRow = {
    lead_id: inv.lead_id || null, to_email: inv.client_email, subject,
    template: kind === "invoice" ? "invoice" : "receipt", body: text,
  };
  const { error: logError } = await supabase.from("email_log").insert(logRow);
  if (logError) {
    const { body: _b, ...withoutBody } = logRow;
    await supabase.from("email_log").insert(withoutBody);
  }
  return { ok: true };
}

export async function sendInvoiceEmail(supabase: any, inv: any) {
  const res = await sendBillingEmail(supabase, inv, "invoice");
  if ((res as any).error) return res;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (inv.status === "draft") patch.status = "sent";
  const { data } = await supabase.from("invoices").update(patch).eq("id", inv.id).select().single();
  return { ok: true, invoice: data || { ...inv, ...patch } };
}

export async function sendReceiptEmail(supabase: any, inv: any) {
  const res = await sendBillingEmail(supabase, inv, "receipt");
  if ((res as any).error) return res;
  const { data } = await supabase.from("invoices")
    .update({ receipt_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", inv.id).select().single();
  return { ok: true, invoice: data || inv };
}

// Mark paid: income transaction + automatic receipt + recurring roll-forward.
// Idempotent: an already-paid invoice never double-logs or double-receipts.
export async function markInvoicePaid(supabase: any, inv: any, paymentMethodRaw: any) {
  if (inv.status === "paid") {
    // Idempotent, but self-healing: a paid invoice whose transaction was
    // deleted (pre-integrity bug) gets its income row recreated, without
    // re-rolling the recurring cycle or resending a receipt already sent.
    let existing = null;
    if (inv.transaction_id) {
      const { data } = await supabase.from("transactions").select("*").eq("id", inv.transaction_id).maybeSingle();
      existing = data;
    }
    if (existing) {
      if (existing.type !== "income" || Math.abs((Number(existing.amount)||0) - (Number(inv.total)||0)) > 0.005) {
        await supabase.from("transactions").update({ type: "income", amount: Number(inv.total)||0, updated_at: new Date().toISOString() }).eq("id", existing.id);
      }
      return { ok: true, invoice: inv, alreadyPaid: true };
    }
    const payment_method = inv.payment_method || (METHODS.includes(paymentMethodRaw) ? paymentMethodRaw : "Interac e-Transfer");
    const { data: tx, error: txError } = await supabase.from("transactions").insert({
      type: "income", category: inv.recurring_id ? "Website plan" : "Other",
      description: `Invoice ${inv.invoice_number}${inv.description ? ` — ${inv.description}` : ""}`.slice(0, 300),
      amount: Number(inv.total) || 0,
      date: inv.paid_at ? String(inv.paid_at).slice(0, 10) : today(),
      client_name: inv.client_name || null, lead_id: inv.lead_id || null,
      payment_method, recurring: Boolean(inv.recurring_id),
      notes: "Recreated by mark-paid repair (paid invoice had no transaction).",
    }).select().single();
    if (txError) return { error: txError.message };
    const { data: fixed, error } = await supabase.from("invoices")
      .update({ transaction_id: tx.id, payment_method, updated_at: new Date().toISOString() })
      .eq("id", inv.id).select().single();
    if (error) { await supabase.from("transactions").delete().eq("id", tx.id); return { error: error.message }; }
    return { ok: true, invoice: fixed, transaction: tx, alreadyPaid: true, repaired: true,
      receiptSent: Boolean(inv.receipt_sent_at), receiptError: null };
  }
  if (inv.status === "void") return { error: "This invoice is void — create a new one instead." };
  const payment_method = METHODS.includes(paymentMethodRaw) ? paymentMethodRaw : "Interac e-Transfer";
  const now = new Date().toISOString();

  const { data: tx, error: txError } = await supabase.from("transactions").insert({
    type: "income",
    category: inv.recurring_id ? "Website plan" : "Other",
    description: `Invoice ${inv.invoice_number}${inv.description ? ` — ${inv.description}` : ""}`.slice(0, 300),
    amount: Number(inv.total) || 0,
    date: today(),
    client_name: inv.client_name || null,
    lead_id: inv.lead_id || null,
    payment_method,
    recurring: Boolean(inv.recurring_id),
    notes: Number(inv.gst_amount) > 0 ? `Includes GST ${inv.gst_rate}% ($${Number(inv.gst_amount).toFixed(2)})` : null,
  }).select().single();
  if (txError) return { error: txError.message };

  const { data: paid, error } = await supabase.from("invoices").update({
    status: "paid", paid_at: now, payment_method,
    transaction_id: tx.id, updated_at: now,
  }).eq("id", inv.id).select().single();
  if (error) {
    // Roll back the income row so a failed mark-paid leaves no orphan.
    await supabase.from("transactions").delete().eq("id", tx.id);
    return { error: error.message };
  }

  if (inv.recurring_id) {
    const { data: rec } = await supabase.from("recurring_payments")
      .select("*").eq("id", inv.recurring_id).single();
    if (rec) {
      await supabase.from("recurring_payments").update({
        last_paid_at: now,
        next_due_date: addOneMonth(rec.next_due_date),
        updated_at: now,
      }).eq("id", rec.id);
    }
  }

  const receipt = await sendReceiptEmail(supabase, paid);
  return {
    ok: true,
    invoice: (receipt as any).invoice || paid,
    transaction: tx,
    receiptSent: !(receipt as any).error,
    receiptError: (receipt as any).error || null,
  };
}
