import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

// Server-side admin guard: verify Supabase Auth JWT + email allowlist.
// Secret /v1 path is obscurity only — this is the real security.
export async function requireAdmin(req: NextRequest) {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminEmail = (process.env.ADMIN_EMAIL || "webstridestudios@gmail.com").toLowerCase();
  if (!url || !serviceKey || !anonKey) {
    return { error: NextResponse.json({ ok: false, error: "Admin not configured." }, { status: 500 }) };
  }
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return { error: NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 }) };
  }
  const authClient = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user || data.user.email?.toLowerCase() !== adminEmail) {
    return { error: NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 }) };
  }
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  return { supabase, user: data.user };
}
