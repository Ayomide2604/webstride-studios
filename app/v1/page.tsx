"use client";
import { useEffect, useMemo, useRef, useState } from "react";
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
// ---- Dashboard persistence (URL query + localStorage) ----
// Refresh restores tab/filters/page; URL wins over localStorage so links
// and browser back/forward land exactly where they point.
type DashTab = "leads" | "emails" | "bookkeeping";
type BookSub = "transactions" | "invoices";
type DashState = {
  tab: DashTab; book: BookSub; view: "active" | "archived";
  search: string; status: string; plan: string; source: string;
  sort: "newest" | "oldest" | "business"; page: number; per: number | "all";
  hq: string;
};
const DASH_DEFAULTS: DashState = { tab: "leads", book: "transactions", view: "active", search: "", status: "all", plan: "all", source: "all", sort: "newest", page: 1, per: 10, hq: "" };
const DASH_KEY = "webstride-dashboard-v1";
function sanitizeDash(raw: any): DashState {
  const d = { ...DASH_DEFAULTS };
  if (!raw || typeof raw !== "object") return d;
  if (["leads", "emails", "bookkeeping"].includes(raw.tab)) d.tab = raw.tab;
  if (["transactions", "invoices"].includes(raw.book)) d.book = raw.book;
  if (["active", "archived"].includes(raw.view)) d.view = raw.view;
  if (typeof raw.search === "string") d.search = raw.search.slice(0, 200);
  if (typeof raw.hq === "string") d.hq = raw.hq.slice(0, 200);
  if (typeof raw.status === "string" && raw.status) d.status = raw.status;
  if (typeof raw.plan === "string" && raw.plan) d.plan = raw.plan;
  if (raw.source === "all" || leadSources.includes(raw.source)) d.source = raw.source;
  if (["newest", "oldest", "business"].includes(raw.sort)) d.sort = raw.sort;
  const pg = parseInt(String(raw.page), 10);
  if (Number.isFinite(pg) && pg >= 1 && pg <= 10000) d.page = pg;
  if (raw.per === "all" || raw.per === "all") d.per = "all";
  else if ([10, 20, 50].includes(Number(raw.per))) d.per = Number(raw.per);
  return d;
}
function dashFromUrl(): DashState | null {
  try {
    const q = new URLSearchParams(window.location.search);
    // Also accept #tab=emails style hashes.
    if (![...q.keys()].length && window.location.hash.length > 1) {
      const h = new URLSearchParams(window.location.hash.replace(/^#\/?/, ""));
      if ([...h.keys()].length) return sanitizeDash(Object.fromEntries(h.entries()));
      return null;
    }
    if (![...q.keys()].length) return null;
    return sanitizeDash(Object.fromEntries(q.entries()));
  } catch { return null; }
}
function dashFromStorage(): DashState | null {
  try {
    const raw = window.localStorage.getItem(DASH_KEY);
    return raw ? sanitizeDash(JSON.parse(raw)) : null;
  } catch { return null; }
}
function dashToParams(d: DashState): URLSearchParams {
  const q = new URLSearchParams();
  // Only non-defaults, so the plain /v1 URL stays clean.
  if (d.tab !== DASH_DEFAULTS.tab) q.set("tab", d.tab);
  if (d.book !== DASH_DEFAULTS.book) q.set("book", d.book);
  if (d.view !== DASH_DEFAULTS.view) q.set("view", d.view);
  if (d.search) q.set("search", d.search);
  if (d.status !== "all") q.set("status", d.status);
  if (d.plan !== "all") q.set("plan", d.plan);
  if (d.source !== "all") q.set("source", d.source);
  if (d.sort !== DASH_DEFAULTS.sort) q.set("sort", d.sort);
  if (d.page !== 1) q.set("page", String(d.page));
  if (d.per !== DASH_DEFAULTS.per) q.set("per", String(d.per));
  if (d.hq) q.set("hq", d.hq);
  return q;
}
const emptyLeadForm = { name: "", business: "", email: "", phone: "", business_type: "", plan: "", estimate: "", source: "outbound_email", status: "contacted", message: "", notes: "" };
function leadSource(l: Lead) { return l.source || "contact_form"; }
function SourceBadge({ lead }: { lead: Lead }) {
  const s = leadSource(lead);
  const c = sourceColors[s] || "#9ca3af";
  return <span className="ws-pill" style={{ background: `${c}1f`, color: c, border: `1px solid ${c}55` }}><span style={{ width: 7, height: 7, borderRadius: 999, background: c, display: "inline-block" }} />{sourceLabels[s] || s}</span>;
}
function StatusPill({ status }: { status: string }) {
  const c = statusColors[status] || "#9ca3af";
  return <span className="ws-pill" style={{ background: `${c}1f`, color: c, border: `1px solid ${c}55` }}><span style={{ width: 7, height: 7, borderRadius: 999, background: c, display: "inline-block" }} />{status.replace("_", " ")}</span>;
}
function initials(name: string) {
  return (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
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
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "business">("newest");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number | "all">(10);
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
  const [tab, setTab] = useState<DashTab>("leads");
  const [bookSub, setBookSub] = useState<BookSub>("transactions");
  const [hydrated, setHydrated] = useState(false);
  const restoringRef = useRef(false);
  const filterSigRef = useRef<string | null>(null);
  const tokenRef = useRef("");
  const viewRef = useRef<"active" | "archived">("active");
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

  function applyDash(d: DashState) {
    restoringRef.current = true;
    setTab(d.tab); setBookSub(d.book); setView(d.view); viewRef.current = d.view;
    setSearch(d.search); setStatusFilter(d.status); setPlanFilter(d.plan);
    setSourceFilter(d.source); setSortBy(d.sort); setPage(d.page);
    setPerPage(d.per); setHistorySearch(d.hq);
    // Let the filter-reset + URL-sync effects see this as the baseline.
    filterSigRef.current = [d.search, d.status, d.plan, d.source, d.sort, String(d.per), d.view].join("|");
    requestAnimationFrame(() => { restoringRef.current = false; });
  }
  function currentDash(over: Partial<DashState> = {}): DashState {
    return { tab, book: bookSub, view, search, status: statusFilter, plan: planFilter, source: sourceFilter, sort: sortBy, page, per: perPage, hq: historySearch, ...over };
  }
  function pushDash(over: Partial<DashState>) {
    try {
      const q = dashToParams(currentDash(over)).toString();
      window.history.pushState(null, "", window.location.pathname + (q ? `?${q}` : ""));
    } catch { /* URL sync is best-effort */ }
  }
  function goTab(t: DashTab) { if (t !== tab) pushDash({ tab: t }); setTab(t); }
  function goBook(b: BookSub) { if (b !== bookSub) pushDash({ book: b }); setBookSub(b); }
  function goPage(n: number) { if (n !== page) pushDash({ page: n }); setPage(n); }

  async function api(path: string, opts: RequestInit = {}, tok = token) {
    const r = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}`, ...(opts.headers || {}) } });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401) { router.push("/v1/login?reason=unauthorized"); throw new Error("unauthorized"); }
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
      // Restore persisted UI state first (URL > localStorage > defaults).
      const restored = dashFromUrl() || dashFromStorage() || DASH_DEFAULTS;
      applyDash(restored);
      setHydrated(true);
      const sb = supabaseBrowser();
      if (!sb) { setMsg("Admin not configured: missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY."); return; }
      let { data } = await sb.auth.getSession();
      if (!data.session) {
        // Session may still be settling right after login — refresh once
        // before bouncing back to the form.
        const refreshed = await sb.auth.refreshSession().catch(() => null);
        if (refreshed?.data?.session) data = { session: refreshed.data.session } as unknown as typeof data;
      }
      if (!data.session) { router.push("/v1/login?reason=unauthorized"); return; }
      setToken(data.session.access_token);
      tokenRef.current = data.session.access_token;
      try {
        // Stats always come from active leads; list follows restored view.
        await loadLeads("active", data.session.access_token);
        if (restored.view === "archived") await loadLeads("archived", data.session.access_token);
        await loadSuppressions(data.session.access_token);
        await loadHistory(restored.hq, data.session.access_token);
      } catch (e: any) { if (e.message !== "unauthorized") setMsg(e.message); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist every change: localStorage + URL (replace, so typing in
  // search does not flood history; tab/subtab clicks push instead).
  useEffect(() => {
    if (!hydrated) return;
    const d = currentDash();
    try { window.localStorage.setItem(DASH_KEY, JSON.stringify(d)); } catch { /* private mode */ }
    if (restoringRef.current) return;
    try {
      const q = dashToParams(d).toString();
      const url = window.location.pathname + (q ? `?${q}` : "");
      if (url !== window.location.pathname + window.location.search) {
        window.history.replaceState(null, "", url);
      }
    } catch { /* best-effort */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, tab, bookSub, view, search, statusFilter, planFilter, sourceFilter, sortBy, page, perPage, historySearch]);

  // Browser back/forward: re-apply the URL state (and reload leads if
  // the active/archived view changed).
  useEffect(() => {
    function onPop() {
      const d = dashFromUrl() || DASH_DEFAULTS; // plain /v1 in history = defaults
      const viewChanged = d.view !== viewRef.current;
      applyDash(d);
      setSelected(null);
      if (viewChanged && tokenRef.current) {
        loadLeads(d.view, tokenRef.current).catch(() => { /* msg set in load path */ });
      }
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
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
  const filtered = useMemo(() => {
    const rows = leads.filter((l) =>
      (statusFilter === "all" || l.status === statusFilter) &&
      (planFilter === "all" || l.plan === planFilter) &&
      (sourceFilter === "all" || leadSource(l) === sourceFilter) &&
      (`${l.name} ${l.business} ${l.email} ${l.phone || ""} ${l.business_type || ""}`.toLowerCase().includes(search.trim().toLowerCase()))
    );
    return [...rows].sort((a, b) =>
      sortBy === "business"
        ? String(a.business || "").localeCompare(String(b.business || ""))
        : sortBy === "oldest"
          ? new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [leads, statusFilter, planFilter, sourceFilter, search, sortBy]);
  const totalPages = perPage === "all" ? 1 : Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageStart = filtered.length === 0 ? 0 : perPage === "all" ? 1 : (safePage - 1) * perPage + 1;
  const pageEnd = perPage === "all" ? filtered.length : Math.min(filtered.length, safePage * perPage);
  const paginated = perPage === "all" ? filtered : filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const nums = Array.from(new Set([1, safePage - 1, safePage, safePage + 1, totalPages])).filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
    const out: (number | "…")[] = [];
    nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push("…"); out.push(n); });
    return out;
  }, [totalPages, safePage]);
  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "all" || planFilter !== "all" || sourceFilter !== "all";
  function clearFilters() { setSearch(""); setStatusFilter("all"); setPlanFilter("all"); setSourceFilter("all"); }

  // Any filter/search/sort/page-size/view change starts again at page 1
  // — except the initial restore, which sets filters and page together.
  useEffect(() => {
    if (!hydrated) return;
    const sig = [search, statusFilter, planFilter, sourceFilter, sortBy, String(perPage), view].join("|");
    if (filterSigRef.current === null) { filterSigRef.current = sig; return; }
    if (filterSigRef.current !== sig) {
      filterSigRef.current = sig;
      if (!restoringRef.current) setPage(1);
    }
  }, [hydrated, search, statusFilter, planFilter, sourceFilter, sortBy, perPage, view]);
  // Keep the current page valid after deletes/archives shrink the list.
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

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
      if (view !== "active") { setView("active"); viewRef.current = "active"; }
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
    pushDash({ view: v, page: 1 });
    setView(v); viewRef.current = v; setSelected(null); setMsg("");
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
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => goTab(t)} style={{ borderRadius: 999, padding: "11px 24px", fontWeight: 700, cursor: "pointer", fontSize: 15, border: "2px solid #7570f5", background: tab === t ? "#7570f5" : "#fff", color: tab === t ? "#fff" : "#5a55d6" }}>{l}</button>
          ))}
        </div>

        {tab === "bookkeeping" ? <Bookkeeping api={api} leads={leads} setMsg={setMsg} subtab={bookSub} onSubtab={goBook} />
        : tab === "emails" ? (
        <section style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
            <h2 style={{ margin: 0, fontSize: 19 }}>📬 Email history</h2>
            <span style={{ color: "#7a7794", fontSize: 13, fontWeight: 600 }}>{historyLoading ? "Loading…" : `${history.length} sent email${history.length === 1 ? "" : "s"}${historySearch.trim() ? " matching" : ""} (newest first)`}</span>
          </div>
          <p style={{ color: "#7a7794", fontSize: 13, margin: "0 0 14px" }}>Every email sent from this dashboard — templates, freeform, replies, invoices and receipts. Click one to read the full body.</p>
          <input placeholder="🔎 Search business, email, subject or body…" value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} style={{ ...input, marginBottom: 14 }} aria-label="Search email history" />
          {historyWarning ? <div style={{ ...warnBox, marginBottom: 14 }}>{historyWarning}</div> : null}
          {historyLoading && !history.length ? <p style={{ color: "#7a7794", margin: 0 }}>Loading sent emails…</p>
            : <EmailHistoryList emails={history} emptyText={historySearch.trim() ? "No sent emails match that search." : "No emails sent yet — send one from the Leads & emails tab and it will be saved here automatically."} />}
        </section>
        ) : (<>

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
          <section style={card} className="ws-leads-card">
            <style>{`
              .ws-leads-card{border:1px solid #e9e7fb}
              .ws-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;line-height:1.35;white-space:nowrap}
              .ws-filter-bar{position:sticky;top:12px;z-index:5;background:rgba(255,255,255,.94);backdrop-filter:blur(10px);border:1px solid #e6e4f5;border-radius:16px;padding:12px;margin-bottom:14px;box-shadow:0 8px 24px rgba(23,20,46,.06)}
              .ws-filter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
              .ws-filter-grid select,.ws-filter-bar input{min-height:42px}
              .ws-lead-row{background:#fbfbff;border:1px solid #e9e7fb;border-radius:16px;padding:14px 16px;margin-bottom:10px;transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease,background .15s ease}
              .ws-lead-row:hover{transform:translateY(-1px);border-color:#c9c5ff;box-shadow:0 10px 26px rgba(117,112,245,.14)}
              .ws-lead-row.is-selected{background:#f0efff;border-color:#7570f5;box-shadow:0 10px 26px rgba(117,112,245,.18)}
              .ws-lead-head{display:flex;gap:12px;align-items:flex-start}
              .ws-avatar{flex:0 0 auto;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;color:#fff;font-weight:800;font-size:14px;background:linear-gradient(135deg,#7570f5,#9a96ff);box-shadow:0 6px 16px rgba(117,112,245,.3)}
              .ws-lead-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
              .ws-page-btn{min-width:38px;height:38px;padding:0 12px;border-radius:999px;border:1.5px solid #d9d6fb;background:#fff;color:#5a55d6;font-weight:700;cursor:pointer}
              .ws-page-btn:hover:not(:disabled){border-color:#7570f5;background:#f0efff}
              .ws-page-btn.is-current{background:#7570f5;border-color:#7570f5;color:#fff}
              .ws-page-btn:disabled{opacity:.45;cursor:not-allowed}
              [data-bs-theme="dark"] .ws-leads-card{background:#1d1a33!important;color:#f2f1ff;border-color:#35315c}
              [data-bs-theme="dark"] .ws-filter-bar{background:rgba(29,26,51,.94);border-color:#35315c}
              [data-bs-theme="dark"] .ws-filter-bar input,[data-bs-theme="dark"] .ws-filter-bar select{background:#262244!important;color:#f2f1ff!important;border-color:#403b6e!important}
              [data-bs-theme="dark"] .ws-lead-row{background:#242040;border-color:#35315c;color:#f2f1ff}
              [data-bs-theme="dark"] .ws-lead-row:hover{border-color:#7570f5}
              [data-bs-theme="dark"] .ws-lead-row.is-selected{background:#2d2852}
              [data-bs-theme="dark"] .ws-lead-meta{color:#b9b6d9!important}
              [data-bs-theme="dark"] .ws-page-btn{background:#262244;color:#c7c4ff;border-color:#403b6e}
              [data-bs-theme="dark"] .ws-page-btn.is-current{background:#7570f5;color:#fff}
              @media (max-width:560px){.ws-filter-grid{grid-template-columns:1fr}.ws-lead-actions button{flex:1 1 auto}.ws-avatar{width:36px;height:36px;border-radius:11px}}
            `}</style>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19 }}>Leads</h2>
                <p style={{ margin: "3px 0 0", color: "#7a7794", fontSize: 13 }} className="ws-lead-meta">
                  Showing <strong>{pageStart}–{pageEnd}</strong> of <strong>{filtered.length}</strong>{hasActiveFilters ? " matching" : ""} {view} lead{filtered.length === 1 ? "" : "s"}
                </p>
              </div>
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
            <div className="ws-filter-bar">
              <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }} role="tablist" aria-label="Lead archive view">
                {([["active", `👥 Active (${counts.active})`], ["archived", `🗄 Archived (${counts.archived})`]] as const).map(([v, label]) => (
                  <button key={v} role="tab" aria-selected={view === v} onClick={() => switchView(v)} style={{ borderRadius: 999, padding: "8px 16px", fontWeight: 700, cursor: "pointer", border: "2px solid #7570f5", background: view === v ? "#7570f5" : "#fff", color: view === v ? "#fff" : "#5a55d6" }}>{label}</button>
                ))}
                {hasActiveFilters ? <button onClick={clearFilters} style={{ ...smallBtn, marginLeft: "auto" }}>✕ Clear filters</button> : null}
              </div>
              <input placeholder="🔎 Search name, business, email, phone, trade…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...input, marginBottom: 10 }} aria-label="Search leads" />
              <div className="ws-filter-grid">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={input} aria-label="Filter by status">
                  <option value="all">All statuses</option>
                  {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} style={input} aria-label="Filter by plan">
                  <option value="all">All plans</option>
                  {plans.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} style={input} aria-label="Filter by source">
                  <option value="all">All sources</option>
                  {leadSources.map((s) => <option key={s} value={s}>{sourceLabels[s]}</option>)}
                </select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} style={input} aria-label="Sort leads">
                  <option value="newest">↕ Newest first</option>
                  <option value="oldest">↕ Oldest first</option>
                  <option value="business">↕ Business A–Z</option>
                </select>
                <select value={String(perPage)} onChange={(e) => setPerPage(e.target.value === "all" ? "all" : Number(e.target.value))} style={input} aria-label="Leads per page">
                  <option value="10">10 per page</option>
                  <option value="20">20 per page</option>
                  <option value="50">50 per page</option>
                  <option value="all">Show all</option>
                </select>
                <div style={{ display: "flex", alignItems: "center", color: "#7a7794", fontSize: 13, fontWeight: 600, padding: "0 4px" }} className="ws-lead-meta">
                  {filtered.length} result{filtered.length === 1 ? "" : "s"} · Page {safePage} of {totalPages}
                </div>
              </div>
            </div>
            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "28px 16px", color: "#7a7794" }} className="ws-lead-meta">
                <div style={{ fontSize: 30, marginBottom: 8 }}>{view === "archived" ? "🗄" : "🔎"}</div>
                <p style={{ margin: 0 }}>{view === "archived" && !hasActiveFilters ? "No archived leads." : "No leads match these filters."}</p>
                {hasActiveFilters ? <button onClick={clearFilters} style={{ ...smallBtn, marginTop: 12 }}>Clear filters</button> : null}
              </div>
            ) : paginated.map((l) => {
              const suppressed = suppressedByEmail.has(String(l.email).toLowerCase());
              return (
              <article key={l.id} className={`ws-lead-row${selected?.id === l.id ? " is-selected" : ""}`}>
                <div className="ws-lead-head">
                  <div className="ws-avatar" aria-hidden="true">{initials(l.business)}</div>
                  <button onClick={() => pickLead(l)} style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit", font: "inherit" }}>
                    <span style={{ fontWeight: 800, fontSize: 16, overflowWrap: "anywhere" }}>{l.business}</span>
                    <span style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 7 }}>
                      <StatusPill status={l.status} />
                      <SourceBadge lead={l} />
                      {l.archived_at ? <span className="ws-pill" style={{ background: "#6b72801f", color: "#6b7280", border: "1px solid #6b728055" }}>🗄 Archived</span> : null}
                      {suppressed ? <span className="ws-pill" style={{ background: "#dc26261f", color: "#dc2626", border: "1px solid #dc262655" }}>🚫 Unsubscribed</span> : null}
                    </span>
                    <span className="ws-lead-meta" style={{ display: "block", color: "#7a7794", fontSize: 13, marginTop: 7, lineHeight: 1.55, overflowWrap: "anywhere" }}>
                      {l.name && l.name !== l.business ? `${l.name} · ` : ""}{l.email}{l.phone ? ` · ${l.phone}` : ""}
                      <br />{l.business_type ? `${l.business_type} · ` : ""}{l.plan || "No plan"}{l.estimate ? ` · Est. $${l.estimate}` : ""} · {new Date(l.created_at).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" })}{l.archived_at ? ` · archived ${new Date(l.archived_at).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}` : ""}
                    </span>
                  </button>
                </div>
                <div className="ws-lead-actions">
                  <button onClick={() => pickLead(l)} style={smallBtn}>Open</button>
                  <button onClick={() => replyToLead(l)} style={smallBtn}>✉️ Email</button>
                  <button onClick={() => { pickLead(l); startEdit(l); }} style={smallBtn}>✏️ Edit</button>
                  <button disabled={busyId === l.id} onClick={() => setArchived(l, !l.archived_at)} style={{ ...smallBtn, opacity: busyId === l.id ? 0.5 : 1 }}>{l.archived_at ? "♻️ Unarchive" : "🗄 Archive"}</button>
                  <button disabled={busyId === l.id} onClick={() => deleteLead(l)} style={{ ...dangerBtn, opacity: busyId === l.id ? 0.5 : 1 }}>🗑 Delete</button>
                </div>
              </article>
              );
            })}
            {filtered.length > 0 ? (
              <nav aria-label="Leads pagination" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 16, paddingTop: 14, borderTop: "1px solid #e9e7fb" }}>
                <span className="ws-lead-meta" style={{ color: "#7a7794", fontSize: 13, fontWeight: 600 }}>Showing {pageStart}–{pageEnd} of {filtered.length}</span>
                <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button className="ws-page-btn" disabled={safePage <= 1} onClick={() => goPage(Math.max(1, safePage - 1))} aria-label="Previous page">← Prev</button>
                  {pageNumbers.map((n, i) => n === "…"
                    ? <span key={`ellipsis-${i}`} style={{ color: "#9a97b5", padding: "0 2px" }}>…</span>
                    : <button key={n} className={`ws-page-btn${n === safePage ? " is-current" : ""}`} aria-current={n === safePage ? "page" : undefined} onClick={() => goPage(n)}>{n}</button>)}
                  <button className="ws-page-btn" disabled={safePage >= totalPages} onClick={() => goPage(Math.min(totalPages, safePage + 1))} aria-label="Next page">Next →</button>
                </span>
              </nav>
            ) : null}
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
                  <button onClick={() => goTab("emails")} style={smallBtn}>View all email history →</button>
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
