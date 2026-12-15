"use client";
import { useEffect, useState } from "react";

const card: React.CSSProperties = { background: "#fff", borderRadius: 18, padding: 22, boxShadow: "0 6px 24px rgba(23,20,46,.07)" };
const input: React.CSSProperties = { width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid #e6e4f5", fontSize: 15, boxSizing: "border-box", background: "#fff", color: "#17142e" };
const btn: React.CSSProperties = { background: "#7570f5", color: "#fff", border: 0, borderRadius: 999, padding: "11px 22px", fontWeight: 700, cursor: "pointer", fontSize: 15 };
const small: React.CSSProperties = { borderRadius: 999, padding: "6px 14px", fontWeight: 700, cursor: "pointer", fontSize: 13, background: "#fff" };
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

export default function Invoices({ api, leads, setMsg, onPaid }: {
  api: (path: string, opts?: RequestInit) => Promise<any>;
  leads: any[]; setMsg: (m: string) => void; onPaid: () => void;
}) {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invSummary, setInvSummary] = useState<any>(null);
  const [recurring, setRecurring] = useState<any[]>([]);
  const [recSummary, setRecSummary] = useState<any>(null);
  const [busy, setBusy] = useState("");
  const [method, setMethod] = useState("Interac e-Transfer");
  const [invForm, setInvForm] = useState<any>({
    lead_id: "", client_name: "", client_email: "", description: "",
    items: [{ description: "", amount: "" }], gst_rate: 0, due_date: plusDays(14), notes: "",
  });
  const [recForm, setRecForm] = useState<any>({
    lead_id: "", client_name: "", client_email: "", description: "Growth plan — monthly",
    amount: "99", gst_rate: 0, next_due_date: today(),
  });

  async function load() {
    try {
      const [i, r] = await Promise.all([api("/api/admin/invoices"), api("/api/admin/recurring")]);
      setInvoices(i.invoices); setInvSummary(i.summary);
      setRecurring(r.recurring); setRecSummary(r.summary);
    } catch (e: any) {
      if (e.message !== "unauthorized") {
        setMsg(e.message.includes("invoices") || e.message.includes("recurring")
          ? "Invoices not set up yet — run supabase/invoices.sql in Supabase SQL Editor."
          : e.message);
      }
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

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
    if (action === "send" && !inv.client_email) { setMsg("No client email on this invoice — add one first (delete + recreate, or edit in Supabase)."); return; }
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
      ? `Void invoice ${inv.invoice_number}? It stays on record but can't be paid.`
      : `Delete invoice ${inv.invoice_number} permanently?`)) return;
    setBusy(inv.id + kind);
    try {
      if (kind === "void") await api("/api/admin/invoices", { method: "PATCH", body: JSON.stringify({ id: inv.id, status: "void" }) });
      else await api("/api/admin/invoices", { method: "DELETE", body: JSON.stringify({ id: inv.id }) });
      setMsg(kind === "void" ? "Invoice voided ✓" : "Invoice deleted ✓");
      await load();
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
      setRecForm({ lead_id: "", client_name: "", client_email: "", description: "Growth plan — monthly", amount: "99", gst_rate: 0, next_due_date: today() });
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
    if (kind === "delete" && !window.confirm(`Delete recurring payment for ${rec.client_name}? Past invoices/receipts stay.`)) return;
    setBusy(rec.id + kind);
    try {
      if (kind === "toggle") await api("/api/admin/recurring", { method: "PATCH", body: JSON.stringify({ id: rec.id, active: !rec.active }) });
      else await api("/api/admin/recurring", { method: "DELETE", body: JSON.stringify({ id: rec.id }) });
      setMsg(kind === "delete" ? "Recurring payment deleted ✓" : rec.active ? "Paused ✓" : "Resumed ✓");
      await load();
    } catch (e: any) { setMsg(e.message); }
    setBusy("");
  }

  const gstSelect = (value: any, onChange: (v: number) => void) => (
    <select value={value} onChange={(e) => onChange(Number(e.target.value))} style={input}>
      <option value={0}>No GST (0%)</option>
      <option value={5}>GST 5%</option>
    </select>
  );
  const leadSelect = (form: any, setForm: any) => leads.length ? (
    <div><span style={label}>LINK TO LEAD (OPTIONAL)</span>
      <select value={form.lead_id} onChange={(e) => pickLead(form, setForm, e.target.value)} style={input}>
        <option value="">Not linked</option>
        {leads.map((l) => <option key={l.id} value={l.id}>{l.business} — {l.name}</option>)}
      </select></div>
  ) : null;

  return (
    <div style={{ marginTop: 22 }}>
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
            <button onClick={createRecurring} disabled={busy === "rec-create"} style={btn}>Add recurring payment ✓</button>
          </div>
          <div style={{ marginTop: 18 }}>
            {recurring.length === 0 ? <p style={{ color: "#7a7794", fontSize: 14 }}>No recurring clients yet — add your first $49/$99/$149 plan above.</p>
              : recurring.map((r) => (
                <div key={r.id} style={{ background: r.overdue ? "#fef2f2" : "#f9f8ff", border: `1px solid ${r.overdue ? "#fecaca" : "#e6e4f5"}`, borderRadius: 14, padding: "13px 16px", marginBottom: 10, opacity: r.active ? 1 : 0.55 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                    <strong style={{ fontSize: 15 }}>{r.client_name}</strong>
                    <strong style={{ color: "#5a55d6", whiteSpace: "nowrap" }}>{cad(Number(r.amount) * (1 + Number(r.gst_rate || 0) / 100))}/mo</strong>
                  </div>
                  <div style={{ color: r.overdue ? "#dc2626" : "#7a7794", fontSize: 13, marginTop: 3, fontWeight: r.overdue ? 700 : 400 }}>
                    {r.description}{Number(r.gst_rate) > 0 ? ` · incl. GST ${r.gst_rate}%` : ""} · {r.active ? `${r.overdue ? "⏰ overdue — was due" : "next due"} ${fmtDate(r.next_due_date)}` : "⏸ paused"}
                    {r.last_paid_at ? ` · last paid ${fmtDate(r.last_paid_at)}` : ""}
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                    {r.active ? <button onClick={() => recurringPaid(r)} disabled={busy === r.id + "paid"} style={{ ...small, border: "2px solid #16a34a", background: "#16a34a", color: "#fff" }}>✅ Mark paid + send receipt</button> : null}
                    <button onClick={() => recurringToggleDelete(r, "toggle")} style={{ ...small, border: "2px solid #7570f5", color: "#5a55d6" }}>{r.active ? "⏸ Pause" : "▶️ Resume"}</button>
                    <button onClick={() => recurringToggleDelete(r, "delete")} style={{ ...small, border: "2px solid #fca5a5", color: "#dc2626" }}>🗑 Delete</button>
                  </div>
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
              </div>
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
                {inv.status === "paid" ? (
                  <button onClick={() => invoiceAction(inv, "resend_receipt")} disabled={busy === inv.id + "resend_receipt"} style={{ ...small, border: "2px solid #16a34a", color: "#16a34a" }}>🧾 Resend receipt</button>
                ) : null}
                {inv.status !== "paid" ? (
                  <button onClick={() => voidOrDelete(inv, "delete")} style={{ ...small, border: "2px solid #fca5a5", color: "#dc2626" }}>🗑 Delete</button>
                ) : null}
              </div>
            </div>
          ))}
      </section>
    </div>
  );
}
