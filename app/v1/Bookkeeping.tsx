"use client";
import { useEffect, useMemo, useState } from "react";
import Invoices from "./Invoices";

type Tx = any;
const card: React.CSSProperties = { background: "#fff", borderRadius: 18, padding: 22, boxShadow: "0 6px 24px rgba(23,20,46,.07)" };
const input: React.CSSProperties = { width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid #e6e4f5", fontSize: 15, boxSizing: "border-box", background: "#fff", color: "#17142e" };
const btn: React.CSSProperties = { background: "#7570f5", color: "#fff", border: 0, borderRadius: 999, padding: "11px 22px", fontWeight: 700, cursor: "pointer", fontSize: 15 };
const label: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: "#7a7794", display: "block", marginBottom: 6 };

const CATEGORIES: Record<string, string[]> = {
  income: ["Website plan", "Flat fee", "Hosting", "Other"],
  expense: ["Software", "Domain", "Hosting", "Ads", "Transport", "Other"],
};
const METHODS = ["Interac e-Transfer", "Card", "Stripe", "Cash", "Bank transfer", "Other"];
const cad = (n: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(n) || 0);
const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (ym: string) => new Date(ym + "-02T00:00:00").toLocaleDateString("en-CA", { month: "short", year: "numeric" });

export default function Bookkeeping({ api, leads, setMsg, subtab = "transactions", onSubtab }: { api: (path: string, opts?: RequestInit) => Promise<any>; leads: any[]; setMsg: (m: string) => void; subtab?: "transactions" | "invoices"; onSubtab?: (s: "transactions" | "invoices") => void }) {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ type: "income", category: "Website plan", description: "", amount: "", date: today(), client_name: "", lead_id: "", payment_method: "Interac e-Transfer", recurring: false, notes: "" });

  async function load() {
    try {
      const d = await api("/api/admin/transactions");
      setTxs(d.transactions); setSummary(d.summary);
    } catch (e: any) {
      if (e.message !== "unauthorized") setMsg(e.message.includes("transactions") ? "Bookkeeping table not set up yet — run supabase/bookkeeping.sql in Supabase SQL Editor." : e.message);
    }
    setLoading(false);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  function setType(type: string) {
    setForm((f: any) => ({ ...f, type, category: CATEGORIES[type][0] }));
  }
  function resetForm() {
    setEditing(null);
    setForm({ type: "income", category: "Website plan", description: "", amount: "", date: today(), client_name: "", lead_id: "", payment_method: "Interac e-Transfer", recurring: false, notes: "" });
  }
  const [saving, setSaving] = useState(false);
  const [invRefresh, setInvRefresh] = useState(0);
  async function save() {
    if (form.amount === "" || !Number.isFinite(Number(form.amount)) || Number(form.amount) < 0) { setMsg("Enter a valid amount first."); return; }
    if (!form.date) { setMsg("Enter the date."); return; }
    const linkedTx = editing ? txs.find((t) => t.id === editing) : null;
    if (linkedTx?.linked_invoice?.status === "paid" &&
        (Number(form.amount) !== Number(linkedTx.amount) || form.type !== linkedTx.type)) {
      if (!window.confirm(`⚠️ This is the payment for paid invoice ${linkedTx.linked_invoice.invoice_number}.\n\nSaving will also update that invoice's total to ${cad(Number(form.amount))} so bookkeeping and the invoice stay in sync. The client is NOT emailed — resend the receipt if they need an updated copy.\n\nContinue?`)) return;
    }
    setSaving(true);
    const payload = { ...form, amount: Number(form.amount), lead_id: form.lead_id || null, client_name: form.client_name || null, notes: form.notes || null };
    try {
      if (editing) await api("/api/admin/transactions", { method: "PATCH", body: JSON.stringify({ id: editing, ...payload }) });
      else await api("/api/admin/transactions", { method: "POST", body: JSON.stringify(payload) });
      setMsg(editing ? "Transaction updated ✓ (linked invoice synced if any)" : form.type === "income" ? "Payment recorded ✓" : "Expense recorded ✓");
      resetForm(); await load(); setInvRefresh((n) => n + 1);
    } catch (e: any) { setMsg(e.message); }
    setSaving(false);
  }
  function edit(t: Tx) {
    setEditing(t.id);
    setForm({ type: t.type, category: t.category, description: t.description || "", amount: String(t.amount), date: String(t.date).slice(0, 10), client_name: t.client_name || "", lead_id: t.lead_id || "", payment_method: t.payment_method || "Other", recurring: Boolean(t.recurring), notes: t.notes || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function remove(t: Tx) {
    const inv = t.linked_invoice;
    const warn = inv?.status === "paid"
      ? `⚠️ This ${cad(t.amount)} is the payment for PAID invoice ${inv.invoice_number}.\n\nDeleting it will also:\n• revert ${inv.invoice_number} to unpaid (sent/overdue)\n• clear its paid date, method and receipt record\n• roll back the recurring cycle if it was one\n\nThe receipt email already sent stays in email history. This cannot be undone.`
      : `Delete this ${t.type} of ${cad(t.amount)} (${t.description || t.category})? This cannot be undone.`;
    if (!window.confirm(warn)) return;
    try {
      const d = await api("/api/admin/transactions", { method: "DELETE", body: JSON.stringify({ id: t.id }) });
      const reverted = (d.revertedInvoices || []).map((i: any) => i.invoice_number).join(", ");
      setMsg(reverted ? `Transaction deleted ✓ Invoice ${reverted} reverted to unpaid.` : "Transaction deleted ✓");
      await load(); setInvRefresh((n) => n + 1);
    } catch (e: any) { setMsg(e.message); }
  }

  const months = useMemo(() => Array.from(new Set(txs.map((t) => String(t.date).slice(0, 7)))).sort().reverse(), [txs]);
  const filtered = txs.filter((t) =>
    (monthFilter === "all" || String(t.date).slice(0, 7) === monthFilter) &&
    (typeFilter === "all" || t.type === typeFilter) &&
    (`${t.description} ${t.category} ${t.client_name || ""} ${t.payment_method || ""}`.toLowerCase().includes(search.toLowerCase()))
  );
  const chart = (summary?.byMonth || []).slice(-6);
  const chartMax = Math.max(1, ...chart.flatMap((m: any) => [m.income, m.expense]));

  return (
    <div>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 14, marginBottom: 22 }}>
        {[
          ["💵 Income this month", cad(summary?.incomeMonth || 0), "#16a34a"],
          ["🧾 Expenses this month", cad(summary?.expenseMonth || 0), "#dc2626"],
          ["⚖️ Net this month", cad(summary?.netMonth || 0), (summary?.netMonth || 0) >= 0 ? "#16a34a" : "#dc2626"],
          ["🏦 All-time net", cad(summary?.netAll || 0), (summary?.netAll || 0) >= 0 ? "#5a55d6" : "#dc2626"],
        ].map(([l, v, c]) => (
          <div key={l as string} style={card}>
            <div style={{ color: "#7a7794", fontSize: 13, fontWeight: 700 }}>{l}</div>
            <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4, color: c as string }}>{v}</div>
          </div>
        ))}
      </section>

      <div style={{ display: "flex", gap: 8, marginBottom: 22, flexWrap: "wrap" }} role="tablist" aria-label="Bookkeeping section">
        {([["transactions", "💵 Transactions"], ["invoices", "📄 Invoices & recurring"]] as const).map(([t, l]) => (
          <button key={t} role="tab" aria-selected={subtab === t} onClick={() => onSubtab?.(t)} style={{ borderRadius: 999, padding: "10px 22px", fontWeight: 700, cursor: "pointer", fontSize: 14, border: "2px solid #7570f5", background: subtab === t ? "#7570f5" : "#fff", color: subtab === t ? "#fff" : "#5a55d6" }}>{l}</button>
        ))}
      </div>

      {subtab === "invoices" ? <Invoices api={api} leads={leads} setMsg={setMsg} onPaid={load} refreshKey={invRefresh} /> : (<>
      {chart.length ? (
        <section style={{ ...card, marginBottom: 22 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 19 }}>📈 Last {chart.length} month{chart.length > 1 ? "s" : ""}</h2>
          <p style={{ color: "#7a7794", fontSize: 13, margin: "0 0 16px" }}><span style={{ color: "#16a34a", fontWeight: 700 }}>■ Income</span>{"  "}<span style={{ color: "#f87171", fontWeight: 700 }}>■ Expenses</span></p>
          <div style={{ display: "flex", gap: 18, alignItems: "flex-end", overflowX: "auto", paddingBottom: 4 }}>
            {chart.map((m: any) => (
              <div key={m.month} style={{ textAlign: "center", minWidth: 74 }}>
                <div style={{ display: "flex", gap: 5, alignItems: "flex-end", justifyContent: "center", height: 130 }}>
                  <div title={`Income ${cad(m.income)}`} style={{ width: 24, height: Math.max(3, (m.income / chartMax) * 130), background: "#16a34a", borderRadius: "6px 6px 0 0" }} />
                  <div title={`Expenses ${cad(m.expense)}`} style={{ width: 24, height: Math.max(3, (m.expense / chartMax) * 130), background: "#f87171", borderRadius: "6px 6px 0 0" }} />
                </div>
                <div style={{ fontSize: 12, color: "#7a7794", fontWeight: 700, marginTop: 8 }}>{monthLabel(m.month)}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: m.net >= 0 ? "#16a34a" : "#dc2626" }}>{cad(m.net)}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(330px,1fr))", gap: 18, alignItems: "start" }}>
        <section style={card}>
          <h2 style={{ margin: "0 0 16px", fontSize: 19 }}>{editing ? "✏️ Edit transaction" : "➕ Record payment / expense"}</h2>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {[["income", "💵 Payment received"], ["expense", "🧾 Expense"]].map(([t, l]) => (
              <button key={t} onClick={() => setType(t)} style={{ flex: 1, borderRadius: 999, padding: "10px 8px", fontWeight: 700, cursor: "pointer", border: `2px solid ${t === "income" ? "#16a34a" : "#dc2626"}`, background: form.type === t ? (t === "income" ? "#16a34a" : "#dc2626") : "#fff", color: form.type === t ? "#fff" : "#3d3a52", fontSize: 14 }}>{l}</button>
            ))}
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            <div><span style={label}>AMOUNT (CAD $)</span><input type="number" min="0" step="0.01" placeholder="49.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} style={input} /></div>
            <div><span style={label}>CATEGORY</span>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={input}>
                {CATEGORIES[form.type].map((c) => <option key={c} value={c}>{c}</option>)}
                {!CATEGORIES[form.type].includes(form.category) ? <option value={form.category}>{form.category}</option> : null}
              </select></div>
            <div><span style={label}>DESCRIPTION</span><input placeholder={form.type === "income" ? "e.g. Growth plan — December" : "e.g. Domain renewal"} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={input} /></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><span style={label}>DATE</span><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={input} /></div>
              <div><span style={label}>METHOD</span>
                <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} style={input}>
                  {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select></div>
            </div>
            <div><span style={label}>{form.type === "income" ? "CLIENT" : "PAID TO / FOR"}</span><input placeholder="Name or business" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} style={input} /></div>
            {leads.length ? (
              <div><span style={label}>LINK TO LEAD (OPTIONAL)</span>
                <select value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })} style={input}>
                  <option value="">Not linked</option>
                  {leads.map((l) => <option key={l.id} value={l.id}>{l.business} — {l.name}</option>)}
                </select></div>
            ) : null}
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} /> 🔁 Recurring monthly
            </label>
            <div><span style={label}>NOTES</span><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ ...input, resize: "vertical" }} placeholder="Optional…" /></div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={save} disabled={saving} style={{ ...btn, flex: 1, opacity: saving ? 0.6 : 1 }}>{editing ? "Save changes" : form.type === "income" ? "Record payment ✓" : "Record expense ✓"}</button>
              {editing ? <button onClick={resetForm} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Cancel</button> : null}
            </div>
          </div>
        </section>

        <section style={card}>
          <h2 style={{ margin: "0 0 16px", fontSize: 19 }}>Transactions</h2>
          <input placeholder="🔎 Search description, client, category…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...input, marginBottom: 10 }} />
          <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
            <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} style={input}>
              <option value="all">All months</option>
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={input}>
              <option value="all">Income + expenses</option>
              <option value="income">Income only</option>
              <option value="expense">Expenses only</option>
            </select>
          </div>
          {loading ? <p style={{ color: "#7a7794" }}>Loading…</p>
            : filtered.length === 0 ? <p style={{ color: "#7a7794" }}>No transactions yet — record your first payment or expense on the left.</p>
            : filtered.map((t) => (
              <div key={t.id} style={{ background: editing === t.id ? "#f5f4ff" : "#f9f8ff", border: `2px solid ${editing === t.id ? "#7570f5" : "#e6e4f5"}`, borderRadius: 14, padding: "13px 16px", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                  <strong style={{ fontSize: 15 }}>{t.description || t.category}</strong>
                  <strong style={{ color: t.type === "income" ? "#16a34a" : "#dc2626", whiteSpace: "nowrap" }}>{t.type === "income" ? "+" : "−"}{cad(t.amount)}</strong>
                </div>
                <div style={{ color: "#7a7794", fontSize: 13, marginTop: 3 }}>
                  {new Date(String(t.date) + "T00:00:00").toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })} · {t.category}
                  {t.client_name ? ` · ${t.client_name}` : ""}{t.payment_method ? ` · ${t.payment_method}` : ""}{t.recurring ? " · 🔁 monthly" : ""}{t.linked_invoice ? ` · 🧾 ${t.linked_invoice.invoice_number} (${t.linked_invoice.status})` : ""}
                </div>
                {t.notes ? <div style={{ color: "#3d3a52", fontSize: 13, marginTop: 4 }}>{t.notes}</div> : null}
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button onClick={() => editing === t.id ? resetForm() : edit(t)} style={{ borderRadius: 999, padding: "6px 16px", fontWeight: 700, cursor: "pointer", border: "2px solid #7570f5", background: editing === t.id ? "#7570f5" : "#fff", color: editing === t.id ? "#fff" : "#5a55d6", fontSize: 13 }}>{editing === t.id ? "✏️ Editing — cancel" : "✏️ Edit"}</button>
                  <button onClick={() => remove(t)} style={{ borderRadius: 999, padding: "6px 16px", fontWeight: 700, cursor: "pointer", border: "2px solid #fca5a5", background: "#fff", color: "#dc2626", fontSize: 13 }}>🗑 Delete</button>
                </div>
              </div>
            ))}
        </section>
      </div>

      </>)}
    </div>
  );
}
