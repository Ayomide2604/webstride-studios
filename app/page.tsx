import type { Metadata } from "next";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import { CtaBand } from "./components/PageHero"; import { HeroVisual, HoverCard, Reveal, Stagger, StaggerItem } from "./components/motion";
import { services, plans } from "./lib/siteData";
import { posts } from "./lib/posts";
export const metadata: Metadata = { title: "Web Design for Local Businesses", description: "Websites that bring customers to your door — for local businesses across Canada: trades, salons, clinics and cafés. Free homepage mockup, hosting included on plans from $49/month, or $499 flat fee.", alternates: { canonical: "/" } };
export default function Home() {
  return <>
    <SiteHeader active="home" />
    <main>
      <section className="hero-gradient page-hero"><div className="container-fluid px-3 px-lg-5" style={{maxWidth:"1500px",margin:"0 auto"}}><div className="row align-items-center g-4 g-lg-5">
        <div className="col-lg-5"><Stagger>
          <StaggerItem><span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3"><i className="bx bx-map-pin me-1" aria-hidden="true"></i>Web design for local businesses across Canada</span></StaggerItem>
          <StaggerItem><h1 className="display-4 fw-bold mb-3">Websites that bring customers <span className="text-primary">to your door.</span></h1></StaggerItem>
          <StaggerItem><p className="fs-lg text-body-secondary pb-2">We build modern, mobile-friendly websites for local businesses across Canada — trades, salons and barbers, clinics and cafés — so nearby customers can find you, trust you, and call you. Without the big-agency price tag.</p></StaggerItem>
          <StaggerItem><div className="d-flex flex-column flex-sm-row gap-3 pt-2">
            <a href="/pricing" className="btn btn-primary btn-lg"><i className="bx bx-purchase-tag me-1" aria-hidden="true"></i>See plans from $49/month</a>
            <a href="/contact" className="btn btn-outline-primary btn-lg"><i className="bx bx-message-dots me-1" aria-hidden="true"></i>Get a free quote</a>
          </div>
          <ul className="check-list pt-4 mb-0"><li>Mobile-friendly design that loads fast</li><li>Tap-to-call, directions, hours and reviews up front</li><li>Free homepage mockup before you commit</li><li>Hosting included on monthly plans · no setup fee</li></ul></StaggerItem></Stagger>
        </div>
        <div className="col-lg-7"><HeroVisual className="hero-img-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/img/photos/hero-mockup.webp" srcSet="/assets/img/photos/hero-mockup-800.webp 800w, /assets/img/photos/hero-mockup.webp 1400w" sizes="(max-width: 575.98px) 100vw, (max-width: 991.98px) 720px, 860px" alt="Modern trades business website shown on desktop and mobile with quote form and reviews" className="hero-mockup hero-img" width={1400} height={666} fetchPriority="high" /></HeroVisual>
        </div>
      </div></div></section>
      <section className="container py-5">
        <div className="text-center pb-4"><Reveal><h2 className="h1"><i className="bx bx-layout me-2 text-primary" aria-hidden="true"></i>What we build</h2><p className="fs-lg text-body-secondary mb-0">Everything a local business needs to look professional online.</p></Reveal></div>
        <div className="row g-4">{services.map(([icon,title,text])=>(<div className="col-md-4" key={title}><HoverCard className="card h-100 border-0 shadow-sm"><div className="card-body p-4"><div className="service-icon mb-3"><i className={`bx ${icon}`}></i></div><h3 className="h5">{title}</h3><p className="text-body-secondary mb-0">{text}</p></div></HoverCard></div>))}</div>
        <p className="text-center pt-4 mb-0"><a href="/services" className="btn btn-outline-primary">Explore services</a></p>
      </section>
      <section className="container py-4"><Reveal><div className="row align-items-center g-5">
        <div className="col-lg-6">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/img/photos/studio.jpg" loading="lazy" alt="Web designer building a local business website on a laptop" className="img-fluid rounded-4 shadow-sm about-photo" /></div>
        <div className="col-lg-6"><span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3"><i className="bx bx-user me-1" aria-hidden="true"></i>About Webstride Studios</span>
        <h2 className="h1 pb-2">Local, personal, and easy to work with</h2>
        <p className="text-body-secondary">Webstride Studios is a web design studio based in Edmonton, serving businesses across Canada built for local businesses. We design, build and maintain modern websites for trades, salons, clinics, cafés and neighbourhood businesses — clear pricing, no jargon, and support that actually replies.</p>
        <a href="/about" className="btn btn-primary"><i className="bx bx-buildings me-1" aria-hidden="true"></i>About Webstride</a></div>
      </div></Reveal></section>
      <section className="container py-5"><div className="text-center pb-4"><h2 className="h1"><i className="bx bx-list-check me-2 text-primary" aria-hidden="true"></i>How it works</h2></div>
        <div className="row g-4">{[["1","bx-chat","Tell us about your business","A short chat about your services, customers and what you want the site to do."],["2","bx-palette","See a design concept","We mock up your homepage with your logo and photos."],["3","bx-code-alt","We build and refine","Your pages, forms and details are built out, then adjusted with your feedback."],["4","bx-rocket","Go live and grow","Your site launches, and on a monthly plan we handle hosting and updates."]].map(([n,icon,title,text])=>(<div className="col-md-6 col-lg-3" key={n}><HoverCard><div className="d-flex align-items-center gap-2 mb-3"><div className="step-num">{n}</div><span className="service-icon step-icon"><i className={`bx ${icon}`} aria-hidden="true"></i></span></div><h3 className="h5">{title}</h3><p className="text-body-secondary">{text}</p></HoverCard></div>))}</div>
      </section>
      <section className="container py-5"><div className="text-center pb-4"><h2 className="h1"><i className="bx bx-purchase-tag me-2 text-primary" aria-hidden="true"></i>Simple monthly plans</h2><p className="fs-lg text-body-secondary mb-0">Starter $49/month · Growth $99/month · Pro $149/month · or $499 flat fee.</p></div>
        <div className="row g-4 align-items-stretch">{plans.map(p=>(<div className="col-md-4" key={p.name}><HoverCard className={`card plan-card h-100 shadow-sm ${"popular" in p&&p.popular?"border-primary border-2":"border"}`}><div className="card-body p-4 d-flex flex-column">{"popular" in p&&p.popular?<span className="badge bg-primary align-self-start mb-2">Most popular</span>:null}<h3 className="h5 text-uppercase text-body-secondary"><i className={`bx ${p.icon} me-1 text-primary`} aria-hidden="true"></i>{p.name}</h3><div className="display-6 fw-bold">${p.price}<span className="fs-6 text-body-secondary fw-normal">/month</span></div><ul className="check-list pt-3">{p.features.map(f=><li key={f}>{f}</li>)}</ul></StaggerItem></Stagger><a href="/pricing" className="btn btn-outline-primary mt-auto">Compare plans</a></div></HoverCard></div>))}</div>
      </section>
      <section className="container py-5"><div className="text-center pb-4"><h2 className="h1"><i className="bx bx-news me-2 text-primary" aria-hidden="true"></i>From the blog</h2></div>
        <div className="row g-4">{posts.slice(0,3).map(post=>(<div className="col-md-4" key={post.slug}><HoverCard className="h-100"><a href={`/blog/${post.slug}`} className="card blog-teaser-card h-100 border-0 shadow-sm text-decoration-none"><div className="card-body p-4"><span className="badge bg-primary bg-opacity-10 text-primary mb-2">{post.category}</span><h3 className="h5">{post.title}</h3><p className="text-body-secondary mb-0">{post.excerpt}</p></div></a></HoverCard></div>))}</div>
      </section>
      <CtaBand />
    </main>
    <SiteFooter />
  </>;
}
