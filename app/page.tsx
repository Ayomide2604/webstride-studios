"use client";
import { useEffect, useState } from "react";

type ExampleKey = "trades" | "salon" | "clinic";

const examples: Record<
  ExampleKey,
  {
    label: string;
    url: string;
    initials: string;
    color: string;
    name: string;
    sub: string;
    photo: string;
    alt: string;
    open: string;
    rating: string;
    tagline: string;
    services: string[];
  }
> = {
  trades: {
    label: "Trades",
    url: "smithplumbing.ca",
    initials: "SP",
    color: "#b45309",
    name: "Smith Plumbing",
    sub: "Plumbing & Heating · Edmonton",
    photo: "/assets/img/photos/trades.webp",
    alt: "Plumber at work on a job in Edmonton",
    open: "Open now · Closes 6:00 p.m.",
    rating: "★★★★★ 4.9 (128 reviews)",
    tagline: "Fast, honest plumbing repairs — same-week appointments across Edmonton.",
    services: ["Emergency repairs", "Drain cleaning", "Hot water tanks"],
  },
  salon: {
    label: "Salon & barber",
    url: "glowstudioyeg.ca",
    initials: "GS",
    color: "#7570f5",
    name: "Glow Studio",
    sub: "Hair & Beauty · Edmonton",
    photo: "/assets/img/photos/salon.jpg",
    alt: "Hair stylist working with a client in a bright salon",
    open: "Open now · Closes 8:00 p.m.",
    rating: "★★★★★ 5.0 (214 reviews)",
    tagline: "Cuts, colour and styling with easy online booking.",
    services: ["Haircuts & styling", "Colour & balayage", "Online booking"],
  },
  clinic: {
    label: "Clinic & care",
    url: "riverbendphysio.ca",
    initials: "RP",
    color: "#4741d6",
    name: "Riverbend Physio",
    sub: "Physiotherapy Clinic · Edmonton",
    photo: "/assets/img/photos/clinic.jpg",
    alt: "Physiotherapist guiding a patient through an exercise in a clinic",
    open: "Open now · Closes 7:00 p.m.",
    rating: "★★★★★ 4.9 (96 reviews)",
    tagline: "Book an assessment online and get back to moving comfortably.",
    services: ["Initial assessments", "Sports injury rehab", "Direct billing help"],
  },
};

const planOptions = [
  "Starter — $49/month",
  "Growth — $99/month",
  "Pro — $149/month",
  "Flat fee — $499 one-time",
  "Not sure yet",
];

const extraOptions = [
  "Online booking",
  "Quote request form",
  "Logo help",
  "Copywriting help",
  "Google Business Profile help",
  "E-commerce / online payments",
];

const faqs = [
  {
    q: "How much does a website cost?",
    a: "Monthly plans start at $49/month (Starter), with Growth at $99/month and Pro at $149/month. If you prefer to pay once, a starter website is a $499 flat fee. Your written quote confirms the exact scope and terms before work begins.",
  },
  {
    q: "I already have Instagram / Facebook. Do I still need a website?",
    a: "Social pages are great for regulars, but new customers usually search Google first. A website gives you a home base with your services, hours, reviews and tap-to-call buttons that you control.",
  },
  {
    q: "What do you need from me to start?",
    a: "Just the basics: your business name, services, contact details, hours, and any logo or photos you have. If you don't have photos yet, we'll help you plan what to use.",
  },
  {
    q: "Can you update my site after it launches?",
    a: "Yes. Monthly plans include updates, so price changes, new photos and seasonal offers can be added without you touching any code.",
  },
];

export default function Home() {
  const [dark, setDark] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [example, setExample] = useState<ExampleKey>("trades");
  const [swapping, setSwapping] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({
    name: "",
    business: "",
    email: "",
    phone: "",
    type: "Trades / home services",
    plan: "Growth — $99/month",
    message: "",
    website: "", // honeypot — humans never fill this
  });
  const [extras, setExtras] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [note, setNote] = useState("Send your details and we'll reply with next steps and a quote.");

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-bs-theme") === "dark");
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("in");
        }),
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  function toggleTheme(checked: boolean) {
    setDark(checked);
    document.documentElement.setAttribute("data-bs-theme", checked ? "dark" : "light");
    try {
      localStorage.setItem("theme", checked ? "dark" : "light");
    } catch {}
  }

  function setExampleKey(key: ExampleKey) {
    if (key === example) return;
    setSwapping(true);
    setTimeout(() => {
      setExample(key);
      setSwapping(false);
    }, 160);
  }

  function choosePlan(plan: string) {
    setForm((f) => ({ ...f, plan }));
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }

  function estimate() {
    const match = form.plan.match(/\$(\d+)/);
    return match ? Number(match[1]) : null;
  }

  function toggleExtra(extra: string) {
    setExtras((prev) =>
      prev.includes(extra) ? prev.filter((x) => x !== extra) : [...prev, extra]
    );
  }

  function projectText() {
    const est = estimate();
    return (
      "Hi Ayomide,\n\nI would like a website for my business.\n\n" +
      `Name: ${form.name.trim()}\n` +
      `Business: ${form.business.trim()}\n` +
      `Email: ${form.email.trim()}\n` +
      (form.phone.trim() ? `Phone: ${form.phone.trim()}\n` : "") +
      `Business type: ${form.type}\n` +
      `Plan: ${form.plan}\n` +
      (extras.length ? `Extras: ${extras.join(", ")}\n` : "") +
      (est !== null ? `Estimate: $${est}${form.plan.includes("/month") ? "/month" : ""}\n` : "") +
      (form.message.trim() ? `What I need: ${form.message.trim()}\n` : "") +
      "\nThanks!"
    );
  }

  function valid() {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    const ok = Boolean(form.name.trim() && form.business.trim() && emailOk);
    setError(
      ok ? "" : "Please add your name, business name, and a valid email address so we can reply."
    );
    return ok;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid() || status === "sending") return;
    setStatus("sending");
    setNote("Sending…");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          business: form.business.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          type: form.type,
          plan: form.plan,
          extras,
          estimate: estimate(),
          message: form.message.trim(),
          website: form.website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Submission failed");
      setStatus("sent");
      setNote("Thanks — your enquiry is in. We'll reply with next steps and a quote shortly.");
    } catch {
      // Fallback only if the API fails: open the visitor's email app.
      setStatus("failed");
      setNote(
        "Online sending didn't work — opening your email app instead. You can also copy the details below."
      );
      const subject = encodeURIComponent(`Website enquiry — ${form.business.trim()}`);
      const body = encodeURIComponent(projectText());
      window.location.href = `mailto:webstridestudios@gmail.com?subject=${subject}&body=${body}`;
    }
  }

  async function copyDetails() {
    if (!valid()) return;
    try {
      await navigator.clipboard.writeText(projectText());
      setNote("Copied — paste it into an email to webstridestudios@gmail.com.");
    } catch {
      setNote("Copy didn't work in this browser — use the send button instead.");
    }
  }

  const ex = examples[example];

  return (
    <>
      {/* Navbar (Silicon) */}
      <header className="header navbar navbar-expand-lg fixed-top shadow-sm">
        <div className="container">
          <a href="#top" className="navbar-brand pe-sm-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/img/logo.svg" width={146} height={48} alt="Webstride Studios logo" className="brand-logo logo-light-variant" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/img/logo-light.svg" width={146} height={48} alt="Webstride Studios logo" className="brand-logo logo-dark-variant" />
          </a>
          <div className="form-check form-switch mode-switch pe-lg-1 ms-auto me-4">
            <input
              type="checkbox"
              className="form-check-input"
              id="theme-mode"
              checked={dark}
              onChange={(e) => toggleTheme(e.target.checked)}
            />
            <label className="form-check-label d-none d-sm-block" htmlFor="theme-mode">Light</label>
            <label className="form-check-label d-none d-sm-block" htmlFor="theme-mode">Dark</label>
          </div>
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
              <li className="nav-item"><a href="#services" className="nav-link" onClick={() => setNavOpen(false)}>Services</a></li>
              <li className="nav-item"><a href="#process" className="nav-link" onClick={() => setNavOpen(false)}>Process</a></li>
              <li className="nav-item"><a href="#pricing" className="nav-link" onClick={() => setNavOpen(false)}>Pricing</a></li>
              <li className="nav-item"><a href="#faq" className="nav-link" onClick={() => setNavOpen(false)}>FAQ</a></li>
              <li className="nav-item"><a href="#contact" className="nav-link" onClick={() => setNavOpen(false)}>Contact</a></li>
            </ul>
            <a href="#contact" className="btn btn-primary btn-sm fs-sm rounded d-none d-lg-inline-flex">
              <i className="bx bx-rocket fs-5 lh-1 me-1"></i>&nbsp;Start your website
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="hero-gradient pt-5 mt-5">
          <div className="container pt-4 pt-lg-5 pb-5">
            <div className="row align-items-center g-5">
              <div className="col-lg-6">
                <span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3">
                  Edmonton web design for local businesses
                </span>
                <h1 className="display-4 fw-bold mb-3">
                  A website that helps local customers{" "}
                  <span className="text-primary">find you, trust you, and call you.</span>
                </h1>
                <p className="fs-lg text-body-secondary pb-2">
                  Webstride Studios builds modern, mobile-friendly websites for trades,
                  salons and barbers, clinics, cafés and other Edmonton businesses —
                  without the big-agency price tag.
                </p>
                <div className="d-flex flex-column flex-sm-row gap-3 pt-2">
                  <a href="#pricing" className="btn btn-primary btn-lg">See plans from $49/month</a>
                  <a href="#contact" className="btn btn-outline-primary btn-lg">Get a free quote</a>
                </div>
                <ul className="check-list pt-4 mb-0">
                  <li>Mobile-friendly design that loads fast</li>
                  <li>Tap-to-call, directions, hours and reviews up front</li>
                  <li>Monthly plans or a one-time flat fee — your choice</li>
                </ul>
              </div>
              <div className="col-lg-6">
                <div className="d-flex gap-2 mb-3" role="tablist" aria-label="Example business websites">
                  {(Object.keys(examples) as ExampleKey[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={example === k}
                      aria-pressed={example === k}
                      onClick={() => setExampleKey(k)}
                      className={`btn btn-sm ${example === k ? "btn-primary" : "btn-outline-primary"}`}
                    >
                      {examples[k].label}
                    </button>
                  ))}
                </div>
                <div className={`preview-shell fade-swap${swapping ? " swapping" : ""}`}>
                  <div className="preview-bar">
                    <span className="preview-dot"></span>
                    <span className="preview-dot"></span>
                    <span className="preview-dot"></span>
                    <span className="preview-url">{ex.url}</span>
                  </div>
                  <div className="p-4">
                    <div className="d-flex align-items-center gap-3 mb-3">
                      <div className="preview-logo" style={{ background: ex.color }}>{ex.initials}</div>
                      <div>
                        <div className="h5 mb-0">{ex.name}</div>
                        <div className="text-body-secondary fs-sm">{ex.sub}</div>
                      </div>
                      <a href="tel:+17805550142" className="btn btn-primary btn-sm ms-auto">
                        <i className="bx bx-phone me-1"></i>Call
                      </a>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="preview-photo rounded-3 mb-3" src={ex.photo} width={1920} height={1282} alt={ex.alt} />
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      <span className="badge bg-primary bg-opacity-10 text-primary">{ex.open}</span>
                      <span className="badge bg-secondary bg-opacity-10 text-body">{ex.rating}</span>
                    </div>
                    <p className="mb-2">{ex.tagline}</p>
                    <ul className="check-list mb-0">
                      {ex.services.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="fs-sm text-body-secondary text-center pt-3 mb-0">
                  Example concepts — your site is built around your business, logo and photos.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Services */}
        <section className="container py-5" id="services">
          <div className="text-center pb-4 reveal">
            <h2 className="h1">What we build</h2>
            <p className="fs-lg text-body-secondary mb-0">
              Everything a local business needs to look professional online.
            </p>
          </div>
          <div className="row g-4">
            {[
              ["bx-layout", "Business websites", "A clean, modern site with your services, photos, hours, reviews and contact details — easy to read on any phone."],
              ["bx-calendar-check", "Booking & quote forms", "Let customers request appointments or quotes right from your site, so enquiries land in your inbox ready to answer."],
              ["bx-map", "Google-ready setup", "Help with your Google Business Profile and the basics that help nearby customers find you in search and maps."],
            ].map(([icon, title, text]) => (
              <div className="col-md-4 reveal" key={title}>
                <div className="card h-100 border-0 shadow-sm">
                  <div className="card-body p-4">
                    <div className="service-icon mb-3"><i className={`bx ${icon}`}></i></div>
                    <h3 className="h5">{title}</h3>
                    <p className="text-body-secondary mb-0">{text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* About */}
        <section className="container py-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6 reveal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/img/photos/studio.jpg"
                width={800}
                height={600}
                loading="lazy"
                alt="Website design work on a laptop at a tidy desk"
                className="img-fluid rounded-4 shadow-sm about-photo"
              />
            </div>
            <div className="col-lg-6 reveal">
              <span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3">
                About Webstride Studios
              </span>
              <h2 className="h1 pb-2">Local, personal, and easy to work with</h2>
              <p className="text-body-secondary">
                I&apos;m Ayomide, the owner of Webstride Studios here in Edmonton. I work
                directly with local business owners — no account managers, no jargon. You
                tell me about your business, I design and build your site, and I keep it
                updated so you can focus on your customers.
              </p>
              <ul className="check-list">
                <li>Direct contact with the person building your site</li>
                <li>Clear monthly pricing, or pay once if you prefer</li>
                <li>Built for trades, salons, clinics and neighbourhood businesses</li>
              </ul>
              <a href="#contact" className="btn btn-primary">Talk to Ayomide</a>
            </div>
          </div>
        </section>

        {/* Process */}
        <section className="container py-5" id="process">
          <div className="text-center pb-4 reveal">
            <h2 className="h1">How it works</h2>
            <p className="fs-lg text-body-secondary mb-0">
              Four simple steps from first chat to live website.
            </p>
          </div>
          <div className="row g-4">
            {[
              ["1", "Tell us about your business", "A short chat about your services, customers and what you want the site to do."],
              ["2", "See a design concept", "We mock up your homepage with your logo and photos so you can picture the finished site."],
              ["3", "We build and refine", "Your pages, forms and details are built out, then adjusted with your feedback."],
              ["4", "Go live and grow", "Your site launches, and on a monthly plan we handle hosting and updates for you."],
            ].map(([n, title, text]) => (
              <div className="col-md-6 col-lg-3 reveal" key={n}>
                <div className="step-num mb-3">{n}</div>
                <h3 className="h5">{title}</h3>
                <p className="text-body-secondary">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section className="container py-5" id="pricing">
          <div className="text-center pb-4 reveal">
            <h2 className="h1">Simple monthly plans</h2>
            <p className="fs-lg text-body-secondary mb-0">
              Pick a plan that fits your business. Prefer to pay once? See the flat-fee option below.
            </p>
          </div>
          <div className="row g-4 align-items-stretch">
            <div className="col-md-4 reveal">
              <div className="card plan-card h-100 border shadow-sm">
                <div className="card-body p-4 d-flex flex-column">
                  <h3 className="h5 text-uppercase text-body-secondary">Starter</h3>
                  <div className="display-6 fw-bold">
                    $49<span className="fs-6 text-body-secondary fw-normal">/month</span>
                  </div>
                  <ul className="check-list pt-3">
                    <li>5-page website</li>
                    <li>Mobile-friendly design</li>
                    <li>Contact form</li>
                    <li>Hosting + SSL included</li>
                    <li>Basic updates</li>
                  </ul>
                  <button type="button" className="btn btn-outline-primary mt-auto" onClick={() => choosePlan("Starter — $49/month")}>
                    Choose Starter
                  </button>
                </div>
              </div>
            </div>
            <div className="col-md-4 reveal">
              <div className="card plan-card h-100 border-0 shadow" style={{ outline: "2px solid #7570f5" }}>
                <div className="card-body p-4 d-flex flex-column">
                  <div className="d-flex align-items-center justify-content-between">
                    <h3 className="h5 text-uppercase text-body-secondary mb-0">Growth</h3>
                    <span className="badge bg-primary" style={{ color: "#010101" }}>Most popular</span>
                  </div>
                  <div className="display-6 fw-bold pt-2">
                    $99<span className="fs-6 text-body-secondary fw-normal">/month</span>
                  </div>
                  <ul className="check-list pt-3">
                    <li>Everything in Starter</li>
                    <li>Online booking or quote form</li>
                    <li>Google Business Profile help</li>
                    <li>Monthly content updates</li>
                    <li>Priority support</li>
                  </ul>
                  <button type="button" className="btn btn-primary mt-auto" onClick={() => choosePlan("Growth — $99/month")}>
                    Choose Growth
                  </button>
                </div>
              </div>
            </div>
            <div className="col-md-4 reveal">
              <div className="card plan-card h-100 border shadow-sm">
                <div className="card-body p-4 d-flex flex-column">
                  <h3 className="h5 text-uppercase text-body-secondary">Pro</h3>
                  <div className="display-6 fw-bold">
                    $149<span className="fs-6 text-body-secondary fw-normal">/month</span>
                  </div>
                  <ul className="check-list pt-3">
                    <li>Everything in Growth</li>
                    <li>E-commerce or advanced features</li>
                    <li>Unlimited small updates</li>
                    <li>Monthly performance report</li>
                  </ul>
                  <button type="button" className="btn btn-outline-primary mt-auto" onClick={() => choosePlan("Pro — $149/month")}>
                    Choose Pro
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="text-center pt-4 reveal">
            <p className="fs-lg mb-2">
              Prefer to pay once? <strong>$499 flat fee</strong> for a starter website.
            </p>
            <button type="button" className="btn btn-outline-primary" onClick={() => choosePlan("Flat fee — $499 one-time")}>
              Choose the flat fee
            </button>
            <p className="fs-sm text-body-secondary pt-3 mb-0">
              Exact scope and terms are confirmed in your written quote before any work begins.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="container py-5" id="faq">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="text-center pb-4 reveal">
                <h2 className="h1">Frequently asked questions</h2>
              </div>
              <div className="accordion reveal">
                {faqs.map((f, i) => (
                  <div className="accordion-item" key={f.q}>
                    <h3 className="accordion-header">
                      <button
                        className={`accordion-button${openFaq === i ? "" : " collapsed"}`}
                        type="button"
                        aria-expanded={openFaq === i}
                        onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                      >
                        {f.q}
                      </button>
                    </h3>
                    <div className={`accordion-collapse collapse${openFaq === i ? " show" : ""}`}>
                      <div className="accordion-body">{f.a}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="container pb-5" id="contact">
          <div className="card border-0 shadow overflow-hidden reveal">
            <div className="row g-0">
              <div className="col-lg-5 p-4 p-lg-5" style={{ background: "#7570f5", color: "#010101" }}>
                <h2 className="h1" style={{ color: "#010101" }}>Start your project</h2>
                <p>Tell us a little about your business and we&apos;ll reply with next steps and a quote.</p>
                <p className="mb-2">
                  <i className="bx bx-envelope me-2"></i>
                  <a href="mailto:webstridestudios@gmail.com" style={{ color: "#010101", fontWeight: 700 }}>
                    webstridestudios@gmail.com
                  </a>
                </p>
                <p className="mb-2">
                  <i className="bx bx-phone me-2"></i>
                  <a href="tel:+14376855676" style={{ color: "#010101", fontWeight: 700 }}>
                    437-685-5676
                  </a>
                </p>
                <p className="mb-0"><i className="bx bx-map me-2"></i>Edmonton, Alberta</p>
              </div>
              <div className="col-lg-7 p-4 p-lg-5">
                <form onSubmit={submit} noValidate>
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="fName">Your name *</label>
                      <input
                        className="form-control"
                        type="text"
                        id="fName"
                        required
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                      />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="fBusiness">Business name *</label>
                      <input
                        className="form-control"
                        type="text"
                        id="fBusiness"
                        required
                        autoComplete="organization"
                        value={form.business}
                        onChange={(e) => setForm({ ...form, business: e.target.value })}
                      />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="fEmail">Email *</label>
                      <input
                        className="form-control"
                        type="email"
                        id="fEmail"
                        required
                        autoComplete="email"
                        placeholder="you@yourbusiness.ca"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="fPhone">Phone (optional)</label>
                      <input
                        className="form-control"
                        type="tel"
                        id="fPhone"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="fType">Business type</label>
                      <select
                        className="form-select"
                        id="fType"
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                      >
                        <option>Trades / home services</option>
                        <option>Salon / barber / beauty</option>
                        <option>Clinic / health &amp; care</option>
                        <option>Café / restaurant</option>
                        <option>Other local business</option>
                      </select>
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="fPlan">Plan you&apos;re interested in</label>
                      <select
                        className="form-select"
                        id="fPlan"
                        value={form.plan}
                        onChange={(e) => setForm({ ...form, plan: e.target.value })}
                      >
                        {planOptions.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12">
                      <span className="form-label d-block">Extras you&apos;re interested in (optional)</span>
                      <div className="d-flex flex-wrap gap-3">
                        {extraOptions.map((extra) => (
                          <div className="form-check" key={extra}>
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`extra-${extra}`}
                              checked={extras.includes(extra)}
                              onChange={() => toggleExtra(extra)}
                            />
                            <label className="form-check-label" htmlFor={`extra-${extra}`}>
                              {extra}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                    {/* Honeypot: hidden from people, bots fill it in */}
                    <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
                      <label htmlFor="fWebsite">Website</label>
                      <input
                        type="text"
                        id="fWebsite"
                        tabIndex={-1}
                        autoComplete="off"
                        value={form.website}
                        onChange={(e) => setForm({ ...form, website: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="fMessage">What do you need?</label>
                      <textarea
                        className="form-control"
                        id="fMessage"
                        rows={4}
                        placeholder="e.g. A website for my plumbing company with online quote requests"
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      {error && (
                        <div className="alert alert-danger" role="alert">
                          {error}
                        </div>
                      )}
                      {status === "sent" && (
                        <div className="alert alert-success" role="alert">
                          Enquiry sent — check your inbox for a confirmation email.
                        </div>
                      )}
                      <button type="submit" className="btn btn-primary btn-lg" disabled={status === "sending"}>
                        {status === "sending" ? "Sending…" : "Send project details"}
                      </button>
                      <button type="button" className="btn btn-outline-primary btn-lg ms-2" onClick={copyDetails}>
                        Copy details
                      </button>
                      <p className="fs-sm text-body-secondary pt-2 mb-0">{note}</p>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="footer pt-5 pb-4" style={{ background: "rgba(117,112,245,.08)" }}>
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/img/logo.svg" width={170} height={56} loading="lazy" alt="Webstride Studios logo" className="footer-logo logo-light-variant mb-3" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/img/logo-light.svg" width={170} height={56} loading="lazy" alt="Webstride Studios logo" className="footer-logo logo-dark-variant mb-3" />
              <p className="text-body-secondary mb-0">
                Modern websites for Edmonton local businesses — trades, salons, clinics and
                more. Plans from $49/month or a $499 flat fee.
              </p>
            </div>
            <div className="col-6 col-lg-2">
              <h3 className="h6 text-uppercase">Explore</h3>
              <ul className="nav flex-column">
                <li className="nav-item"><a href="#services" className="nav-link px-0">Services</a></li>
                <li className="nav-item"><a href="#process" className="nav-link px-0">Process</a></li>
                <li className="nav-item"><a href="#pricing" className="nav-link px-0">Pricing</a></li>
                <li className="nav-item"><a href="#faq" className="nav-link px-0">FAQ</a></li>
              </ul>
            </div>
            <div className="col-6 col-lg-2">
              <h3 className="h6 text-uppercase">Plans</h3>
              <ul className="nav flex-column">
                <li className="nav-item"><a href="#pricing" className="nav-link px-0">Starter — $49/mo</a></li>
                <li className="nav-item"><a href="#pricing" className="nav-link px-0">Growth — $99/mo</a></li>
                <li className="nav-item"><a href="#pricing" className="nav-link px-0">Pro — $149/mo</a></li>
                <li className="nav-item"><a href="#pricing" className="nav-link px-0">Flat fee — $499</a></li>
              </ul>
            </div>
            <div className="col-lg-3">
              <h3 className="h6 text-uppercase">Contact</h3>
              <p className="mb-1"><a href="mailto:webstridestudios@gmail.com">webstridestudios@gmail.com</a></p>
              <p className="mb-1"><a href="tel:+14376855676">437-685-5676</a></p>
              <p className="text-body-secondary mb-0">Edmonton, Alberta, Canada</p>
            </div>
          </div>
          <hr className="my-4" />
          <p className="fs-sm text-body-secondary mb-0">
            © {new Date().getFullYear()} Webstride Studios. All rights reserved.
          </p>
        </div>
      </footer>

      <a href="#top" className="btn-scroll-top" aria-label="Back to top">
        <span className="btn-scroll-top-tooltip text-muted fs-sm me-2">Top</span>
        <i className="btn-scroll-top-icon bx bx-chevron-up"></i>
      </a>
    </>
  );
}
