import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { requireAdmin } from "../auth";
import AdminTemplateEmail from "../../../emails/AdminTemplateEmail";
import { leadStatuses } from "../../../lib/adminTemplates";
import { findSuppression, suppressionBlockMessage } from "../suppressionList";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const to = String(body.to || "").trim();
  const subject = String(body.subject || "").trim().slice(0, 200);
  const text = String(body.body || "").trim().slice(0, 8000);
  const template = String(body.template || "custom").slice(0, 60);
  const leadId = typeof body.leadId === "string" && body.leadId ? body.leadId : null;
  if (!EMAIL_RE.test(to) || !subject || !text) {
    return NextResponse.json({ ok: false, error: "Recipient, subject and body are required." }, { status: 400 });
  }
  // Suppression hard block (CASL): unsubscribed / bounced / complaint
  // addresses can never be emailed from the composer. No override.
  // Fail closed if the check cannot run (e.g. suppression.sql not run yet).
  const suppression = await findSuppression(auth.supabase, to);
  if (suppression.error) {
    return NextResponse.json(
      { ok: false, error: "Could not verify the do-not-email list — run supabase/suppression.sql, then try again. Email NOT sent." },
      { status: 500 }
    );
  }
  if (suppression.entry) {
    return NextResponse.json(
      { ok: false, suppressed: true, entry: suppression.entry, error: suppressionBlockMessage(suppression.entry) },
      { status: 403 }
    );
  }
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return NextResponse.json({ ok: false, error: "Resend not configured." }, { status: 500 });
  const from = process.env.RESEND_FROM || "Webstride Studios <info@webstridestudios.ca>";
  const [html, plain] = await Promise.all([
    render(AdminTemplateEmail({ subject, body: text })),
    render(AdminTemplateEmail({ subject, body: text }), { plainText: true }),
  ]);
  const resend = new Resend(resendKey);
  const { error } = await resend.emails.send({
    from, to, replyTo: "info@webstridestudios.ca", subject, html, text: plain,
  });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 502 });

  const logRow = { lead_id: leadId, to_email: to, subject, template, body: text };
  const { error: logError } = await auth.supabase.from("email_log").insert(logRow);
  if (logError) {
    // Fail-soft before supabase/email-log-body.sql runs: keep history row.
    const { body: _b, ...withoutBody } = logRow;
    await auth.supabase.from("email_log").insert(withoutBody);
  }
  if (leadId && leadStatuses.includes(body.newStatus)) {
    await auth.supabase.from("leads")
      .update({ status: body.newStatus, updated_at: new Date().toISOString() })
      .eq("id", leadId);
  }
  return NextResponse.json({ ok: true });
}
