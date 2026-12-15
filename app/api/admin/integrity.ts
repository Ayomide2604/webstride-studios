// Bookkeeping referential integrity: invoices <-> transactions <-> recurring.
// Rule: a paid invoice and its income transaction are ONE record in two
// tables. Deleting/voiding either side cascades to the other, so totals
// can never disagree (the bug: deleting a transaction left a paid
// invoice/receipt behind because the FK only nulled transaction_id).
// Atomic path: Postgres RPCs in supabase/bookkeeping-integrity.sql.
// Fail-soft: if that SQL hasn't run, the same steps run sequentially.
import { round2, today } from "./billing";

export function subtractOneMonth(dateStr: string): string {
  const d = new Date(String(dateStr).slice(0, 10) + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.toISOString().slice(0, 10);
}

const nowIso = () => new Date().toISOString();
const rpcMissing = (e: any) =>
  e && (e.code === "PGRST202" || e.code === "42883" ||
    /could not find the function|function .* does not exist/i.test(e.message || ""));

// Roll a recurring payment back one cycle when its latest paid invoice is
// reversed. If a later cycle was already paid, next_due/last_paid stay.
export async function rollbackRecurring(supabase: any, inv: any) {
  if (!inv?.recurring_id) return null;
  const { data: rec } = await supabase.from("recurring_payments")
    .select("*").eq("id", inv.recurring_id).maybeSingle();
  if (!rec) return null;
  const { data: others } = await supabase.from("invoices")
    .select("id,paid_at,due_date").eq("recurring_id", inv.recurring_id)
    .eq("status", "paid").neq("id", inv.id)
    .order("paid_at", { ascending: false });
  const later = (others || []).filter((o: any) =>
    inv.paid_at && o.paid_at && String(o.paid_at) > String(inv.paid_at));
  if (later.length) return rec; // a newer cycle is paid; nothing to roll back
  const prev = (others || [])[0] || null;
  const patch = {
    last_paid_at: prev?.paid_at || null,
    // The reversed invoice's due_date was the cycle's original due date.
    next_due_date: inv.due_date ? String(inv.due_date).slice(0, 10)
      : subtractOneMonth(rec.next_due_date),
    updated_at: nowIso(),
  };
  const { data } = await supabase.from("recurring_payments")
    .update(patch).eq("id", rec.id).select().single();
  return data || { ...rec, ...patch };
}

// Paid -> sent (effective status derives overdue from due_date). Clears
// every payment/receipt marker. email_log history is KEPT: the receipt
// really was emailed; history must not be rewritten.
export async function revertPaidInvoice(supabase: any, inv: any, status = "sent") {
  const { data, error } = await supabase.from("invoices").update({
    status, paid_at: null, payment_method: null,
    receipt_sent_at: null, transaction_id: null, updated_at: nowIso(),
  }).eq("id", inv.id).select().single();
  if (error) return { error: error.message };
  const recurring = inv.status === "paid" ? await rollbackRecurring(supabase, inv) : null;
  return { invoice: data, recurring };
}

export async function deleteTransactionCascade(supabase: any, id: string) {
  const rpc = await supabase.rpc("ws_delete_transaction", { p_id: id });
  if (!rpc.error) return { ok: true, ...(rpc.data || {}), atomic: true };
  if (!rpcMissing(rpc.error)) return { error: rpc.error.message };
  const { data: tx } = await supabase.from("transactions").select("*").eq("id", id).maybeSingle();
  if (!tx) return { error: "Transaction not found.", status: 404 };
  const { data: linked } = await supabase.from("invoices").select("*").eq("transaction_id", id);
  const reverted: any[] = [];
  for (const inv of linked || []) {
    if (inv.status === "paid") {
      const res: any = await revertPaidInvoice(supabase, inv);
      if (res.error) return { error: `Could not revert invoice ${inv.invoice_number}: ${res.error}` };
      reverted.push(res.invoice);
    } else {
      await supabase.from("invoices").update({ transaction_id: null, updated_at: nowIso() }).eq("id", inv.id);
    }
  }
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) return { error: error.message };
  return { ok: true, deleted: id, revertedInvoices: reverted, atomic: false,
    warning: "Run supabase/bookkeeping-integrity.sql for atomic deletes." };
}

export async function deleteInvoiceCascade(supabase: any, id: string) {
  const rpc = await supabase.rpc("ws_delete_invoice", { p_id: id });
  if (!rpc.error) return { ok: true, ...(rpc.data || {}), atomic: true };
  if (!rpcMissing(rpc.error)) return { error: rpc.error.message };
  const { data: inv } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  if (!inv) return { error: "Invoice not found.", status: 404 };
  if (inv.status === "paid") await rollbackRecurring(supabase, inv);
  const txId = inv.transaction_id;
  const { error } = await supabase.from("invoices").delete().eq("id", id);
  if (error) return { error: error.message };
  let deletedTransaction = null;
  if (txId) {
    const del = await supabase.from("transactions").delete().eq("id", txId);
    if (del.error) return { ok: true, deleted: id, warning: `Invoice deleted but linked transaction could not be removed: ${del.error.message}` };
    deletedTransaction = txId;
  }
  return { ok: true, deleted: id, deletedTransaction, atomic: false,
    warning: "Run supabase/bookkeeping-integrity.sql for atomic deletes." };
}

export async function voidInvoiceCascade(supabase: any, inv: any) {
  const rpc = await supabase.rpc("ws_void_invoice", { p_id: inv.id });
  if (!rpc.error) return { ok: true, ...(rpc.data || {}), atomic: true };
  if (!rpcMissing(rpc.error)) return { error: rpc.error.message };
  const txId = inv.transaction_id;
  const res: any = await revertPaidInvoice(supabase, inv, "void");
  if (res.error) return res;
  if (txId) await supabase.from("transactions").delete().eq("id", txId);
  return { ok: true, invoice: res.invoice, deletedTransaction: txId, atomic: false,
    warning: "Run supabase/bookkeeping-integrity.sql for atomic voids." };
}

// ---- Reconciliation -------------------------------------------------------
export async function reconciliation(supabase: any) {
  const [{ data: invoices, error: e1 }, { data: txs, error: e2 }] = await Promise.all([
    supabase.from("invoices").select("*").order("created_at", { ascending: false }).limit(5000),
    supabase.from("transactions").select("*").order("date", { ascending: false }).limit(5000),
  ]);
  if (e1 || e2) return { error: (e1 || e2).message };
  const invs = invoices || [], rows = txs || [];
  const txById = new Map<string, any>(rows.map((t: any) => [t.id, t]));
  const linkedTxIds = new Set(invs.map((i: any) => i.transaction_id).filter(Boolean));
  const issues: any[] = [];
  const seenTx = new Map<string, any>();
  for (const inv of invs) {
    const tx = inv.transaction_id ? txById.get(inv.transaction_id) : null;
    if (inv.transaction_id && seenTx.has(inv.transaction_id)) {
      issues.push({ type: "duplicate_transaction_link", invoice_id: inv.id,
        invoice_number: inv.invoice_number, transaction_id: inv.transaction_id,
        detail: `Invoices ${seenTx.get(inv.transaction_id).invoice_number} and ${inv.invoice_number} share one transaction.` });
    } else if (inv.transaction_id) seenTx.set(inv.transaction_id, inv);
    if (inv.status === "paid" && !tx) {
      issues.push({ type: "paid_no_transaction", invoice_id: inv.id,
        invoice_number: inv.invoice_number, client_name: inv.client_name,
        amount: Number(inv.total) || 0,
        detail: `${inv.invoice_number} is marked paid (${inv.client_name}) but has no income transaction — paid total and income disagree.` });
    } else if (inv.status === "paid" && tx &&
      (tx.type !== "income" || Math.abs((Number(tx.amount) || 0) - (Number(inv.total) || 0)) > 0.005)) {
      issues.push({ type: "paid_amount_mismatch", invoice_id: inv.id,
        invoice_number: inv.invoice_number, transaction_id: tx.id,
        amount: Number(inv.total) || 0, transaction_amount: Number(tx.amount) || 0,
        detail: `${inv.invoice_number} total $${(Number(inv.total) || 0).toFixed(2)} ≠ linked ${tx.type} transaction $${(Number(tx.amount) || 0).toFixed(2)}.` });
    } else if (inv.status !== "paid" && inv.transaction_id) {
      issues.push({ type: "unpaid_with_transaction", invoice_id: inv.id,
        invoice_number: inv.invoice_number, transaction_id: inv.transaction_id,
        amount: Number(tx?.amount) || 0,
        detail: `${inv.invoice_number} is ${inv.status} but still linked to an income transaction.` });
    }
  }
  for (const t of rows) {
    // Manual income is legitimate; only flag rows that claim to be an
    // invoice payment yet no invoice links them.
    if (t.type === "income" && !linkedTxIds.has(t.id) &&
        /invoice\s+WS-\d{4}-\d+/i.test(t.description || "")) {
      const num = (t.description.match(/WS-\d{4}-\d+/i) || [])[0]?.toUpperCase();
      const inv = invs.find((i: any) => i.invoice_number === num);
      issues.push({ type: "orphan_invoice_income", transaction_id: t.id,
        invoice_id: inv?.id || null, invoice_number: num,
        amount: Number(t.amount) || 0,
        detail: `Income "${t.description}" ($${(Number(t.amount) || 0).toFixed(2)}) isn't linked to ${num || "any invoice"}.` });
    }
  }
  const paid = invs.filter((i: any) => i.status === "paid");
  const paidTotal = round2(paid.reduce((s: number, i: any) => s + (Number(i.total) || 0), 0));
  const linkedTotal = round2(paid.reduce((s: number, i: any) => {
    const tx = i.transaction_id ? txById.get(i.transaction_id) : null;
    return s + (tx && tx.type === "income" ? Number(tx.amount) || 0 : 0);
  }, 0));
  const incomeTotal = round2(rows.filter((t: any) => t.type === "income")
    .reduce((s: number, t: any) => s + (Number(t.amount) || 0), 0));
  return {
    ok: true, issues, reconciled: issues.length === 0 && Math.abs(paidTotal - linkedTotal) <= 0.005,
    summary: { paidInvoicesTotal: paidTotal, paidLinkedTransactionsTotal: linkedTotal,
      difference: round2(paidTotal - linkedTotal), incomeTransactionsTotal: incomeTotal,
      paidCount: paid.length, issueCount: issues.length },
  };
}

export async function repairIssue(supabase: any, body: any) {
  const action = String(body.action || "");
  const inv = body.invoice_id
    ? (await supabase.from("invoices").select("*").eq("id", body.invoice_id).maybeSingle()).data : null;
  if (body.invoice_id && !inv) return { error: "Invoice not found.", status: 404 };

  if (action === "recreate_transaction") {
    if (!inv || inv.status !== "paid") return { error: "Only a paid invoice can recreate its transaction.", status: 400 };
    if (inv.transaction_id) {
      const { data: existing } = await supabase.from("transactions").select("id").eq("id", inv.transaction_id).maybeSingle();
      if (existing) return { error: "This invoice already has a transaction.", status: 400 };
    }
    const { data: tx, error } = await supabase.from("transactions").insert({
      type: "income", category: inv.recurring_id ? "Website plan" : "Other",
      description: `Invoice ${inv.invoice_number}${inv.description ? ` — ${inv.description}` : ""}`.slice(0, 300),
      amount: Number(inv.total) || 0,
      date: inv.paid_at ? String(inv.paid_at).slice(0, 10) : today(),
      client_name: inv.client_name || null, lead_id: inv.lead_id || null,
      payment_method: inv.payment_method || "Other",
      recurring: Boolean(inv.recurring_id),
      notes: "Recreated by bookkeeping reconciliation repair.",
    }).select().single();
    if (error) return { error: error.message };
    const upd = await supabase.from("invoices")
      .update({ transaction_id: tx.id, updated_at: nowIso() }).eq("id", inv.id).select().single();
    if (upd.error) { await supabase.from("transactions").delete().eq("id", tx.id); return { error: upd.error.message }; }
    return { ok: true, invoice: upd.data, transaction: tx, repaired: action };
  }
  if (action === "revert_invoice") {
    if (!inv) return { error: "Missing invoice.", status: 400 };
    const res: any = await revertPaidInvoice(supabase, inv);
    return res.error ? res : { ok: true, invoice: res.invoice, repaired: action };
  }
  if (action === "sync_amount") {
    if (!inv?.transaction_id) return { error: "Invoice has no linked transaction.", status: 400 };
    const { data: tx, error } = await supabase.from("transactions").update({
      type: "income", amount: Number(inv.total) || 0, updated_at: nowIso(),
    }).eq("id", inv.transaction_id).select().single();
    return error ? { error: error.message } : { ok: true, transaction: tx, repaired: action };
  }
  if (action === "unlink_transaction" || action === "delete_transaction") {
    if (!inv) return { error: "Missing invoice.", status: 400 };
    const txId = inv.transaction_id;
    await supabase.from("invoices").update({ transaction_id: null, updated_at: nowIso() }).eq("id", inv.id);
    if (action === "delete_transaction" && txId) {
      const del = await supabase.from("transactions").delete().eq("id", txId);
      if (del.error) return { error: del.error.message };
    }
    return { ok: true, repaired: action };
  }
  if (action === "link_transaction") {
    if (!inv || !body.transaction_id) return { error: "Missing invoice or transaction.", status: 400 };
    if (inv.status !== "paid") return { error: "Only paid invoices link to income.", status: 400 };
    const upd = await supabase.from("invoices")
      .update({ transaction_id: body.transaction_id, updated_at: nowIso() }).eq("id", inv.id).select().single();
    return upd.error ? { error: upd.error.message } : { ok: true, invoice: upd.data, repaired: action };
  }
  if (action === "delete_orphan_transaction") {
    if (!body.transaction_id) return { error: "Missing transaction.", status: 400 };
    return deleteTransactionCascade(supabase, body.transaction_id);
  }
  return { error: "Unknown repair action.", status: 400 };
}
