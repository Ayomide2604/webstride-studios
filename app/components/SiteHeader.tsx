"use client";
import { useEffect, useState } from "react";
import AdminLink from "./AdminLink";

const links = [
  ["Home", "/"],
  ["Services", "/services"],
  ["Pricing", "/pricing"],
  ["Work", "/work"],
  ["About", "/about"],
  ["Blog", "/blog"],
  ["Contact", "/contact"],
] as const;
export type SitePage = "home" | "services" | "pricing" | "work" | "about" | "blog" | "contact";
const pageLabel: Record<SitePage, string> = { home: "Home", services: "Services", pricing: "Pricing", work: "Work", about: "About", blog: "Blog", contact: "Contact" };

export default function SiteHeader({ active }: { active?: SitePage }) {
  const [dark, setDark] = useState(false);
  const [navOpen, setNavOpen] = useState(false); const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-bs-theme") === "dark"); const onScroll = () => setScrolled(window.scrollY > 8); onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme(checked: boolean) {
    setDark(checked);
    document.documentElement.setAttribute("data-bs-theme", checked ? "dark" : "light");
    try {
      localStorage.setItem("theme", checked ? "dark" : "light");
    } catch {}
  }

  return (
    <header className={`header navbar navbar-expand-lg fixed-top shadow-sm${scrolled ? " header-scrolled" : ""}`}> 
      <div className="container">
        <a href="/" className="navbar-brand pe-sm-3" aria-label="Webstride Studios home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/img/logo.svg" width={146} height={48} alt="Webstride Studios logo" className="brand-logo logo-light-variant" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/img/logo-light.svg" width={146} height={48} alt="Webstride Studios logo" className="brand-logo logo-dark-variant" />
        </a>
        <button
          type="button"
          className="navbar-toggler"
          aria-controls="navbarNav"
          aria-expanded={navOpen}
          aria-label="Toggle navigation"
          onClick={() => setNavOpen(!navOpen)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <nav className={`collapse navbar-collapse${navOpen ? " show" : ""}`} id="navbarNav">
          <ul className="navbar-nav navbar-nav-scroll me-auto" style={{ ["--si-scroll-height" as string]: "520px" }}>
            {links.map(([label, href]) => (
              <li className="nav-item" key={label}>
                <a
                  href={href}
                  className={`nav-link${active && pageLabel[active] === label ? " active fw-bold text-primary" : ""}`}
                  aria-current={active && pageLabel[active] === label ? "page" : undefined}
                  onClick={() => setNavOpen(false)}
                >
                  {label}
                </a>
              </li>
            ))}
            <li className="nav-item"><AdminLink /></li>
          </ul>
          <a href="/contact" className="btn btn-primary btn-sm fs-sm rounded d-none d-lg-inline-flex">
            <i className="bx bx-rocket fs-5 lh-1 me-1" aria-hidden="true"></i>&nbsp;Start your website
          </a>
          <div className="form-check form-switch mode-switch ms-lg-3">
            <input
              type="checkbox"
              className="form-check-input"
              id="theme-mode"
              checked={dark}
              onChange={(e) => toggleTheme(e.target.checked)}
            />
            <label className="form-check-label d-none d-sm-block" htmlFor="theme-mode">
              <i className="bx bx-sun me-1" aria-hidden="true"></i>Light
            </label>
            <label className="form-check-label d-none d-sm-block" htmlFor="theme-mode">
              <i className="bx bx-moon me-1" aria-hidden="true"></i>Dark
            </label>
          </div>
        </nav>
      </div>
    </header>
  );
}
