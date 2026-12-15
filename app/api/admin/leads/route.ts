import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import { leadStatuses } from "../../../lib/adminTemplates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase
    .from("leads").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const { data: logs } = await auth.supabase
    .from("email_log").select("*").order("created_at", { ascending: false }).limit(100);
  return NextResponse.json({ ok: true, leads: data ?? [], emailLog: logs ?? [] });
}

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
  const { data, error } = await auth.supabase.from("leads").update(update).eq("id", id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, lead: data });
}
