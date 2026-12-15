import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import {
  findSuppression,
  normalizeEmail,
  suppressionBlockMessage,
  suppressionReasons,
} from "../suppressionList";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SETUP_HINT =
  "Suppression list not set up yet — run supabase/suppression.sql in the Supabase SQL Editor.";

// GET /api/admin/suppression            -> full do-not-email list
// GET /api/admin/suppression?email=x@y  -> check one address (composer warning)
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const email = normalizeEmail(req.nextUrl.searchParams.get("email"));
  if (email) {
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: true, suppressed: false, entry: null });
    }
    const { entry, error } = await findSuppression(auth.supabase, email);
    if (error) return NextResponse.json({ ok: false, error: SETUP_HINT }, { status: 500 });
    return NextResponse.json({
      ok: true,
      suppressed: Boolean(entry),
      entry,
      warning: entry ? suppressionBlockMessage(entry) : null,
    });
  }
  const { data, error } = await auth.supabase
    .from("suppression_list").select("*").order("created_at", { ascending: false }).limit(1000);
  if (error) return NextResponse.json({ ok: false, error: SETUP_HINT }, { status: 500 });
  return NextResponse.json({ ok: true, suppressions: data ?? [] });
}

// POST { email, business?, reason?, source? } — add to do-not-email list.
// Re-adding an existing address keeps the original date/reason.
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, error: "Valid email is required." }, { status: 400 });
  }
  const reason = suppressionReasons.includes(body.reason) ? body.reason : "unsubscribe";
  const existing = await findSuppression(auth.supabase, email);
  if (existing.error) return NextResponse.json({ ok: false, error: SETUP_HINT }, { status: 500 });
  if (existing.entry) {
    return NextResponse.json({ ok: true, already: true, entry: existing.entry, warning: suppressionBlockMessage(existing.entry) });
  }
  const { data, error } = await auth.supabase.from("suppression_list").insert({
    email,
    business: body.business ? String(body.business).slice(0, 200) : null,
    reason,
    source: body.source ? String(body.source).slice(0, 200) : "dashboard",
  }).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, already: false, entry: data, warning: suppressionBlockMessage(data) });
}

// PATCH { id, business?, reason?, source? } — correct an entry (email/date stay).
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing suppression id." }, { status: 400 });
  const update: Record<string, unknown> = {};
  if (body.business !== undefined) update.business = body.business ? String(body.business).slice(0, 200) : null;
  if (body.source !== undefined) update.source = body.source ? String(body.source).slice(0, 200) : null;
  if (body.reason !== undefined) {
    if (!suppressionReasons.includes(body.reason)) {
      return NextResponse.json({ ok: false, error: "Invalid reason." }, { status: 400 });
    }
    update.reason = body.reason;
  }
  if (!Object.keys(update).length) {
    return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
  }
  const { data, error } = await auth.supabase
    .from("suppression_list").update(update).eq("id", id).select().single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, entry: data });
}

// DELETE { id } or { email } (or ?id= / ?email=) — remove from list.
// UI confirms first: removing an unsubscribe means they can be emailed again.
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const id = (typeof body.id === "string" && body.id) || req.nextUrl.searchParams.get("id") || "";
  const email = normalizeEmail(body.email || req.nextUrl.searchParams.get("email"));
  if (!id && !email) {
    return NextResponse.json({ ok: false, error: "Missing suppression id or email." }, { status: 400 });
  }
  let query = auth.supabase.from("suppression_list").delete();
  query = id ? query.eq("id", id) : query.eq("email", email);
  const { data, error } = await query.select("id,email");
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ ok: false, error: "Not on the suppression list." }, { status: 404 });
  return NextResponse.json({ ok: true, removed: data[0] });
}
