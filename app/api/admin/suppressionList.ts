// Shared suppression (do-not-email) helpers for admin APIs.
// Anyone who unsubscribed / bounced / complained must never be emailed
// again from the dashboard composer — the send API hard-blocks them.
export const suppressionReasons = ["unsubscribe", "bounced", "complaint", "manual"] as const;
export type SuppressionReason = (typeof suppressionReasons)[number];

export function normalizeEmail(value: unknown): string {
  return String(value || "").trim().toLowerCase();
}

export type SuppressionEntry = {
  id: string;
  email: string;
  business: string | null;
  reason: SuppressionReason;
  source: string | null;
  created_at: string;
};

// Returns { entry } when suppressed, { entry: null } when clear, or
// { error } when the check itself failed (e.g. SQL not run yet).
// Callers that send email must fail closed on error.
export async function findSuppression(supabase: any, email: string) {
  const normalized = normalizeEmail(email);
  const { data, error } = await supabase
    .from("suppression_list")
    .select("*")
    .eq("email", normalized)
    .maybeSingle();
  if (error) return { entry: null as SuppressionEntry | null, error: error.message as string };
  return { entry: (data as SuppressionEntry | null) ?? null, error: null as string | null };
}

export function suppressionBlockMessage(entry: SuppressionEntry): string {
  const date = new Date(entry.created_at).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric", timeZone: "America/Edmonton",
  });
  if (entry.reason === "unsubscribe") {
    return `⛔ This email unsubscribed on ${date} — do not email again`;
  }
  return `⛔ This email is on the do-not-email list (${entry.reason}, ${date}) — do not email again`;
}
