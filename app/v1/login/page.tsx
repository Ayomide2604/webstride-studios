"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "../../lib/supabaseBrowser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const sb = supabaseBrowser();
    if (!sb) { setError("Admin is not configured yet (missing Supabase public env vars)."); setBusy(false); return; }
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setError(error.message); return; }
    router.push("/v1");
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
