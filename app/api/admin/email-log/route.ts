import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/email-log?lead_id=&email=&q=&limit=&order=asc|desc
// Full sent-email history. lead_id/email match either (so outreach sent
// before a prospect was imported as a lead still shows on that lead).
// q searches subject, recipient, template, body and lead business/name.
// Fail-soft before supabase/email-log-body.sql runs: body returns null.
function esc(v: string) { return v.replace(/[%_\\]/g, "\\$&").replace(/[,()"]/g, " ").trim(); }
function isMissingBody(e: any) {
  const m = String(e?.message || "");
  return e?.code === "PGRST204" || e?.code === "42703" || m.includes("body");
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const supabase = auth.supabase!;
  const p = req.nextUrl.searchParams;
  const leadId = (p.get("lead_id") || "").trim();
  const email = (p.get("email") || "").trim().toLowerCase();
  const q = (p.get("q") || "").trim().slice(0, 120);
  const limit = Math.min(500, Math.max(1, Number(p.get("limit")) || 200));
  const ascending = p.get("order") === "asc";

  // Business/name search: find matching leads first.
  let qLeadIds: string[] = [];
  if (q) {
    const pat = `%${esc(q)}%`;
    const { data } = await supabase.from("leads")
      .select("id").or(`business.ilike.${pat},name.ilike.${pat},email.ilike.${pat}`).limit(100);
    qLeadIds = (data || []).map((l: any) => l.id);
  }

  async function run(withBody: boolean) {
    let query = supabase.from("email_log")
      .select(withBody ? "id, lead_id, to_email, subject, template, body, created_at" : "id, lead_id, to_email, subject, template, created_at")
      .order("created_at", { ascending }).limit(limit);
    if (leadId && email) query = query.or(`lead_id.eq.${leadId},to_email.ilike.${esc(email)}`);
    else if (leadId) query = query.eq("lead_id", leadId);
    else if (email) query = query.ilike("to_email", esc(email));
    if (q) {
      const pat = `%${esc(q)}%`;
      const parts = [`subject.ilike.${pat}`, `to_email.ilike.${pat}`, `template.ilike.${pat}`];
      if (withBody) parts.push(`body.ilike.${pat}`);
      if (qLeadIds.length) parts.push(`lead_id.in.(${qLeadIds.join(",")})`);
      query = query.or(parts.join(","));
    }
    return query;
  }

  let { data, error } = await run(true);
  let bodyAvailable = true;
  if (error && isMissingBody(error)) {
    bodyAvailable = false;
    ({ data, error } = await run(false));
  }
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  const rows: any[] = data || [];
  // Attach business/name for display + search context.
  const ids = Array.from(new Set(rows.map((r) => r.lead_id).filter(Boolean)));
  const leadMap = new Map<string, any>();
  if (ids.length) {
    const { data: leads } = await supabase.from("leads")
      .select("id, business, name, email").in("id", ids);
    (leads || []).forEach((l: any) => leadMap.set(l.id, l));
  }
  const emails = rows.map((r) => ({
    id: r.id, lead_id: r.lead_id, to: r.to_email, to_email: r.to_email,
    subject: r.subject, template: r.template, body: r.body ?? null,
    sent_at: r.created_at, created_at: r.created_at,
    business: leadMap.get(r.lead_id)?.business || null,
    lead_name: leadMap.get(r.lead_id)?.name || null,
  }));
  return NextResponse.json({
    ok: true, emails, count: emails.length, bodyAvailable,
    ...(bodyAvailable ? {} : { warning: "Email bodies are not stored yet — run supabase/email-log-body.sql in Supabase. Older emails will still show subject/recipient/date." }),
  });
}
