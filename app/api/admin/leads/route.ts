import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import { leadStatuses } from "../../../lib/adminTemplates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

// PATCH { id, status?, notes?, archived? }
// archived: true archives the lead, false unarchives it.
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing lead id." }, { status: 400 });
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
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
  const { data, error } = await auth.supabase.from("leads").update(update).eq("id", id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, lead: data });
}

// DELETE { id } (or ?id=...) — permanently removes the lead.
// email_log rows keep their history; their lead_id is set null by FK.
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = (typeof body.id === "string" && body.id) || req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing lead id." }, { status: 400 });
  const { data, error } = await auth.supabase.from("leads").delete().eq("id", id).select("id");
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ ok: false, error: "Lead not found." }, { status: 404 });
  return NextResponse.json({ ok: true, deleted: id });
}
