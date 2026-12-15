"use client";
import { useEffect, useState } from "react";

const card: React.CSSProperties = { background: "#fff", borderRadius: 18, padding: 22, boxShadow: "0 6px 24px rgba(23,20,46,.07)" };
const input: React.CSSProperties = { width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid #e6e4f5", fontSize: 15, boxSizing: "border-box", background: "#fff", color: "#17142e" };
const btn: React.CSSProperties = { background: "#7570f5", color: "#fff", border: 0, borderRadius: 999, padding: "11px 22px", fontWeight: 700, cursor: "pointer", fontSize: 15 };
const small: React.CSSProperties = { borderRadius: 999, padding: "6px 14px", fontWeight: 700, cursor: "pointer", fontSize: 13, background: "#fff" };
const editBox: React.CSSProperties = { background: "#fff", border: "2px solid #7570f5", borderRadius: 14, padding: 16, marginTop: 12, display: "grid", gap: 12 };
const warnBox: React.CSSProperties = { background: "#fff7e6", border: "1px solid #fde68a", color: "#92400e", borderRadius: 12, padding: "10px 14px", fontSize: 13, fontWeight: 600 };
const label: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: "#7a7794", display: "block", marginBottom: 6 };
const METHODS = ["Interac e-Transfer", "Card", "Stripe", "Cash", "Bank transfer", "Other"];
const PLANS = [["Starter", 49], ["Growth", 99], ["Pro", 149]] as const;
const cad = (n: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(n) || 0);
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const fmtDate = (d?: string | null) => d ? new Date(String(d).slice(0, 10) + "T00:00:00").toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" }) : "—";
const STATUS_STYLE: Record<string, [string, string]> = {
  draft: ["#f5f4ff", "#5a55d6"], sent: ["#fff7e6", "#b45309"], paid: ["#e8f7ee", "#16a34a"],
  overdue: ["#fee2e2", "#dc2626"], void: ["#f3f4f6", "#6b7280"],
};
const badge = (s: string) => (
  <span style={{ background: STATUS_STYLE[s]?.[0], color: STATUS_STYLE[s]?.[1], borderRadius: 999, padding: "3px 11px", fontSize: 12, fontWeight: 800, textTransform: "capitalize" }}>
    {s === "paid" ? "✓ paid" : s}
  </span>
);

export default function Invoices({ api, leads, setMsg, onPaid, refreshKey = 0 }: {
  api: (path: string, opts?: RequestInit) => Promise<any>;
  leads: any[]; setMsg: (m: string) => void; onPaid: () => void; refreshKey?: number;
}) {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invSummary, setInvSummary] = useState<any>(null);
  const [recurring, setRecurring] = useState<any[]>([]);
  const [recSummary, setRecSummary] = useState<any>(null);
  const [stripeInfo, setStripeInfo] = useState<any>(null);
  const [busy, setBusy] = useState("");
  const [method, setMethod] = useState("Interac e-Transfer");
  const [invForm, setInvForm] = useState<any>({
    lead_id: "", client_name: "", client_email: "", description: "",
    items: [{ description: "", amount: "" }], gst_rate: 0, due_date: plusDays(14), notes: "",
  });
  const [recForm, setRecForm] = useState<any>({
    lead_id: "", client_name: "", client_email: "", description: "Growth plan — monthly",
    amount: "99", gst_rate: 0, next_due_date: today(), notes: "",
    stripe_subscription_id: "", stripe_customer_id: "",
  });
  const [editingRec, setEditingRec] = useState<string | null>(null);
  const [recEdit, setRecEdit] = useState<any>(null);
  const [editingInv, setEditingInv] = useState<string | null>(null);
  const [recon, setRecon] = useState<any>(null);
  const [invEdit, setInvEdit] = useState<any>(null);

  async function load() {
    try {
      const [i, r, rec] = await Promise.all([
        api("/api/admin/invoices"), api("/api/admin/recurring"),
        api("/api/admin/reconciliation").catch(() => null),
      ]);
      setInvoices(i.invoices); setInvSummary(i.summary); setRecon(rec);
      setRecurring(r.recurring); setRecSummary(r.summary); setStripeInfo(r.stripe || null);
    } catch (e: any) {
      if (e.message !== "unauthorized") {
        setMsg(e.message.includes("invoices") || e.message.includes("recurring")
          ? "Invoices not set up yet — run supabase/invoices.sql in Supabase SQL Editor."
          : e.message);
      }
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [refreshKey]);

  async function repair(issue: any, action: string, label: string) {
    if (!window.confirm(`${label}?\n\n${issue.detail}\n\nNo email is sent to the client.`)) return;
    setBusy("repair" + (issue.invoice_id || issue.transaction_id) + action);
    try {
      await api("/api/admin/reconciliation", {
        method: "POST",
        body: JSON.stringify({ action, invoice_id: issue.invoice_id || null, transaction_id: issue.transaction_id || null }),
      });
      setMsg("Bookkeeping repaired ✓ Totals re-checked below.");
      await load(); onPaid();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  function pickLead(form: any, setForm: any, leadId: string) {
    const lead = leads.find((l) => l.id === leadId);
    setForm({
      ...form, lead_id: leadId,
      client_name: lead ? (lead.business || lead.name || "") : form.client_name,
      client_email: lead?.email || form.client_email,
    });
  }
  const invSubtotal = invForm.items.reduce((s: number, i: any) => s + (Number(i.amount) || 0), 0);
  const invTotal = invSubtotal * (1 + Number(invForm.gst_rate || 0) / 100);

  async function createInvoice(sendNow: boolean) {
    const items = invForm.items.filter((i: any) => Number(i.amount) > 0)
      .map((i: any) => ({ description: i.description || invForm.description || "Website services", amount: Number(i.amount) }));
    if (!invForm.client_name.trim()) { setMsg("Add the client name first."); return; }
    if (!items.length) { setMsg("Add at least one line item with an amount."); return; }
    if (sendNow && !invForm.client_email.trim()) { setMsg("Add the client email to send the invoice."); return; }
    setBusy("create");
    try {
      const d = await api("/api/admin/invoices", {
        method: "POST",
        body: JSON.stringify({ ...invForm, lead_id: invForm.lead_id || null, line_items: items, gst_rate: Number(invForm.gst_rate) }),
      });
      if (sendNow) {
        await api("/api/admin/invoices", { method: "POST", body: JSON.stringify({ action: "send", id: d.invoice.id }) });
        setMsg(`Invoice ${d.invoice.invoice_number} sent to ${invForm.client_email} ✓`);
      } else setMsg(`Invoice ${d.invoice.invoice_number} created as draft ✓`);
      setInvForm({ lead_id: "", client_name: "", client_email: "", description: "", items: [{ description: "", amount: "" }], gst_rate: 0, due_date: plusDays(14), notes: "" });
      await load();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  async function invoiceAction(inv: any, action: string) {
    if (action === "mark_paid" && !window.confirm(
      `Mark ${inv.invoice_number} (${cad(inv.total)}) paid via ${method}?\n\nIncome will be logged${inv.client_email ? ` and a receipt emailed automatically to ${inv.client_email}` : " (no client email — no receipt will be sent)"}.`)) return;
    if (action === "send" && !inv.client_email) { setMsg("No client email on this invoice — tap ✏️ Edit and add one first."); return; }
    setBusy(inv.id + action);
    try {
      const d = await api("/api/admin/invoices", {
        method: "POST",
        body: JSON.stringify({ action, id: inv.id, payment_method: method }),
      });
      if (action === "send") setMsg(`Invoice ${inv.invoice_number} emailed to ${inv.client_email} ✓`);
      else if (action === "resend_receipt") setMsg(`Receipt resent to ${inv.client_email} ✓`);
      else setMsg(d.receiptSent
        ? `${inv.invoice_number} paid ✓ Income logged + receipt sent to ${inv.client_email} 🧾`
        : `${inv.invoice_number} paid ✓ Income logged. Receipt NOT sent: ${d.receiptError || "no client email"}`);
      await load(); if (action === "mark_paid") onPaid();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  async function voidOrDelete(inv: any, kind: "void" | "delete") {
    if (!window.confirm(kind === "void"
      ? inv.status === "paid"
        ? `⚠️ Void PAID invoice ${inv.invoice_number} (${cad(inv.total)})?\n\nIts income transaction will be deleted, the receipt record cleared and the recurring cycle rolled back, so bookkeeping totals stay correct. Email history is kept.`
        : `Void invoice ${inv.invoice_number}? It stays on record but can't be paid.`
      : inv.status === "paid"
        ? `⚠️ Delete PAID invoice ${inv.invoice_number} (${cad(inv.total)}) permanently?\n\nIts income transaction will also be deleted and the recurring cycle rolled back — no orphan payment/receipt record will remain. Email history is kept. This cannot be undone.`
        : `Delete invoice ${inv.invoice_number} permanently?`)) return;
    setBusy(inv.id + kind);
    try {
      if (kind === "void") await api("/api/admin/invoices", { method: "PATCH", body: JSON.stringify({ id: inv.id, status: "void" }) });
      else await api("/api/admin/invoices", { method: "DELETE", body: JSON.stringify({ id: inv.id }) });
      setMsg(kind === "void" ? "Invoice voided ✓ Linked income removed." : "Invoice deleted ✓ Linked income removed.");
      await load(); onPaid();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  async function createRecurring() {
    if (!recForm.client_name.trim()) { setMsg("Add the client name first."); return; }
    if (!(Number(recForm.amount) > 0)) { setMsg("Enter the monthly amount."); return; }
    setBusy("rec-create");
    try {
      await api("/api/admin/recurring", {
        method: "POST",
        body: JSON.stringify({ ...recForm, lead_id: recForm.lead_id || null, amount: Number(recForm.amount), gst_rate: Number(recForm.gst_rate) }),
      });
      setMsg(`Recurring payment added for ${recForm.client_name} ✓`);
      setRecForm({ lead_id: "", client_name: "", client_email: "", description: "Growth plan — monthly", amount: "99", gst_rate: 0, next_due_date: today(), notes: "", stripe_subscription_id: "", stripe_customer_id: "" });
      await load();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  async function recurringPaid(rec: any) {
    const total = Number(rec.amount) * (1 + Number(rec.gst_rate || 0) / 100);
    if (!window.confirm(
      `Mark ${rec.client_name}'s ${cad(total)} payment paid via ${method}?\n\nAn invoice will be created + marked paid, income logged${rec.client_email ? `, receipt emailed automatically to ${rec.client_email}` : " (no client email — no receipt)"}, and next due date moves +1 month.`)) return;
    setBusy(rec.id + "paid");
    try {
      const d = await api("/api/admin/recurring", {
        method: "POST",
        body: JSON.stringify({ action: "mark_paid", id: rec.id, payment_method: method }),
      });
      setMsg(d.receiptSent
        ? `Paid ✓ Invoice ${d.invoice.invoice_number}, receipt sent to ${rec.client_email} 🧾 Next due ${fmtDate(d.recurring?.next_due_date)}.`
        : `Paid ✓ Invoice ${d.invoice.invoice_number} logged. Receipt NOT sent: ${d.receiptError || "no client email"}. Next due ${fmtDate(d.recurring?.next_due_date)}.`);
      await load(); onPaid();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  async function recurringToggleDelete(rec: any, kind: "toggle" | "delete") {
    if (kind === "delete" && !window.confirm(`Delete recurring payment for ${rec.client_name}? Past invoices, receipts and transactions stay — they are just unlinked.`)) return;
    setBusy(rec.id + kind);
    try {
      if (kind === "toggle") {
        const action = (rec.status || (rec.active ? "active" : "paused")) === "active" ? "pause" : "resume";
        const d = await api("/api/admin/recurring", { method: "PATCH", body: JSON.stringify({ id: rec.id, action }) });
        setMsg(`${action === "pause" ? "Paused" : "Resumed"} ✓ ${d.stripe?.note || ""}${d.warning ? " " + d.warning : ""}`);
      } else {
        await api("/api/admin/recurring", { method: "DELETE", body: JSON.stringify({ id: rec.id }) });
        setMsg("Recurring payment deleted ✓");
      }
      await load();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  function startRecEdit(r: any) {
    setEditingRec(r.id);
    setRecEdit({
      lead_id: r.lead_id || "", client_name: r.client_name || "", client_email: r.client_email || "",
      description: r.description || "", amount: String(r.amount ?? ""), gst_rate: Number(r.gst_rate || 0),
      next_due_date: String(r.next_due_date || today()).slice(0, 10),
      status: r.status || (r.active ? "active" : "paused"), notes: r.notes || "",
      stripe_subscription_id: r.stripe_subscription_id || "",
      stripe_customer_id: r.stripe_customer_id || "",
    });
  }
  async function saveRecEdit(r: any) {
    if (!recEdit.client_name.trim()) { setMsg("Client name is required."); return; }
    if (!recEdit.description.trim()) { setMsg("Description is required."); return; }
    if (!(Number(recEdit.amount) > 0)) { setMsg("Enter a monthly amount greater than $0."); return; }
    if (recEdit.client_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recEdit.client_email.trim())) { setMsg("Enter a valid client email (or leave it blank)."); return; }
    if (!recEdit.next_due_date) { setMsg("Enter the next due date."); return; }
    setBusy(r.id + "edit");
    try {
      await api("/api/admin/recurring", {
        method: "PATCH",
        body: JSON.stringify({ id: r.id, ...recEdit, lead_id: recEdit.lead_id || null, amount: Number(recEdit.amount), gst_rate: Number(recEdit.gst_rate) }),
      });
      setMsg(`Recurring payment for ${recEdit.client_name} updated ✓${recEdit.stripe_subscription_id ? " Stripe subscription linked — Pause/Resume will sync." : ""}`);
      setEditingRec(null); setRecEdit(null);
      await load();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  function startInvEdit(inv: any) {
    setEditingInv(inv.id);
    const items = Array.isArray(inv.line_items) && inv.line_items.length
      ? inv.line_items.map((i: any) => ({ description: i.description || "", amount: String(i.amount ?? "") }))
      : [{ description: inv.description || "", amount: String(inv.subtotal ?? "") }];
    setInvEdit({
      lead_id: inv.lead_id || "", client_name: inv.client_name || "", client_email: inv.client_email || "",
      description: inv.description || "", items, gst_rate: Number(inv.gst_rate || 0),
      issue_date: String(inv.issue_date || today()).slice(0, 10),
      due_date: inv.due_date ? String(inv.due_date).slice(0, 10) : "",
      notes: inv.notes || "", payment_method: inv.payment_method || "Interac e-Transfer", corrected_total: String(inv.total ?? ""),
    });
  }
  async function saveInvEdit(inv: any) {
    setBusy(inv.id + "edit");
    try {
      if (inv.status === "paid") {
        const corrected = Number(invEdit.corrected_total);
        if (!(corrected > 0)) { setMsg("Enter a corrected total greater than $0."); setBusy(""); return; }
        if (Math.abs(corrected - Number(inv.total)) > 0.005 &&
            !window.confirm(`⚠️ Change paid invoice ${inv.invoice_number} from ${cad(inv.total)} to ${cad(corrected)}?\n\nThe linked income transaction updates to match. The client is NOT emailed — resend the receipt if they need an updated copy.`)) { setBusy(""); return; }
        await api("/api/admin/invoices", {
          method: "PATCH",
          body: JSON.stringify({ id: inv.id, notes: invEdit.notes || null, payment_method: invEdit.payment_method, corrected_total: corrected }),
        });
        setMsg(`${inv.invoice_number} updated ✓ Linked income synced.`);
        onPaid();
      } else if (inv.status === "void") {
        await api("/api/admin/invoices", {
          method: "PATCH",
          body: JSON.stringify({ id: inv.id, notes: invEdit.notes || null }),
        });
        setMsg(`${inv.invoice_number} notes updated ✓`);
      } else {
        const items = invEdit.items
          .filter((i: any) => i.description.trim() || Number(i.amount) > 0)
          .map((i: any) => ({ description: i.description || invEdit.description || "Website services", amount: Number(i.amount) }));
        if (!invEdit.client_name.trim()) { setMsg("Client name is required."); setBusy(""); return; }
        if (!items.length || items.some((i: any) => !(i.amount >= 0)) || items.reduce((s: number, i: any) => s + i.amount, 0) <= 0) {
          setMsg("Add at least one line item with an amount greater than $0."); setBusy(""); return;
        }
        if (invEdit.client_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invEdit.client_email.trim())) { setMsg("Enter a valid client email (or leave it blank)."); setBusy(""); return; }
        if (invEdit.due_date && invEdit.issue_date && invEdit.due_date < invEdit.issue_date) { setMsg("Due date can't be before the issue date."); setBusy(""); return; }
        await api("/api/admin/invoices", {
          method: "PATCH",
          body: JSON.stringify({
            id: inv.id, lead_id: invEdit.lead_id || null,
            client_name: invEdit.client_name, client_email: invEdit.client_email || null,
            description: invEdit.description, line_items: items, gst_rate: Number(invEdit.gst_rate),
            issue_date: invEdit.issue_date, due_date: invEdit.due_date || null, notes: invEdit.notes || null,
          }),
        });
        setMsg(inv.status === "sent"
          ? `${inv.invoice_number} updated ✓ The client still has the earlier version — resend the invoice if amounts changed.`
          : `${inv.invoice_number} updated ✓`);
      }
      setEditingInv(null); setInvEdit(null);
      await load();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  const gstSelect = (value: any, onChange: (v: number) => void) => (
    <select value={value} onChange={(e) => onChange(Number(e.target.value))} style={input}>
      <option value={0}>No GST (0%)</option>
      <option value={5}>GST 5%</option>
      {Number(value) !== 0 && Number(value) !== 5 ? <option value={value}>GST {value}%</option> : null}
    </select>
  );
  const leadSelect = (form: any, setForm: any) => leads.length ? (
    <div><span style={label}>LINK TO LEAD (OPTIONAL)</span>
      <select value={form.lead_id} onChange={(e) => pickLead(form, setForm, e.target.value)} style={input}>
        <option value="">Not linked</option>
        {leads.map((l) => <option key={l.id} value={l.id}>{l.business} — {l.name}</option>)}
      </select></div>
  ) : null;

  const repairButtons = (issue: any) => {
    const b = (action: string, label: string) => (
      <button key={action} onClick={() => repair(issue, action, label)}
        disabled={busy.startsWith("repair")}
        style={{ ...small, border: "2px solid #b45309", color: "#92400e" }}>{label}</button>
    );
    if (issue.type === "paid_no_transaction") return <>{b("recreate_transaction", "➕ Recreate income transaction")}{b("revert_invoice", "↩️ Revert to unpaid")}</>;
    if (issue.type === "paid_amount_mismatch") return <>{b("sync_amount", "⚖️ Sync transaction to invoice total")}</>;
    if (issue.type === "unpaid_with_transaction") return <>{b("delete_transaction", "🗑 Delete linked income")}{b("unlink_transaction", "🔓 Unlink only")}</>;
    if (issue.type === "orphan_invoice_income") return <>{issue.invoice_id ? b("link_transaction", "🔗 Link to invoice") : null}{b("delete_orphan_transaction", "🗑 Delete orphan income")}</>;
    if (issue.type === "duplicate_transaction_link") return <>{b("unlink_transaction", "🔓 Unlink this invoice")}</>;
    return null;
  };

  return (
    <div style={{ marginTop: 22 }}>
      {recon && !recon.reconciled ? (
        <section style={{ ...card, marginBottom: 22, border: "2px solid #f59e0b", background: "#fffbeb" }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>⚠️ Bookkeeping reconciliation — {recon.summary?.issueCount || 0} discrepanc{(recon.summary?.issueCount || 0) === 1 ? "y" : "ies"}</h2>
          <p style={{ color: "#92400e", fontSize: 14, margin: "0 0 14px" }}>
            Paid invoices total <strong>{cad(recon.summary?.paidInvoicesTotal || 0)}</strong> vs linked income transactions{" "}
            <strong>{cad(recon.summary?.paidLinkedTransactionsTotal || 0)}</strong>
            {Math.abs(recon.summary?.difference || 0) > 0.005 ? <> — difference <strong>{cad(recon.summary.difference)}</strong></> : null}.
            Income summary always comes from transactions only. Repair each item below (no client email is sent):
          </p>
          {(recon.issues || []).map((issue: any, idx: number) => (
            <div key={idx} style={{ background: "#fff", border: "1px solid #fde68a", borderRadius: 14, padding: "12px 16px", marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{issue.detail}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>{repairButtons(issue)}</div>
            </div>
          ))}
        </section>
      ) : recon ? (
        <div style={{ ...card, marginBottom: 22, padding: "14px 22px", color: "#16a34a", fontWeight: 700, fontSize: 14 }}>
          ✅ Bookkeeping reconciled — paid invoices {cad(recon.summary?.paidInvoicesTotal || 0)} = linked income transactions {cad(recon.summary?.paidLinkedTransactionsTotal || 0)}.
        </div>
      ) : null}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 14, marginBottom: 22 }}>
        {[
          ["📄 Unpaid invoices", `${cad(invSummary?.unpaidTotal || 0)} (${invSummary?.unpaidCount || 0})`, "#b45309"],
          ["⏰ Overdue", `${cad(invSummary?.overdueTotal || 0)} (${invSummary?.overdueCount || 0})`, "#dc2626"],
          ["🔁 Recurring / month", `${cad(recSummary?.monthlyTotal || 0)} (${recSummary?.activeCount || 0} clients)`, "#5a55d6"],
          ["✅ Paid invoices total", cad(invSummary?.paidTotal || 0), "#16a34a"],
        ].map(([l, v, c]) => (
          <div key={l as string} style={card}>
            <div style={{ color: "#7a7794", fontSize: 13, fontWeight: 700 }}>{l}</div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: c as string }}>{v}</div>
          </div>
        ))}
      </section>

      <div style={{ ...card, marginBottom: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <strong style={{ fontSize: 15 }}>💳 Payment method for “Mark paid”:</strong>
        <select value={method} onChange={(e) => setMethod(e.target.value)} style={{ ...input, width: "auto" }}>
          {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <span style={{ color: "#7a7794", fontSize: 13 }}>Marking paid logs the income and <strong>automatically emails the client a branded receipt</strong>.</span>
      </div>

      <div style={{ ...card, marginBottom: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap",
        border: `2px solid ${stripeInfo?.mode === "sandbox" ? "#f59e0b" : stripeInfo?.mode === "live" ? "#16a34a" : "#e6e4f5"}` }}>
        <strong style={{ fontSize: 15 }}>
          {stripeInfo?.mode === "sandbox" ? "🧪 Stripe Sandbox — test mode"
            : stripeInfo?.mode === "live" ? "Stripe Live"
            : "Stripe not configured yet"}
        </strong>
        <span style={{ color: "#7a7794", fontSize: 13 }}>
          {stripeInfo?.mode === "sandbox"
            ? "Pause/Resume syncs to TEST subscriptions only (sk_test_). No real money moves. Never paste live sub_ ids here while in sandbox."
            : stripeInfo?.mode === "live"
            ? "Pause/Resume syncs to live Stripe subscriptions."
            : "Add STRIPE_SECRET_KEY (sk_test_… for sandbox testing) + STRIPE_WEBHOOK_SECRET in Vercel, run supabase/recurring-stripe.sql, then link a test sub_… id via ✏️ Edit. Until then Pause/Resume is local only."}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(330px,1fr))", gap: 18, alignItems: "start", marginBottom: 18 }}>
        <section style={card}>
          <h2 style={{ margin: "0 0 16px", fontSize: 19 }}>🔁 Recurring monthly payments</h2>
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            {PLANS.map(([name, price]) => (
              <button key={name} onClick={() => setRecForm({ ...recForm, description: `${name} plan — monthly`, amount: String(price) })}
                style={{ ...small, border: `2px solid ${Number(recForm.amount) === price ? "#7570f5" : "#e6e4f5"}`, color: "#5a55d6", padding: "8px 16px" }}>
                {name} ${price}/mo
              </button>
            ))}
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            {leadSelect(recForm, setRecForm)}
            <div><span style={label}>CLIENT</span><input placeholder="Name or business" value={recForm.client_name} onChange={(e) => setRecForm({ ...recForm, client_name: e.target.value })} style={input} /></div>
            <div><span style={label}>CLIENT EMAIL (FOR RECEIPTS)</span><input type="email" placeholder="client@example.com" value={recForm.client_email} onChange={(e) => setRecForm({ ...recForm, client_email: e.target.value })} style={input} /></div>
            <div><span style={label}>DESCRIPTION</span><input value={recForm.description} onChange={(e) => setRecForm({ ...recForm, description: e.target.value })} style={input} /></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><span style={label}>AMOUNT / MONTH ($)</span><input type="number" min="0" step="0.01" value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} style={input} /></div>
              <div><span style={label}>GST</span>{gstSelect(recForm.gst_rate, (v) => setRecForm({ ...recForm, gst_rate: v }))}</div>
            </div>
            <div><span style={label}>NEXT DUE DATE</span><input type="date" value={recForm.next_due_date} onChange={(e) => setRecForm({ ...recForm, next_due_date: e.target.value })} style={input} /></div>
            <div><span style={label}>NOTES</span><textarea rows={2} value={recForm.notes} onChange={(e) => setRecForm({ ...recForm, notes: e.target.value })} style={{ ...input, resize: "vertical" }} placeholder="Optional…" /></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><span style={label}>STRIPE SUBSCRIPTION ID (OPTIONAL)</span><input placeholder="sub_… (test mode first)" value={recForm.stripe_subscription_id} onChange={(e) => setRecForm({ ...recForm, stripe_subscription_id: e.target.value })} style={input} /></div>
              <div><span style={label}>STRIPE CUSTOMER ID (OPTIONAL)</span><input placeholder="cus_…" value={recForm.stripe_customer_id} onChange={(e) => setRecForm({ ...recForm, stripe_customer_id: e.target.value })} style={input} /></div>
            </div>
            <button onClick={createRecurring} disabled={busy === "rec-create"} style={btn}>Add recurring payment ✓</button>
          </div>
          <div style={{ marginTop: 18 }}>
            {recurring.length === 0 ? <p style={{ color: "#7a7794", fontSize: 14 }}>No recurring clients yet — add your first $49/$99/$149 plan above.</p>
              : recurring.map((r) => (
                <div key={r.id} style={{ background: r.overdue ? "#fef2f2" : "#f9f8ff", border: `1px solid ${r.overdue ? "#fecaca" : "#e6e4f5"}`, borderRadius: 14, padding: "13px 16px", marginBottom: 10, opacity: (r.status || (r.active ? "active" : "paused")) === "active" ? 1 : 0.55 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                    <strong style={{ fontSize: 15 }}>{r.client_name}</strong>
                    <strong style={{ color: "#5a55d6", whiteSpace: "nowrap" }}>{cad(Number(r.amount) * (1 + Number(r.gst_rate || 0) / 100))}/mo</strong>
                  </div>
                  <div style={{ color: r.overdue ? "#dc2626" : "#7a7794", fontSize: 13, marginTop: 3, fontWeight: r.overdue ? 700 : 400 }}>
                    {r.description}{Number(r.gst_rate) > 0 ? ` · incl. GST ${r.gst_rate}%` : ""} · {(r.status || (r.active ? "active" : "paused")) === "active" ? `${r.overdue ? "⏰ overdue — was due" : "next due"} ${fmtDate(r.next_due_date)}` : (r.status === "cancelled" ? "🚫 cancelled" : "⏸ paused")}
                    {r.stripe_subscription_id ? ` · 🔗 Stripe ${stripeInfo?.mode === "sandbox" ? "🧪 test " : ""}${String(r.stripe_subscription_id).slice(0, 14)}…` : " · not linked to Stripe yet"}
                    {r.last_paid_at ? ` · last paid ${fmtDate(r.last_paid_at)}` : ""}
                    {r.client_email ? ` · ${r.client_email}` : ""}
                  </div>
                  {r.notes ? <div style={{ color: "#3d3a52", fontSize: 13, marginTop: 4 }}>{r.notes}</div> : null}
                  <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                    {(r.status || (r.active ? "active" : "paused")) === "active" ? <button onClick={() => recurringPaid(r)} disabled={busy === r.id + "paid"} style={{ ...small, border: "2px solid #16a34a", background: "#16a34a", color: "#fff" }}>✅ Mark paid + send receipt</button> : null}
                    <button onClick={() => editingRec === r.id ? (setEditingRec(null), setRecEdit(null)) : startRecEdit(r)} style={{ ...small, border: "2px solid #7570f5", background: editingRec === r.id ? "#7570f5" : "#fff", color: editingRec === r.id ? "#fff" : "#5a55d6" }}>✏️ Edit</button>
                    {r.status !== "cancelled" ? <button onClick={() => recurringToggleDelete(r, "toggle")} disabled={busy === r.id + "toggle"} style={{ ...small, border: "2px solid #7570f5", color: "#5a55d6" }}>{(r.status || (r.active ? "active" : "paused")) === "active" ? "⏸ Pause" : "▶️ Resume"}</button> : null}
                    <button onClick={() => recurringToggleDelete(r, "delete")} style={{ ...small, border: "2px solid #fca5a5", color: "#dc2626" }}>🗑 Delete</button>
                  </div>
                  {editingRec === r.id && recEdit ? (
                    <div style={editBox}>
                      <strong style={{ fontSize: 15 }}>✏️ Edit recurring payment</strong>
                      <div style={warnBox}>Changes apply to future cycles only — past invoices and receipts stay as they were.</div>
                      {leadSelect(recEdit, setRecEdit)}
                      <div><span style={label}>CLIENT</span><input value={recEdit.client_name} onChange={(e) => setRecEdit({ ...recEdit, client_name: e.target.value })} style={input} /></div>
                      <div><span style={label}>CLIENT EMAIL (FOR RECEIPTS)</span><input type="email" value={recEdit.client_email} onChange={(e) => setRecEdit({ ...recEdit, client_email: e.target.value })} style={input} /></div>
                      <div><span style={label}>DESCRIPTION</span><input value={recEdit.description} onChange={(e) => setRecEdit({ ...recEdit, description: e.target.value })} style={input} /></div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {PLANS.map(([name, price]) => (
                          <button key={name} onClick={() => setRecEdit({ ...recEdit, description: `${name} plan — monthly`, amount: String(price) })}
                            style={{ ...small, border: `2px solid ${Number(recEdit.amount) === price ? "#7570f5" : "#e6e4f5"}`, color: "#5a55d6", padding: "8px 16px" }}>{name} ${price}/mo</button>
                        ))}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div><span style={label}>AMOUNT / MONTH ($)</span><input type="number" min="0" step="0.01" value={recEdit.amount} onChange={(e) => setRecEdit({ ...recEdit, amount: e.target.value })} style={input} /></div>
                        <div><span style={label}>GST</span>{gstSelect(recEdit.gst_rate, (v) => setRecEdit({ ...recEdit, gst_rate: v }))}</div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div><span style={label}>NEXT DUE DATE</span><input type="date" value={recEdit.next_due_date} onChange={(e) => setRecEdit({ ...recEdit, next_due_date: e.target.value })} style={input} /></div>
                        <div><span style={label}>STATUS</span>
                          <select value={recEdit.status} onChange={(e) => setRecEdit({ ...recEdit, status: e.target.value })} style={input}>
                            <option value="active">▶️ Active</option>
                            <option value="paused">⏸ Paused</option>
                            <option value="cancelled">🚫 Cancelled</option>
                          </select></div>
                      </div>
                      <div style={{ background: "#f5f4ff", borderRadius: 12, padding: "12px 16px", fontSize: 14 }}>
                        Monthly total <strong>{cad(Number(recEdit.amount || 0) * (1 + Number(recEdit.gst_rate || 0) / 100))}</strong>
                        {Number(recEdit.gst_rate) > 0 ? ` (incl. GST ${recEdit.gst_rate}%)` : ""}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div><span style={label}>STRIPE SUBSCRIPTION ID</span><input placeholder="sub_… (🧪 test first)" value={recEdit.stripe_subscription_id} onChange={(e) => setRecEdit({ ...recEdit, stripe_subscription_id: e.target.value })} style={input} /></div>
                        <div><span style={label}>STRIPE CUSTOMER ID</span><input placeholder="cus_…" value={recEdit.stripe_customer_id} onChange={(e) => setRecEdit({ ...recEdit, stripe_customer_id: e.target.value })} style={input} /></div>
                      </div>
                      <div style={{ color: "#7a7794", fontSize: 13 }}>
                        {recEdit.stripe_subscription_id
                          ? stripeInfo?.configured
                            ? `🔗 Linked — Pause/Resume will call Stripe (${stripeInfo.mode === "sandbox" ? "🧪 sandbox/test" : "live"}). Editing status here only changes the local record; use Pause/Resume to sync Stripe.`
                            : "🔗 Subscription id saved, but STRIPE_SECRET_KEY isn't configured — Pause/Resume stays local until the (test) key is added in Vercel."
                          : "Not linked to Stripe yet — paste a test-mode sub_… id to enable Pause/Resume sync. Never mix live ids with a test key."}
                      </div>
                      <div><span style={label}>NOTES</span><textarea rows={2} value={recEdit.notes} onChange={(e) => setRecEdit({ ...recEdit, notes: e.target.value })} style={{ ...input, resize: "vertical" }} placeholder="Optional…" /></div>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={() => saveRecEdit(r)} disabled={busy === r.id + "edit"} style={{ ...btn, flex: 1 }}>Save changes ✓</button>
                        <button onClick={() => { setEditingRec(null); setRecEdit(null); }} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Cancel</button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
          </div>
        </section>

        <section style={card}>
          <h2 style={{ margin: "0 0 16px", fontSize: 19 }}>📄 New invoice</h2>
          <div style={{ display: "grid", gap: 12 }}>
            {leadSelect(invForm, setInvForm)}
            <div><span style={label}>CLIENT</span><input placeholder="Name or business" value={invForm.client_name} onChange={(e) => setInvForm({ ...invForm, client_name: e.target.value })} style={input} /></div>
            <div><span style={label}>CLIENT EMAIL</span><input type="email" placeholder="client@example.com" value={invForm.client_email} onChange={(e) => setInvForm({ ...invForm, client_email: e.target.value })} style={input} /></div>
            <div><span style={label}>DESCRIPTION</span><input placeholder="e.g. Website build — flat fee" value={invForm.description} onChange={(e) => setInvForm({ ...invForm, description: e.target.value })} style={input} /></div>
            <div>
              <span style={label}>LINE ITEMS</span>
              {invForm.items.map((item: any, idx: number) => (
                <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 120px auto", gap: 8, marginBottom: 8 }}>
                  <input placeholder="Item description" value={item.description} style={input}
                    onChange={(e) => setInvForm({ ...invForm, items: invForm.items.map((x: any, i: number) => i === idx ? { ...x, description: e.target.value } : x) })} />
                  <input type="number" min="0" step="0.01" placeholder="0.00" value={item.amount} style={input}
                    onChange={(e) => setInvForm({ ...invForm, items: invForm.items.map((x: any, i: number) => i === idx ? { ...x, amount: e.target.value } : x) })} />
                  <button onClick={() => setInvForm({ ...invForm, items: invForm.items.filter((_: any, i: number) => i !== idx) })}
                    disabled={invForm.items.length === 1} style={{ ...small, border: "2px solid #fca5a5", color: "#dc2626" }}>✕</button>
                </div>
              ))}
              <button onClick={() => setInvForm({ ...invForm, items: [...invForm.items, { description: "", amount: "" }] })}
                style={{ ...small, border: "2px solid #7570f5", color: "#5a55d6" }}>➕ Add line item</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><span style={label}>GST</span>{gstSelect(invForm.gst_rate, (v) => setInvForm({ ...invForm, gst_rate: v }))}</div>
              <div><span style={label}>DUE DATE</span><input type="date" value={invForm.due_date} onChange={(e) => setInvForm({ ...invForm, due_date: e.target.value })} style={input} /></div>
            </div>
            <div><span style={label}>NOTES</span><textarea rows={2} value={invForm.notes} onChange={(e) => setInvForm({ ...invForm, notes: e.target.value })} style={{ ...input, resize: "vertical" }} placeholder="Optional — shown on the invoice…" /></div>
            <div style={{ background: "#f5f4ff", borderRadius: 12, padding: "12px 16px", fontSize: 14 }}>
              Subtotal {cad(invSubtotal)}{Number(invForm.gst_rate) > 0 ? ` · GST ${cad(invTotal - invSubtotal)}` : ""} · <strong>Total {cad(invTotal)}</strong>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => createInvoice(true)} disabled={busy === "create"} style={{ ...btn, flex: 1 }}>Create + email invoice 📧</button>
              <button onClick={() => createInvoice(false)} disabled={busy === "create"} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Save draft</button>
            </div>
          </div>
        </section>
      </div>

      <section style={card}>
        <h2 style={{ margin: "0 0 16px", fontSize: 19 }}>Invoices</h2>
        {invoices.length === 0 ? <p style={{ color: "#7a7794" }}>No invoices yet — create one above, or mark a recurring payment paid and one is generated automatically.</p>
          : invoices.map((inv) => (
            <div key={inv.id} style={{ background: inv.effective_status === "overdue" ? "#fef2f2" : "#f9f8ff", border: `1px solid ${inv.effective_status === "overdue" ? "#fecaca" : "#e6e4f5"}`, borderRadius: 14, padding: "13px 16px", marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <strong style={{ fontSize: 15 }}>{inv.invoice_number} · {inv.client_name} {badge(inv.effective_status)}</strong>
                <strong style={{ color: "#5a55d6", whiteSpace: "nowrap" }}>{cad(inv.total)}</strong>
              </div>
              <div style={{ color: "#7a7794", fontSize: 13, marginTop: 3 }}>
                {inv.description || "—"}{Number(inv.gst_rate) > 0 ? ` · incl. GST ${inv.gst_rate}% (${cad(inv.gst_amount)})` : ""}
                {" "}· issued {fmtDate(inv.issue_date)}{inv.due_date ? ` · due ${fmtDate(inv.due_date)}` : ""}
                {inv.status === "paid" ? ` · paid ${fmtDate(inv.paid_at)}${inv.payment_method ? ` via ${inv.payment_method}` : ""}${inv.receipt_sent_at ? " · 🧾 receipt sent" : " · receipt not sent"}` : ""}
                {inv.recurring_id ? " · 🔁 recurring" : ""}
                {inv.client_email ? ` · ${inv.client_email}` : ""}
              </div>
              {inv.notes ? <div style={{ color: "#3d3a52", fontSize: 13, marginTop: 4 }}>{inv.notes}</div> : null}
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                {["draft", "sent", "overdue"].includes(inv.effective_status) ? (
                  <>
                    <button onClick={() => invoiceAction(inv, "send")} disabled={busy === inv.id + "send"} style={{ ...small, border: "2px solid #7570f5", color: "#5a55d6" }}>
                      📧 {inv.effective_status === "draft" ? "Email invoice" : "Resend invoice"}
                    </button>
                    <button onClick={() => invoiceAction(inv, "mark_paid")} disabled={busy === inv.id + "mark_paid"} style={{ ...small, border: "2px solid #16a34a", background: "#16a34a", color: "#fff" }}>
                      ✅ Mark paid + send receipt
                    </button>
                    <button onClick={() => voidOrDelete(inv, "void")} style={{ ...small, border: "2px solid #d1d5db", color: "#6b7280" }}>🚫 Void</button>
                  </>
                ) : null}
                <button onClick={() => editingInv === inv.id ? (setEditingInv(null), setInvEdit(null)) : startInvEdit(inv)}
                  style={{ ...small, border: "2px solid #7570f5", background: editingInv === inv.id ? "#7570f5" : "#fff", color: editingInv === inv.id ? "#fff" : "#5a55d6" }}>
                  ✏️ {inv.status === "paid" ? "Edit notes / method / total" : inv.status === "void" ? "Edit notes" : "Edit"}
                </button>
                {inv.status === "paid" ? (
                  <>
                    <button onClick={() => invoiceAction(inv, "resend_receipt")} disabled={busy === inv.id + "resend_receipt"} style={{ ...small, border: "2px solid #16a34a", color: "#16a34a" }}>🧾 Resend receipt</button>
                    <button onClick={() => voidOrDelete(inv, "void")} disabled={busy === inv.id + "void"} style={{ ...small, border: "2px solid #d1d5db", color: "#6b7280" }}>🚫 Void + remove income</button>
                  </>
                ) : null}
                <button onClick={() => voidOrDelete(inv, "delete")} disabled={busy === inv.id + "delete"} style={{ ...small, border: "2px solid #fca5a5", color: "#dc2626" }}>🗑 Delete{inv.status === "paid" ? " + income" : ""}</button>
              </div>
              {editingInv === inv.id && invEdit ? (
                <div style={editBox}>
                  <strong style={{ fontSize: 15 }}>✏️ Edit {inv.invoice_number}</strong>
                  {inv.status === "paid" ? (
                    <>
                      <div style={warnBox}>⚠️ Paid invoice — client and line items are locked. Notes, payment method and a corrected total can be fixed; method + total also update the linked bookkeeping entry so totals always match. Resend the receipt if the client needs an updated copy.</div>
                      <div><span style={label}>CORRECTED TOTAL (CAD $)</span>
                        <input type="number" min="0" step="0.01" value={invEdit.corrected_total} onChange={(e) => setInvEdit({ ...invEdit, corrected_total: e.target.value })} style={input} /></div>
                      <div><span style={label}>PAYMENT METHOD</span>
                        <select value={invEdit.payment_method} onChange={(e) => setInvEdit({ ...invEdit, payment_method: e.target.value })} style={input}>
                          {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select></div>
                    </>
                  ) : inv.status === "void" ? (
                    <div style={warnBox}>⚠️ Void invoice — only notes can be edited.</div>
                  ) : (
                    <>
                      {inv.status === "sent" ? <div style={warnBox}>⚠️ This invoice was already emailed — saving changes won't notify the client. Resend the invoice afterwards if amounts or details changed.</div> : null}
                      {leadSelect(invEdit, setInvEdit)}
                      <div><span style={label}>CLIENT</span><input value={invEdit.client_name} onChange={(e) => setInvEdit({ ...invEdit, client_name: e.target.value })} style={input} /></div>
                      <div><span style={label}>CLIENT EMAIL</span><input type="email" value={invEdit.client_email} onChange={(e) => setInvEdit({ ...invEdit, client_email: e.target.value })} style={input} /></div>
                      <div><span style={label}>DESCRIPTION</span><input value={invEdit.description} onChange={(e) => setInvEdit({ ...invEdit, description: e.target.value })} style={input} /></div>
                      <div>
                        <span style={label}>LINE ITEMS</span>
                        {invEdit.items.map((item: any, idx: number) => (
                          <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 120px auto", gap: 8, marginBottom: 8 }}>
                            <input placeholder="Item description" value={item.description} style={input}
                              onChange={(e) => setInvEdit({ ...invEdit, items: invEdit.items.map((x: any, i: number) => i === idx ? { ...x, description: e.target.value } : x) })} />
                            <input type="number" min="0" step="0.01" placeholder="0.00" value={item.amount} style={input}
                              onChange={(e) => setInvEdit({ ...invEdit, items: invEdit.items.map((x: any, i: number) => i === idx ? { ...x, amount: e.target.value } : x) })} />
                            <button onClick={() => setInvEdit({ ...invEdit, items: invEdit.items.filter((_: any, i: number) => i !== idx) })}
                              disabled={invEdit.items.length === 1} style={{ ...small, border: "2px solid #fca5a5", color: "#dc2626" }}>✕</button>
                          </div>
                        ))}
                        <button onClick={() => setInvEdit({ ...invEdit, items: [...invEdit.items, { description: "", amount: "" }] })}
                          style={{ ...small, border: "2px solid #7570f5", color: "#5a55d6" }}>➕ Add line item</button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div><span style={label}>GST</span>{gstSelect(invEdit.gst_rate, (v) => setInvEdit({ ...invEdit, gst_rate: v }))}</div>
                        <div><span style={label}>ISSUE DATE</span><input type="date" value={invEdit.issue_date} onChange={(e) => setInvEdit({ ...invEdit, issue_date: e.target.value })} style={input} /></div>
                      </div>
                      <div><span style={label}>DUE DATE</span><input type="date" value={invEdit.due_date} onChange={(e) => setInvEdit({ ...invEdit, due_date: e.target.value })} style={input} /></div>
                      <div style={{ background: "#f5f4ff", borderRadius: 12, padding: "12px 16px", fontSize: 14 }}>
                        {(() => { const sub = invEdit.items.reduce((s: number, i: any) => s + (Number(i.amount) || 0), 0); const tot = sub * (1 + Number(invEdit.gst_rate || 0) / 100);
                          return <>Subtotal {cad(sub)}{Number(invEdit.gst_rate) > 0 ? ` · GST ${cad(tot - sub)}` : ""} · <strong>Total {cad(tot)}</strong></>; })()}
                      </div>
                    </>
                  )}
                  <div><span style={label}>NOTES</span><textarea rows={2} value={invEdit.notes} onChange={(e) => setInvEdit({ ...invEdit, notes: e.target.value })} style={{ ...input, resize: "vertical" }} placeholder="Optional…" /></div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => saveInvEdit(inv)} disabled={busy === inv.id + "edit"} style={{ ...btn, flex: 1 }}>Save changes ✓</button>
                    <button onClick={() => { setEditingInv(null); setInvEdit(null); }} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Cancel</button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
      </section>
    </div>
  );
}
