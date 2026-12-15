import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/render";
import { requireAdmin } from "../auth";
import AdminTemplateEmail from "../../../emails/AdminTemplateEmail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const subject = String(body.subject || "").slice(0, 200);
  const text = String(body.body || "").slice(0, 8000);
  const html = await render(AdminTemplateEmail({ subject, body: text }));
  return NextResponse.json({ ok: true, html });
}
