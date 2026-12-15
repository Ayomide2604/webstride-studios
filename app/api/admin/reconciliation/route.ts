import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../auth";
import { reconciliation, repairIssue } from "../integrity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET = paid-invoice vs income-transaction reconciliation + issue list.
// POST {action, invoice_id?, transaction_id?} = one-click repair:
// recreate_transaction | revert_invoice | sync_amount |
// unlink_transaction | delete_transaction | link_transaction |
// delete_orphan_transaction. Repairs never email the client.
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const res: any = await reconciliation(auth.supabase);
  if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  return NextResponse.json(res);
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const res: any = await repairIssue(auth.supabase, body);
  if (res.error) return NextResponse.json({ ok: false, error: res.error }, { status: res.status || 500 });
  const after: any = await reconciliation(auth.supabase);
  return NextResponse.json({ ...res, reconciliation: after.error ? null : after });
}
