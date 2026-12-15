import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import { leadStatuses } from "../../../lib/adminTemplates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Lead origin: contact_form (website submissions) vs outbound_email
// (cold-outreach prospects), plus manual/other.
const leadSources = ["contact_form", "outbound_email", "manual", "other"] as const;
// Columns added by supabase/leads-source.sql. If that migration has not
// run yet, writes retry without them (with a warning) instead of failing.
const OPTIONAL_COLUMNS = ["source", "business_type"];

function clean(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function cleanOrNull(value: unknown, max = 500): string | null {
  const v = clean(value, max);
  return v || null;
}
function parseEstimate(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 1_000_000 ? n : undefined;
}
function isMissingColumn(error: any): boolean {
  const msg = String(error?.message || "");
  return error?.code === "PGRST204" || error?.code === "42703" ||
    OPTIONAL_COLUMNS.some((c) => msg.includes(c));
}
function stripOptional(row: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...row };
  OPTIONAL_COLUMNS.forEach((c) => delete copy[c]);
  return copy;
}
const SOURCE_WARNING =
  "Saved, but source/business type were dropped — run supabase/leads-source.sql in Supabase to enable them.";

// GET /api/admin/leads            -> active leads only (archived_at is null)
// GET /api/admin/leads?archived=1 -> archived leads only
// GET /api/admin/leads?archived=all -> every lead
// Always returns counts: { active, archived } for the dashboard tabs.
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const archivedParam = req.nextUrl.searchParams.get("archived");
  let query = auth.supabase
    .from("leads").select("*").order("created_at", { ascending: false }).limit(500);
  if (archivedParam === "1" || archivedParam === "true") {
    query = query.not("archived_at", "is", null);
  } else if (archivedParam !== "all") {
    query = query.is("archived_at", null);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const [{ count: active }, { count: archived }] = await Promise.all([
    auth.supabase.from("leads").select("id", { count: "exact", head: true }).is("archived_at", null),
    auth.supabase.from("leads").select("id", { count: "exact", head: true }).not("archived_at", "is", null),
  ]);
  const { data: logs } = await auth.supabase
    .from("email_log").select("*").order("created_at", { ascending: false }).limit(100);
  return NextResponse.json({
    ok: true,
    leads: data ?? [],
    emailLog: logs ?? [],
    counts: { active: active ?? 0, archived: archived ?? 0 },
  });
}

// POST { name?, business, email, phone?, business_type?, plan?, estimate?,
//        message?, notes?, status?, source?, force? }
// Manual lead add from the dashboard (e.g. an outbound_email prospect, so
// replies can be tracked as leads). Business + valid email required;
// name defaults to the business when the owner's name is unknown (edit
// it later once verified). Duplicate active email -> 409 unless force.
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const business = clean(body.business, 160);
  const email = clean(body.email, 200);
  if (!business || !EMAIL_RE.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Business name and a valid email address are required." },
      { status: 400 }
    );
  }
  const status = body.status === undefined ? "new" : body.status;
  if (!leadStatuses.includes(status)) {
    return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
  }
  const estimate = parseEstimate(body.estimate);
  if (body.estimate !== undefined && body.estimate !== null && body.estimate !== "" && estimate === undefined) {
    return NextResponse.json({ ok: false, error: "Estimate must be a number (0 or more)." }, { status: 400 });
  }
  const source = clean(body.source, 40) || "manual";
  if (!(leadSources as readonly string[]).includes(source)) {
    return NextResponse.json(
      { ok: false, error: `Invalid source. Use one of: ${leadSources.join(", ")}.` },
      { status: 400 }
    );
  }
  if (!body.force) {
    const pattern = email.replace(/([%_\\])/g, "\\$1");
    const { data: existing } = await auth.supabase
      .from("leads").select("id, business").ilike("email", pattern)
      .is("archived_at", null).limit(1);
    if (existing?.length) {
      return NextResponse.json(
        { ok: false, error: `A lead already exists for ${email} (${existing[0].business}). Edit that lead instead, or resend with force to add a duplicate.`, existingId: existing[0].id },
        { status: 409 }
      );
    }
  }
  const row: Record<string, unknown> = {
    name: clean(body.name, 120) || business,
    business,
    email,
    phone: cleanOrNull(body.phone, 40),
    business_type: cleanOrNull(body.business_type ?? body.businessType ?? body.type, 80),
    plan: cleanOrNull(body.plan, 120),
    extras: Array.isArray(body.extras)
      ? body.extras.map((e: unknown) => clean(e, 80)).filter(Boolean).slice(0, 20)
      : [],
    estimate: estimate ?? null,
    message: cleanOrNull(body.message, 4000),
    notes: cleanOrNull(body.notes, 4000),
    status,
    source,
  };
  let { data, error } = await auth.supabase.from("leads").insert(row).select().single();
  let warning: string | undefined;
  if (error && isMissingColumn(error)) {
    ({ data, error } = await auth.supabase.from("leads").insert(stripOptional(row)).select().single());
    if (!error) warning = SOURCE_WARNING;
  }
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, lead: data, ...(warning ? { warning } : {}) }, { status: 201 });
}

// PATCH { id, name?, business?, email?, phone?, business_type?, plan?,
//         estimate?, message?, status?, notes?, source?, archived? }
// archived: true archives the lead, false unarchives it.
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing lead id." }, { status: 400 });
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.name !== undefined) {
    const name = clean(body.name, 120);
    if (!name) return NextResponse.json({ ok: false, error: "Name cannot be empty." }, { status: 400 });
    update.name = name;
  }
  if (body.business !== undefined) {
    const business = clean(body.business, 160);
    if (!business) return NextResponse.json({ ok: false, error: "Business cannot be empty." }, { status: 400 });
    update.business = business;
  }
  if (body.email !== undefined) {
    const email = clean(body.email, 200);
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: "A valid email address is required." }, { status: 400 });
    }
    update.email = email;
  }
  if (body.phone !== undefined) update.phone = cleanOrNull(body.phone, 40);
  const businessType = body.business_type ?? body.businessType ?? body.type;
  if (businessType !== undefined) update.business_type = cleanOrNull(businessType, 80);
  if (body.plan !== undefined) update.plan = cleanOrNull(body.plan, 120);
  if (body.estimate !== undefined) {
    const estimate = parseEstimate(body.estimate);
    if (estimate === undefined) {
      return NextResponse.json({ ok: false, error: "Estimate must be a number (0 or more)." }, { status: 400 });
    }
    update.estimate = estimate;
  }
  if (body.message !== undefined) update.message = cleanOrNull(body.message, 4000);
  if (body.source !== undefined) {
    const source = clean(body.source, 40);
    if (source && !(leadSources as readonly string[]).includes(source)) {
      return NextResponse.json(
        { ok: false, error: `Invalid source. Use one of: ${leadSources.join(", ")}.` },
        { status: 400 }
      );
    }
    update.source = source || null;
  }
  if (body.status !== undefined) {
    if (!leadStatuses.includes(body.status)) {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }
    update.status = body.status;
  }
  if (body.notes !== undefined) update.notes = String(body.notes).slice(0, 4000);
  if (body.archived !== undefined) {
    if (typeof body.archived !== "boolean") {
      return NextResponse.json({ ok: false, error: "archived must be true or false." }, { status: 400 });
    }
    update.archived_at = body.archived ? new Date().toISOString() : null;
  }
  let { data, error } = await auth.supabase.from("leads").update(update).eq("id", id).select().single();
  let warning: string | undefined;
  if (error && isMissingColumn(error)) {
    ({ data, error } = await auth.supabase.from("leads").update(stripOptional(update)).eq("id", id).select().single());
    if (!error) warning = SOURCE_WARNING;
  }
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, lead: data, ...(warning ? { warning } : {}) });
}

// DELETE { id } (or ?id=...) — permanently removes the lead.
// Bookkeeping survives: transactions/invoices/recurring keep their
// client_name (backfilled from the lead if blank) and lead_id is
// nulled; email_log history is kept. Archiving never touches money.
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = (typeof body.id === "string" && body.id) || req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing lead id." }, { status: 400 });
  const { data: lead } = await auth.supabase.from("leads").select("name,business").eq("id", id).maybeSingle();
  if (lead) {
    const fallback = lead.business || lead.name || null;
    for (const table of ["transactions", "invoices", "recurring_payments"]) {
      const { data: rows } = await auth.supabase.from(table)
        .select("id,client_name").eq("lead_id", id);
      for (const row of rows || []) {
        await auth.supabase.from(table).update({
          lead_id: null, client_name: row.client_name || fallback,
        }).eq("id", row.id);
      }
    }
    await auth.supabase.from("email_log").update({ lead_id: null }).eq("lead_id", id);
  }
  const { data, error } = await auth.supabase.from("leads").delete().eq("id", id).select("id");
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ ok: false, error: "Lead not found." }, { status: 404 });
  return NextResponse.json({ ok: true, deleted: id });
}
