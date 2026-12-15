"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "../../lib/supabaseBrowser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // If a valid session already exists, go straight to the dashboard.
  // If we were bounced back here, say why instead of silently looping.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "unauthorized") {
      setError("Signed in, but the dashboard rejected the session. Try again — if it repeats, tell Michael/Gary.");
    }
    const sb = supabaseBrowser();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      if (data.session && !params.get("reason")) router.replace("/v1");
    });
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const sb = supabaseBrowser();
    if (!sb) { setError("Admin is not configured yet (missing Supabase public env vars)."); setBusy(false); return; }
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) { setBusy(false); setError(error.message); return; }
    // Verify the session is readable before navigating, so the dashboard
    // does not bounce straight back to this form with no explanation.
    const { data: check } = await sb.auth.getSession();
    setBusy(false);
    if (!data.session || !check.session) {
      setError("Sign-in worked but the session could not be saved in this browser. Allow site data/cookies for webstridestudios.ca and try again.");
      return;
    }
    router.replace("/v1");
    router.refresh();
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "linear-gradient(135deg,#f4f3fb,#eceaff)", fontFamily: "-apple-system,'Segoe UI',Roboto,Arial,sans-serif", padding: 16 }}>
      <form onSubmit={submit} style={{ background: "#fff", borderRadius: 20, padding: "36px 34px", width: "100%", maxWidth: 400, boxShadow: "0 12px 40px rgba(23,20,46,.12)" }}>
        <div style={{ fontSize: 34, marginBottom: 8 }}>🔐</div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#17142e", margin: "0 0 6px" }}>Webstride admin</h1>
        <p style={{ color: "#7a7794", fontSize: 14, margin: "0 0 24px" }}>Sign in to manage leads and emails.</p>
        <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#3d3a52", marginBottom: 6 }}>Email</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username"
          style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid #e6e4f5", marginBottom: 16, fontSize: 15, boxSizing: "border-box" }} />
        <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#3d3a52", marginBottom: 6 }}>Password</label>
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
          style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid #e6e4f5", marginBottom: 20, fontSize: 15, boxSizing: "border-box" }} />
        {error ? <p style={{ color: "#dc2626", fontSize: 14, margin: "0 0 16px" }}>{error}</p> : null}
        <button disabled={busy} style={{ width: "100%", background: "#7570f5", color: "#fff", border: 0, borderRadius: 999, padding: "14px", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>
          {busy ? "Signing in…" : "Sign in →"}
        </button>
      </form>
    </main>
  );
}
