import { createClient, type SupabaseClient } from "@supabase/supabase-js";
// Browser client uses ONLY the anon key. Service role key never leaves server.
// Singleton: one client per tab so the auth session written at login is the
// same session the dashboard reads (separate clients can race storage).
let client: SupabaseClient | null = null;
export function supabaseBrowser() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  client = createClient(url, anon, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}
