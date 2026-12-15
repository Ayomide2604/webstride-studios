"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "../lib/supabaseBrowser";
import { adminTemplates, fillTemplate, leadStatuses, outboundTemplateIds } from "../lib/adminTemplates";
import Bookkeeping from "./Bookkeeping";

type Lead = any;
const statusColors: Record<string, string> = {
  new: "#7570f5", contacted: "#f59e0b", quote_sent: "#0ea5e9", won: "#16a34a", lost: "#9ca3af",
};
const card: React.CSSProperties = { background: "#fff", borderRadius: 18, padding: 22, boxShadow: "0 6px 24px rgba(23,20,46,.07)" };
const input: React.CSSProperties = { width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid #e6e4f5", fontSize: 15, boxSizing: "border-box", background: "#fff", color: "#17142e" };
const btn: React.CSSProperties = { background: "#7570f5", color: "#fff", border: 0, borderRadius: 999, padding: "11px 22px", fontWeight: 700, cursor: "pointer", fontSize: 15 };
const smallBtn: React.CSSProperties = { borderRadius: 999, padding: "6px 14px", fontWeight: 700, cursor: "pointer", fontSize: 13, border: "2px solid #7570f5", background: "#fff", color: "#5a55d6" };
const dangerBtn: React.CSSProperties = { ...smallBtn, border: "2px solid #dc2626", color: "#dc2626" };
const warnBox: React.CSSProperties = { background: "#fef2f2", border: "2px solid #dc2626", color: "#991b1b", borderRadius: 14, padding: "13px 16px", fontWeight: 700, fontSize: 15, lineHeight: 1.5 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Lead origin: contact_form (website) vs outbound_email (cold outreach).
const leadSources = ["contact_form", "outbound_email", "manual", "other"];
const sourceLabels: Record<string, string> = {
  contact_form: "🌐 Contact form", outbound_email: "📣 Outbound email", manual: "✏️ Manual", other: "• Other",
};
const sourceColors: Record<string, string> = {
  contact_form: "#0ea5e9", outbound_email: "#f59e0b", manual: "#7570f5", other: "#9ca3af",
};
const planOptions = ["Starter — $49/month", "Growth — $99/month", "Pro — $149/month", "Flat fee — $499 one-time"];
const emptyLeadForm = { name: "", business: "", email: "", phone: "", business_type: "", plan: "", estimate: "", source: "outbound_email", status: "contacted", message: "", notes: "" };
function leadSource(l: Lead) { return l.source || "contact_form"; }
function SourceBadge({ lead }: { lead: Lead }) {
  const s = leadSource(lead);
  return <span style={{ background: sourceColors[s] || "#9ca3af", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>{sourceLabels[s] || s}</span>;
}
function LeadFields({ form, setForm }: { form: any; setForm: (f: any) => void }) {
  const set = (k: string, v: string) => setForm({ ...form, [k]: v });
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <input placeholder="Business name *" value={form.business} onChange={(e) => set("business", e.target.value)} style={input} />
        <input placeholder="Contact name (edit once verified)" value={form.name} onChange={(e) => set("name", e.target.value)} style={input} />
        <input placeholder="Email *" value={form.email} onChange={(e) => set("email", e.target.value)} style={input} />
        <input placeholder="Phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} style={input} />
        <input placeholder="Business type / trade (e.g. plumbing)" value={form.business_type} onChange={(e) => set("business_type", e.target.value)} style={input} />
        <input placeholder="Estimate $ (optional)" inputMode="decimal" value={form.estimate} onChange={(e) => set("estimate", e.target.value)} style={input} />
        <select value={form.plan} onChange={(e) => set("plan", e.target.value)} style={input}>
          <option value="">No plan yet</option>
          {planOptions.map((pl) => <option key={pl} value={pl}>{pl}</option>)}
          {form.plan && !planOptions.includes(form.plan) ? <option value={form.plan}>{form.plan}</option> : null}
        </select>
        <select value={form.source} onChange={(e) => set("source", e.target.value)} style={input} aria-label="Lead source">
          {leadSources.map((s) => <option key={s} value={s}>{sourceLabels[s]}</option>)}
        </select>
        <select value={form.status} onChange={(e) => set("status", e.target.value)} style={input} aria-label="Lead status">
          {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <textarea placeholder="Message / hook (optional)" value={form.message} onChange={(e) => set("message", e.target.value)} rows={3} style={{ ...input, resize: "vertical" }} />
      <textarea placeholder="Private notes (optional)" value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} style={{ ...input, resize: "vertical" }} />
    </div>
  );
}
function suppressionWarning(entry: any) {
  const date = new Date(entry.created_at).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" });
  return entry.reason === "unsubscribe"
    ? `⛔ This email unsubscribed on ${date} — do not email again`
    : `⛔ This email is on the do-not-email list (${entry.reason}, ${date}) — do not email again`;
}

function EmailHistoryList({ emails, emptyText }: { emails: any[]; emptyText: string }) {
  const [openId, setOpenId] = useState("");
  if (!emails.length) return <p style={{ color: "#7a7794", margin: 0 }}>{emptyText}</p>;
  return (<div style={{ display: "grid", gap: 10 }}>
    {emails.map((e) => {
      const open = openId === e.id;
      const when = new Date(e.sent_at || e.created_at).toLocaleString("en-CA");
      return (
        <div key={e.id} style={{ background: "#f9f8ff", border: "1px solid #e6e4f5", borderRadius: 14, padding: "12px 16px" }}>
          <button onClick={() => setOpenId(open ? "" : e.id)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit", font: "inherit" }}>
            <strong>{open ? "▾ " : "▸ "}{e.subject}</strong>
            <div style={{ color: "#7a7794", fontSize: 13, marginTop: 3 }}>
              {e.business ? `${e.business} · ` : ""}{e.to_email || e.to}{e.template ? ` · ${e.template}` : ""} · {when}
            </div>
          </button>
          {open ? (
            <div style={{ marginTop: 12, borderTop: "1px solid #e6e4f5", paddingTop: 12, fontSize: 14, lineHeight: 1.65 }}>
              <div><strong>To:</strong> {e.to_email || e.to}</div>
              <div><strong>Subject:</strong> {e.subject}</div>
              <div><strong>Sent:</strong> {when}{e.template ? <> · <strong>Template:</strong> {e.template}</> : null}</div>
              <div style={{ background: "#fff", border: "1px solid #e6e4f5", borderRadius: 12, padding: "14px 16px", marginTop: 10, whiteSpace: "pre-wrap" }}>
                {e.body || "Body not stored for this email (sent before email-body history was enabled). Subject, recipient and date above are complete."}
              </div>
            </div>
          ) : null}
        </div>
      );
    })}
  </div>);
}

export default function Dashboard() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [statsLeads, setStatsLeads] = useState<Lead[]>([]);
  const [view, setView] = useState<"active" | "archived">("active");
  const [counts, setCounts] = useState({ active: 0, archived: 0 });
  const [busyId, setBusyId] = useState("");
  const [log, setLog] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState<any>({ ...emptyLeadForm });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({ ...emptyLeadForm });
  const [savingEdit, setSavingEdit] = useState(false);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState("");
  // compose
  const [templateId, setTemplateId] = useState("follow-up");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [preview, setPreview] = useState("");
  const [sending, setSending] = useState(false);
  // manual prospect variables for outbound templates (no lead needed)
  const [prospect, setProspect] = useState({ name: "", business: "", trade: "", city: "Edmonton", mockup_link: "" });
  const [tab, setTab] = useState<"leads" | "emails" | "bookkeeping">("leads");
  const [history, setHistory] = useState<any[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyWarning, setHistoryWarning] = useState("");
  const [leadEmails, setLeadEmails] = useState<any[]>([]);
  const [leadEmailsLoading, setLeadEmailsLoading] = useState(false);
  // suppression (do-not-email) list
  const [suppressions, setSuppressions] = useState<any[]>([]);
  const [suppressionHit, setSuppressionHit] = useState<any | null>(null);
  const [suppSearch, setSuppSearch] = useState("");
  const [suppForm, setSuppForm] = useState({ email: "", business: "", reason: "unsubscribe" });
  const suppressedByEmail = useMemo(() => {
    const m = new Map<string, any>();
    suppressions.forEach((e) => m.set(String(e.email).toLowerCase(), e));
    return m;
  }, [suppressions]);
  const toSuppressed = suppressionHit && suppressionHit.email === to.trim().toLowerCase() ? suppressionHit : null;

  async function api(path: string, opts: RequestInit = {}, tok = token) {
    const r = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}`, ...(opts.headers || {}) } });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401) { router.push("/v1/login"); throw new Error("unauthorized"); }
    if (!r.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function loadLeads(v: "active" | "archived" = view, tok = token) {
    const d = await api(`/api/admin/leads${v === "archived" ? "?archived=1" : ""}`, {}, tok);
    setLeads(d.leads); setLog(d.emailLog);
    if (d.counts) setCounts(d.counts);
    if (v === "active") setStatsLeads(d.leads);
    return d;
  }

  async function loadSuppressions(tok = token) {
    const d = await api("/api/admin/suppression", {}, tok);
    setSuppressions(d.suppressions || []);
    return d.suppressions || [];
  }
  async function loadHistory(q = historySearch, tok = token) {
    if (!tok) return;
    setHistoryLoading(true);
    try {
      const d = await api(`/api/admin/email-log?limit=500${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`, {}, tok);
      setHistory(d.emails || []); setHistoryWarning(d.warning || "");
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    setHistoryLoading(false);
  }
  async function loadLeadEmails(l: Lead, tok = token) {
    if (!tok || !l) { setLeadEmails([]); return; }
    setLeadEmailsLoading(true);
    try {
      const d = await api(`/api/admin/email-log?order=asc&limit=500&lead_id=${encodeURIComponent(l.id)}&email=${encodeURIComponent(l.email)}`, {}, tok);
      setLeadEmails(d.emails || []);
      if (d.warning) setHistoryWarning(d.warning);
    } catch { setLeadEmails([]); }
    setLeadEmailsLoading(false);
  }
  async function checkSuppression(email: string, tok = token) {
    const normalized = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalized) || !tok) { setSuppressionHit(null); return null; }
    const local = suppressedByEmail.get(normalized);
    if (local) { setSuppressionHit(local); return local; }
    try {
      const d = await api(`/api/admin/suppression?email=${encodeURIComponent(normalized)}`, {}, tok);
      setSuppressionHit(d.entry || null);
      return d.entry || null;
    } catch { return null; }
  }

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      if (!sb) { setMsg("Admin not configured: missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY."); return; }
      const { data } = await sb.auth.getSession();
      if (!data.session) { router.push("/v1/login"); return; }
      setToken(data.session.access_token);
      try {
        await loadLeads("active", data.session.access_token);
        await loadSuppressions(data.session.access_token);
        await loadHistory("", data.session.access_token);
      } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 864e5;
    return {
      total: counts.active,
      new: statsLeads.filter((l) => l.status === "new").length,
      week: statsLeads.filter((l) => new Date(l.created_at).getTime() > weekAgo).length,
      pipeline: statsLeads.filter((l) => !["won", "lost"].includes(l.status)).reduce((s, l) => s + (Number(l.estimate) || 0), 0),
      won: statsLeads.filter((l) => l.status === "won").length,
      archived: counts.archived,
    };
  }, [statsLeads, counts]);

  // Live composer warning: check the To address as it changes (debounced).
  useEffect(() => {
    if (!token) return;
    const normalized = to.trim().toLowerCase();
    if (!EMAIL_RE.test(normalized)) { setSuppressionHit(null); return; }
    const local = suppressedByEmail.get(normalized);
    if (local) { setSuppressionHit(local); return; }
    const t = setTimeout(() => { checkSuppression(normalized); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, token, suppressedByEmail]);

  useEffect(() => {
    if (!token || tab !== "emails") return;
    const t = setTimeout(() => { loadHistory(historySearch); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historySearch, tab, token]);

  const plans = useMemo(() => Array.from(new Set(leads.map((l) => l.plan).filter(Boolean))), [leads]);
  const filtered = leads.filter((l) =>
    (statusFilter === "all" || l.status === statusFilter) &&
    (planFilter === "all" || l.plan === planFilter) &&
    (sourceFilter === "all" || leadSource(l) === sourceFilter) &&
    (`${l.name} ${l.business} ${l.email} ${l.business_type || ""}`.toLowerCase().includes(search.toLowerCase()))
  );

  function pickLead(l: Lead) {
    setSelected(l); setNotes(l.notes || ""); setTo(l.email); setEditing(false);
    const p = { ...prospect, name: l.name || "", business: l.business || "", trade: l.business_type || l.type || prospect.trade };
    setProspect(p);
    applyTemplate(templateId, l, p);
    loadLeadEmails(l);
  }
  function applyTemplate(id: string, l: Lead | null = selected, p = prospect) {
    setTemplateId(id);
    setPreview("");
    if (id === "custom") { setSubject(""); setBody(""); return; }
    const t = adminTemplates.find((x) => x.id === id)!;
    const vars = {
      name: p.name || l?.name,
      business: p.business || l?.business,
      plan: l?.plan,
      estimate: l?.estimate ? `$${l.estimate}` : undefined,
      trade: p.trade || l?.business_type || l?.type,
      city: p.city,
      mockup_link: p.mockup_link,
    };
    setSubject(fillTemplate(t.subject, vars));
    setBody(fillTemplate(t.body, vars));
    setPreview("");
  }
  function updateProspect(field: string, value: string) {
    const p = { ...prospect, [field]: value };
    setProspect(p);
    // Re-fill the outbound template live as fields are typed.
    if (outboundTemplateIds.includes(templateId)) applyTemplate(templateId, selected, p);
  }
  function replyToLead(l: Lead) {
    setSelected(l); setNotes(l.notes || ""); setTo(l.email);
    setProspect({ ...prospect, name: l.name || "", business: l.business || "", trade: l.business_type || l.type || prospect.trade });
    setTemplateId("custom");
    setSubject(`Re: Your website enquiry — ${l.business}`);
    setBody(`Hi ${(l.name || "there").split(" ")[0]},\n\n\n\n— Michael\nWebstride Studios`);
    setPreview("");
    loadLeadEmails(l);
    document.getElementById("composer")?.scrollIntoView({ behavior: "smooth" });
  }
  function fillVariables() {
    const vars = {
      name: prospect.name || selected?.name,
      business: prospect.business || selected?.business,
      plan: selected?.plan,
      estimate: selected?.estimate ? `$${selected.estimate}` : undefined,
      trade: prospect.trade || selected?.business_type || selected?.type,
      city: prospect.city,
      mockup_link: prospect.mockup_link,
    };
    setSubject(fillTemplate(subject, vars));
    setBody(fillTemplate(body, vars));
    setPreview("");
  }
  async function updateLead(patch: any) {
    if (!selected) return;
    const d = await api("/api/admin/leads", { method: "PATCH", body: JSON.stringify({ id: selected.id, ...patch }) });
    setLeads((ls) => ls.map((l) => (l.id === d.lead.id ? d.lead : l)));
    setStatsLeads((ls) => ls.map((l) => (l.id === d.lead.id ? d.lead : l)));
    setSelected(d.lead); setMsg("Saved ✓");
  }
  async function addLead() {
    setAdding(true); setMsg("");
    try {
      const d = await api("/api/admin/leads", { method: "POST", body: JSON.stringify(addForm) });
      setLeads((ls) => [d.lead, ...ls]);
      setStatsLeads((ls) => [d.lead, ...ls]);
      setCounts((c) => ({ ...c, active: c.active + 1 }));
      setAddForm({ ...emptyLeadForm });
      setShowAdd(false);
      if (view !== "active") setView("active");
      pickLead(d.lead);
      setMsg(d.warning || `➕ Added ${d.lead.business} (${sourceLabels[leadSource(d.lead)] || leadSource(d.lead)})`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    setAdding(false);
  }
  function startEdit(l: Lead) {
    setEditForm({
      name: l.name || "", business: l.business || "", email: l.email || "", phone: l.phone || "",
      business_type: l.business_type || "", plan: l.plan || "",
      estimate: l.estimate ?? "", source: leadSource(l), status: l.status || "new",
      message: l.message || "", notes: l.notes || "",
    });
    setEditing(true);
  }
  async function saveEdit() {
    if (!selected) return;
    setSavingEdit(true); setMsg("");
    try {
      const d = await api("/api/admin/leads", { method: "PATCH", body: JSON.stringify({ id: selected.id, ...editForm }) });
      setLeads((ls) => ls.map((l) => (l.id === d.lead.id ? d.lead : l)));
      setStatsLeads((ls) => ls.map((l) => (l.id === d.lead.id ? d.lead : l)));
      setSelected(d.lead); setNotes(d.lead.notes || ""); setTo(d.lead.email);
      setEditing(false);
      setMsg(d.warning || `Saved ${d.lead.business} ✓`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    setSavingEdit(false);
  }
  async function switchView(v: "active" | "archived") {
    if (v === view) return;
    setView(v); setSelected(null); setMsg("");
    try { await loadLeads(v); } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
  }
  async function setArchived(l: Lead, archived: boolean) {
    setBusyId(l.id); setMsg("");
    try {
      const d = await api("/api/admin/leads", { method: "PATCH", body: JSON.stringify({ id: l.id, archived }) });
      setLeads((ls) => ls.filter((x) => x.id !== l.id));
      setStatsLeads((ls) => archived ? ls.filter((x) => x.id !== l.id) : [d.lead, ...ls.filter((x) => x.id !== l.id)]);
      setCounts((c) => archived
        ? { active: Math.max(0, c.active - 1), archived: c.archived + 1 }
        : { active: c.active + 1, archived: Math.max(0, c.archived - 1) });
      if (selected?.id === l.id) setSelected(null);
      setMsg(archived ? `🗄 Archived ${l.business}` : `♻️ Restored ${l.business} to active leads`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    setBusyId("");
  }
  async function deleteLead(l: Lead) {
    if (!window.confirm(`Delete ${l.business} (${l.name}) permanently?\n\nThis cannot be undone. Sent-email history is kept.`)) return;
    setBusyId(l.id); setMsg("");
    try {
      await api("/api/admin/leads", { method: "DELETE", body: JSON.stringify({ id: l.id }) });
      setLeads((ls) => ls.filter((x) => x.id !== l.id));
      setStatsLeads((ls) => ls.filter((x) => x.id !== l.id));
      setCounts((c) => l.archived_at
        ? { ...c, archived: Math.max(0, c.archived - 1) }
        : { ...c, active: Math.max(0, c.active - 1) });
      if (selected?.id === l.id) setSelected(null);
      setMsg(`🗑 Deleted ${l.business}`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    setBusyId("");
  }
  async function markUnsubscribed(l: Lead) {
    if (!window.confirm(`Mark ${l.email} as unsubscribed?\n\nThey go on the do-not-email list, the composer will warn + block sending to them, and this lead is marked lost.`)) return;
    setBusyId(l.id); setMsg("");
    try {
      const d = await api("/api/admin/suppression", { method: "POST", body: JSON.stringify({ email: l.email, business: l.business, reason: "unsubscribe", source: "dashboard lead" }) });
      setSuppressions((list) => [d.entry, ...list.filter((e) => e.email !== d.entry.email)]);
      setSuppressionHit(d.entry);
      if (l.status !== "lost") {
        const u = await api("/api/admin/leads", { method: "PATCH", body: JSON.stringify({ id: l.id, status: "lost" }) });
        setLeads((ls) => ls.map((x) => (x.id === l.id ? u.lead : x)));
        setStatsLeads((ls) => ls.map((x) => (x.id === l.id ? u.lead : x)));
        if (selected?.id === l.id) setSelected(u.lead);
      }
      setMsg(`🚫 ${l.email} added to do-not-email list — composer will block sending to them.`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    setBusyId("");
  }
  async function addSuppression() {
    setMsg("");
    try {
      const d = await api("/api/admin/suppression", { method: "POST", body: JSON.stringify({ ...suppForm, source: "manual (dashboard)" }) });
      setSuppressions((list) => [d.entry, ...list.filter((e) => e.email !== d.entry.email)]);
      if (to.trim().toLowerCase() === d.entry.email) setSuppressionHit(d.entry);
      setSuppForm({ email: "", business: "", reason: "unsubscribe" });
      setMsg(d.already ? `🚫 ${d.entry.email} was already on the do-not-email list.` : `🚫 ${d.entry.email} added to do-not-email list.`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
  }
  async function removeSuppression(entry: any) {
    if (!window.confirm(`Remove ${entry.email} from the do-not-email list?\n\n⚠️ They ${entry.reason === "unsubscribe" ? "unsubscribed" : `were suppressed (${entry.reason})`} on ${new Date(entry.created_at).toLocaleDateString()}. Only remove if they explicitly asked to hear from you again — otherwise emailing them can break CASL.`)) return;
    setMsg("");
    try {
      await api("/api/admin/suppression", { method: "DELETE", body: JSON.stringify({ id: entry.id }) });
      setSuppressions((list) => list.filter((e) => e.id !== entry.id));
      if (suppressionHit?.id === entry.id) setSuppressionHit(null);
      setMsg(`Removed ${entry.email} from do-not-email list.`);
    } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
  }
  async function doPreview() {
    const d = await api("/api/admin/preview", { method: "POST", body: JSON.stringify({ subject, body }) });
    setPreview(d.html);
  }
  async function send() {
    // Re-check right before sending; server hard-blocks too (no override).
    const hit = toSuppressed || (await checkSuppression(to));
    if (hit) { setMsg(suppressionWarning(hit)); return; }
    setSending(true); setMsg("");
    try {
      await api("/api/admin/send-email", { method: "POST", body: JSON.stringify({ to, subject, body, template: templateId, leadId: selected?.id || null, newStatus: newStatus || undefined }) });
      setMsg(`Email sent to ${to} ✓`);
      await loadLeads(view);
      await loadHistory(historySearch);
      if (selected) await loadLeadEmails(selected);
    } catch (e: any) { setMsg(e.message); }
    setSending(false);
  }
  async function signOut() {
    await supabaseBrowser()?.auth.signOut();
    router.push("/v1/login");
  }

  return (
    <main style={{ minHeight: "100vh", background: "#f4f3fb", fontFamily: "-apple-system,'Segoe UI',Roboto,Arial,sans-serif", color: "#17142e", padding: "28px 18px 60px" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>📊 Webstride dashboard</h1>
            <p style={{ color: "#7a7794", margin: "4px 0 0" }}>Leads, pipeline and client emails — hi Michael 👋</p>
          </div>
          <button onClick={signOut} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Sign out</button>
        </header>

        {msg ? <div style={{ ...card, padding: "14px 20px", marginBottom: 18, color: "#5a55d6", fontWeight: 600 }}>{msg}</div> : null}

        <div style={{ display: "flex", gap: 8, marginBottom: 22, flexWrap: "wrap" }}>
          {([["leads", "👥 Leads & emails"], ["emails", "📬 Email history"], ["bookkeeping", "🧾 Bookkeeping"]] as const).map(([t, l]) => (
            <button key={t} onClick={() => setTab(t)} style={{ borderRadius: 999, padding: "11px 24px", fontWeight: 700, cursor: "pointer", fontSize: 15, border: "2px solid #7570f5", background: tab === t ? "#7570f5" : "#fff", color: tab === t ? "#fff" : "#5a55d6" }}>{l}</button>
          ))}
        </div>

        {tab === "bookkeeping" ? <Bookkeeping api={api} leads={leads} setMsg={setMsg} /> : (<>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 14, marginBottom: 22 }}>
          {[["👥 Active leads", stats.total], ["🆕 New", stats.new], ["📅 This week", stats.week], ["💰 Pipeline est.", `$${stats.pipeline}`], ["🏆 Won", stats.won], ["🗄 Archived", stats.archived], ["🚫 Do-not-email", suppressions.length]].map(([label, v]) => (
            <div key={label as string} style={card}>
              <div style={{ color: "#7a7794", fontSize: 13, fontWeight: 700 }}>{label}</div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>{v}</div>
            </div>
          ))}
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(330px,1fr))", gap: 18, alignItems: "start" }}>
          {/* Leads */}
          <section style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 19 }}>Leads</h2>
              <button onClick={() => setShowAdd((s) => !s)} style={btn}>{showAdd ? "✕ Close" : "+ Add lead"}</button>
            </div>
            {showAdd ? (
              <div style={{ background: "#f5f4ff", border: "1px solid #e6e4f5", borderRadius: 14, padding: 14, marginBottom: 16 }}>
                <p style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700, color: "#5a55d6" }}>➕ Add a lead manually — e.g. an outbound prospect, so replies are tracked here. Business + email required; contact name can be edited later once verified.</p>
                <LeadFields form={addForm} setForm={setAddForm} />
                <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                  <button onClick={addLead} disabled={adding} style={{ ...btn, opacity: adding ? 0.6 : 1 }}>{adding ? "Adding…" : "+ Add lead"}</button>
                  <button onClick={() => setShowAdd(false)} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Cancel</button>
                </div>
              </div>
            ) : null}
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              {([["active", `👥 Active (${counts.active})`], ["archived", `🗄 Archived (${counts.archived})`]] as const).map(([v, label]) => (
                <button key={v} onClick={() => switchView(v)} style={{ borderRadius: 999, padding: "8px 16px", fontWeight: 700, cursor: "pointer", border: "2px solid #7570f5", background: view === v ? "#7570f5" : "#fff", color: view === v ? "#fff" : "#5a55d6" }}>{label}</button>
              ))}
            </div>
            <input placeholder="🔎 Search name, business, email…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...input, marginBottom: 10 }} />
            <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={input}>
                <option value="all">All statuses</option>
                {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} style={input}>
                <option value="all">All plans</option>
                {plans.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} style={input} aria-label="Filter by source">
                <option value="all">All sources</option>
                {leadSources.map((s) => <option key={s} value={s}>{sourceLabels[s]}</option>)}
              </select>
            </div>
            {filtered.length === 0 ? <p style={{ color: "#7a7794" }}>{view === "archived" ? "No archived leads." : "No leads match."}</p> : filtered.map((l) => (
              <div key={l.id} style={{ background: selected?.id === l.id ? "#eceaff" : "#f9f8ff", border: "1px solid #e6e4f5", borderRadius: 14, padding: "13px 16px", marginBottom: 10 }}>
                <button onClick={() => pickLead(l)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit", font: "inherit" }}>
                  <span style={{ fontWeight: 700 }}>{l.business}</span>{" "}
                  <span style={{ background: statusColors[l.status] || "#999", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>{l.status}</span>{" "}
                  <SourceBadge lead={l} />
                  {l.archived_at ? <>{" "}<span style={{ background: "#6b7280", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>🗄 Archived</span></> : null}
                  {suppressedByEmail.has(String(l.email).toLowerCase()) ? <>{" "}<span style={{ background: "#dc2626", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>🚫 Unsubscribed</span></> : null}
                  <div style={{ color: "#7a7794", fontSize: 13, marginTop: 3 }}>{l.name}{l.business_type ? ` · ${l.business_type}` : ""} · {l.plan || "No plan"} · {new Date(l.created_at).toLocaleDateString()}{l.archived_at ? ` · archived ${new Date(l.archived_at).toLocaleDateString()}` : ""}</div>
                </button>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button disabled={busyId === l.id} onClick={() => setArchived(l, !l.archived_at)} style={{ ...smallBtn, opacity: busyId === l.id ? 0.5 : 1 }}>{l.archived_at ? "♻️ Unarchive" : "🗄 Archive"}</button>
                  <button disabled={busyId === l.id} onClick={() => deleteLead(l)} style={{ ...dangerBtn, opacity: busyId === l.id ? 0.5 : 1 }}>🗑 Delete</button>
                </div>
              </div>
            ))}
          </section>

          {/* Detail + compose */}
          <section style={{ display: "grid", gap: 18 }}>
            {selected ? (
              <div style={card}>
                <h2 style={{ margin: "0 0 12px", fontSize: 19 }}>{selected.business}{" "}<SourceBadge lead={selected} />{selected.archived_at ? <>{" "}<span style={{ background: "#6b7280", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700, verticalAlign: "middle" }}>🗄 Archived</span></> : null}{suppressedByEmail.has(String(selected.email).toLowerCase()) ? <>{" "}<span style={{ background: "#dc2626", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700, verticalAlign: "middle" }}>🚫 Unsubscribed</span></> : null}</h2>
                {suppressedByEmail.has(String(selected.email).toLowerCase()) ? <div style={{ ...warnBox, marginBottom: 14 }}>{suppressionWarning(suppressedByEmail.get(String(selected.email).toLowerCase()))}</div> : null}
                <p style={{ color: "#3d3a52", lineHeight: 1.7, margin: "0 0 14px", fontSize: 15 }}>
                  👤 {selected.name}<br />✉️ {selected.email}{selected.phone ? <><br />📞 {selected.phone}</> : null}
                  {selected.business_type ? <><br />🔧 {selected.business_type}</> : null}
                  <br />📦 {selected.plan || "—"}{selected.estimate ? ` · Est. $${selected.estimate}` : ""}
                  <br />🧭 Source: {sourceLabels[leadSource(selected)] || leadSource(selected)}
                  {selected.extras?.length ? <><br />✨ {selected.extras.join(", ")}</> : null}
                </p>
                {selected.message ? <div style={{ background: "#f5f4ff", borderRadius: 14, padding: "14px 16px", marginBottom: 16, whiteSpace: "pre-line", fontSize: 15, lineHeight: 1.6 }}>{selected.message}</div> : null}
                {editing ? (
                  <div style={{ background: "#f5f4ff", border: "1px solid #e6e4f5", borderRadius: 14, padding: 14, marginBottom: 16 }}>
                    <p style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700, color: "#5a55d6" }}>✏️ Edit lead details — update the contact name and info once verified.</p>
                    <LeadFields form={editForm} setForm={setEditForm} />
                    <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                      <button onClick={saveEdit} disabled={savingEdit} style={{ ...btn, opacity: savingEdit ? 0.6 : 1 }}>{savingEdit ? "Saving…" : "Save changes"}</button>
                      <button onClick={() => setEditing(false)} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Cancel</button>
                    </div>
                  </div>
                ) : null}
                <div style={{ marginBottom: 18 }}>
                  <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>📬 Emails sent to this lead ({leadEmails.length})</h3>
                  {leadEmailsLoading ? <p style={{ color: "#7a7794", margin: 0 }}>Loading…</p> :
                    <EmailHistoryList emails={leadEmails} emptyText="No emails sent to this lead yet." />}
                </div>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#7a7794" }}>STATUS</label>
                <select value={selected.status} onChange={(e) => updateLead({ status: e.target.value })} style={{ ...input, margin: "6px 0 14px" }}>
                  {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#7a7794" }}>NOTES</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={{ ...input, margin: "6px 0 12px", resize: "vertical" }} placeholder="Private notes…" />
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <button onClick={() => replyToLead(selected)} style={btn}>↩️ Reply by email</button>
                  <button onClick={() => startEdit(selected)} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>✏️ Edit lead</button>
                  <button onClick={() => updateLead({ notes })} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>Save notes</button>
                  <button disabled={busyId === selected.id} onClick={() => setArchived(selected, !selected.archived_at)} style={{ ...smallBtn, padding: "10px 18px", opacity: busyId === selected.id ? 0.5 : 1 }}>{selected.archived_at ? "♻️ Unarchive" : "🗄 Archive"}</button>
                  <button disabled={busyId === selected.id} onClick={() => deleteLead(selected)} style={{ ...dangerBtn, padding: "10px 18px", opacity: busyId === selected.id ? 0.5 : 1 }}>🗑 Delete</button>
                  {!suppressedByEmail.has(String(selected.email).toLowerCase()) ? <button disabled={busyId === selected.id} onClick={() => markUnsubscribed(selected)} style={{ ...dangerBtn, padding: "10px 18px", opacity: busyId === selected.id ? 0.5 : 1 }}>🚫 Mark unsubscribed</button> : null}
                </div>
              </div>
            ) : (
              <div style={card}><p style={{ color: "#7a7794", margin: 0 }}>👈 Pick a lead to see details, or compose an email below.</p></div>
            )}

            <div style={card} id="composer">
              <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>✉️ Send email</h2>
              <p style={{ color: "#7a7794", fontSize: 13, margin: "0 0 16px" }}>Write your own from scratch or start from a template — send to any email address. Every email goes out in the branded Webstride wrapper.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                {adminTemplates.map((t) => (
                  <button key={t.id} onClick={() => applyTemplate(t.id)} style={{ borderRadius: 999, padding: "8px 16px", fontWeight: 700, cursor: "pointer", border: "2px solid #7570f5", background: templateId === t.id ? "#7570f5" : "#fff", color: templateId === t.id ? "#fff" : "#5a55d6" }}>
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>
              {outboundTemplateIds.includes(templateId) || templateId === "custom" ? (
                <div style={{ background: "#f5f4ff", border: "1px solid #e6e4f5", borderRadius: 14, padding: 14, marginBottom: 12 }}>
                  <p style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700, color: "#5a55d6" }}>{templateId === "custom" ? "✏️ Optional details — use {{name}} {{business}} {{trade}} {{city}} {{mockup_link}} in your text, then tap Fill variables" : "📣 Prospect details — fills the template as you type (no lead needed)"}</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <input placeholder="Owner name (optional)" value={prospect.name} onChange={(e) => updateProspect("name", e.target.value)} style={input} />
                    <input placeholder="Business name" value={prospect.business} onChange={(e) => updateProspect("business", e.target.value)} style={input} />
                    <input placeholder="Trade (e.g. plumber, barber)" value={prospect.trade} onChange={(e) => updateProspect("trade", e.target.value)} style={input} />
                    <input placeholder="City" value={prospect.city} onChange={(e) => updateProspect("city", e.target.value)} style={input} />
                  </div>
                  <input placeholder="Mockup link (optional — leave blank to remove that line)" value={prospect.mockup_link} onChange={(e) => updateProspect("mockup_link", e.target.value)} style={{ ...input, marginTop: 10 }} />
                  {templateId === "custom" ? <button onClick={fillVariables} style={{ ...smallBtn, marginTop: 10 }}>Fill variables</button> : null}
                </div>
              ) : null}
              <input placeholder="To (any email address)" value={to} onChange={(e) => setTo(e.target.value)} onBlur={() => checkSuppression(to)} style={{ ...input, marginBottom: 10, ...(toSuppressed ? { border: "2px solid #dc2626", background: "#fef2f2" } : {}) }} />
              {toSuppressed ? <div style={{ ...warnBox, marginBottom: 12 }}>{suppressionWarning(toSuppressed)}<div style={{ fontWeight: 600, fontSize: 13, marginTop: 4 }}>Sending is blocked for this address — there is no override.</div></div> : null}
              <input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} style={{ ...input, marginBottom: 10 }} />
              <textarea placeholder="Write your email… (blank lines make new paragraphs)" value={body} onChange={(e) => setBody(e.target.value)} rows={12} style={{ ...input, resize: "vertical", marginBottom: 12 }} />
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} style={{ ...input, marginBottom: 16 }}>
                <option value="">Keep lead status unchanged</option>
                {leadStatuses.map((s) => <option key={s} value={s}>After sending, mark lead: {s}</option>)}
              </select>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button onClick={doPreview} style={{ ...btn, background: "#fff", color: "#5a55d6", border: "2px solid #7570f5" }}>👁 Preview</button>
                <button onClick={send} disabled={sending || Boolean(toSuppressed)} style={{ ...btn, ...(toSuppressed ? { background: "#dc2626", opacity: 0.65, cursor: "not-allowed" } : {}) }}>{toSuppressed ? "⛔ Blocked — unsubscribed" : sending ? "Sending…" : "Send email →"}</button>
              </div>
              {preview ? <iframe title="Email preview" srcDoc={preview} style={{ width: "100%", height: 560, border: "1px solid #e6e4f5", borderRadius: 14, marginTop: 16, background: "#f4f3fb" }} /> : null}
            </div>

            {log.length ? (
              <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <h2 style={{ margin: 0, fontSize: 19 }}>📬 Recently sent</h2>
                  <button onClick={() => setTab("emails")} style={smallBtn}>View all email history →</button>
                </div>
                {log.slice(0, 8).map((e) => (
                  <p key={e.id} style={{ margin: "0 0 8px", fontSize: 14, color: "#3d3a52" }}>
                    <strong>{e.subject}</strong><br /><span style={{ color: "#7a7794" }}>{e.to_email} · {e.template} · {new Date(e.created_at).toLocaleString()}</span>
                  </p>
                ))}
              </div>
            ) : null}
          </section>
        </div>

        <section style={{ ...card, marginTop: 18 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>🚫 Do-not-email list ({suppressions.length})</h2>
          <p style={{ color: "#7a7794", fontSize: 13, margin: "0 0 16px" }}>People who unsubscribed, bounced or complained. The composer warns live and sending to these addresses is hard-blocked — no override. When someone replies “unsubscribe”, add them here (or use 🚫 Mark unsubscribed on their lead) the same day.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, marginBottom: 12 }}>
            <input placeholder="Email to suppress" value={suppForm.email} onChange={(e) => setSuppForm({ ...suppForm, email: e.target.value })} style={input} />
            <input placeholder="Business (optional)" value={suppForm.business} onChange={(e) => setSuppForm({ ...suppForm, business: e.target.value })} style={input} />
            <select value={suppForm.reason} onChange={(e) => setSuppForm({ ...suppForm, reason: e.target.value })} style={input}>
              <option value="unsubscribe">unsubscribe</option>
              <option value="bounced">bounced</option>
              <option value="complaint">complaint</option>
              <option value="manual">manual</option>
            </select>
            <button onClick={addSuppression} style={btn}>🚫 Add to list</button>
          </div>
          <input placeholder="🔎 Search suppressed email or business…" value={suppSearch} onChange={(e) => setSuppSearch(e.target.value)} style={{ ...input, marginBottom: 14 }} />
          {suppressions.filter((e) => `${e.email} ${e.business || ""}`.toLowerCase().includes(suppSearch.toLowerCase())).length === 0
            ? <p style={{ color: "#7a7794", margin: 0 }}>Nobody suppressed yet.</p>
            : suppressions.filter((e) => `${e.email} ${e.business || ""}`.toLowerCase().includes(suppSearch.toLowerCase())).map((e) => (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 14, padding: "12px 16px", marginBottom: 10 }}>
                <div>
                  <strong>{e.email}</strong>{" "}
                  <span style={{ background: "#dc2626", color: "#fff", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>{e.reason}</span>
                  <div style={{ color: "#7a7794", fontSize: 13, marginTop: 3 }}>{e.business ? `${e.business} · ` : ""}{new Date(e.created_at).toLocaleDateString()}{e.source ? ` · ${e.source}` : ""}</div>
                </div>
                <button onClick={() => removeSuppression(e)} style={dangerBtn}>Remove</button>
              </div>
            ))}
        </section>
        </>)}
      </div>
    </main>
  );
}
