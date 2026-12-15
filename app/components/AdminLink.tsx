"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "../lib/supabaseBrowser";

// Shows a subtle Dashboard link ONLY when a Supabase session exists for
// the allowlisted admin. Visitors never see a login/dashboard link.
// Starts hidden (loading) so it never flashes for visitors.
const ADMIN_EMAIL = "webstridestudios@gmail.com";

export default function AdminLink({ className = "nav-link", label = "Dashboard" }: { className?: string; label?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) return;
    let alive = true;
    const check = (email?: string | null) => {
      if (alive) setShow(email?.toLowerCase() === ADMIN_EMAIL);
    };
    sb.auth.getSession().then(({ data }) => check(data.session?.user?.email));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => check(session?.user?.email));
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  if (!show) return null;
  return <a href="/v1" className={className}><i className="bx bx-grid-alt me-1" aria-hidden="true"></i>{label}</a>;
}
