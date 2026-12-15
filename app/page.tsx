import type { Metadata } from "next";
import Script from "next/script";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import { CtaBand } from "./components/PageHero";
import { services, plans, work } from "./lib/siteData";
import { posts } from "./lib/posts";
export const metadata: Metadata = { title: "Webstride Studios — Websites for Edmonton Local Businesses", description: "Modern, mobile-friendly websites for Edmonton trades, salons, clinics and local businesses. Plans from $49/month or a $499 flat fee." };
export default function Home() {
  return <>
    <SiteHeader active="home" />
    <main>
      <section className="hero-gradient page-hero"><div className="container"><div className="row align-items-center g-5">
        <div className="col-lg-6">
          <span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3"><i className="bx bx-map-pin me-1" aria-hidden="true"></i>Edmonton web design for local businesses</span>
          <h1 className="display-4 fw-bold mb-3">A website that helps local customers <span className="text-primary">find you, trust you, and call you.</span></h1>
          <p className="fs-lg text-body-secondary pb-2">Webstride Studios builds modern, mobile-friendly websites for trades, salons and barbers, clinics, cafés and other Edmonton businesses — without the big-agency price tag.</p>
          <div className="d-flex flex-column flex-sm-row gap-3 pt-2">
            <a href="/pricing" className="btn btn-primary btn-lg"><i className="bx bx-purchase-tag me-1" aria-hidden="true"></i>See plans from $49/month</a>
            <a href="/contact" className="btn btn-outline-primary btn-lg"><i className="bx bx-message-dots me-1" aria-hidden="true"></i>Get a free quote</a>
          </div>
          <ul className="check-list pt-4 mb-0"><li>Mobile-friendly design that loads fast</li><li>Tap-to-call, directions, hours and reviews up front</li><li>Monthly plans or a one-time flat fee — your choice</li></ul>
        </div>
        <div className="col-lg-6">
          <div className="lottie-wrap" aria-hidden="true"><lottie-player src="/assets/json/animation-digital-agency.json" background="transparent" speed="1" loop autoplay style={{width:"100%",maxWidth:560,margin:"0 auto"}}></lottie-player></div>
          <div className="preview-shell mt-3"><div className="preview-bar"><span className="preview-dot"></span><span className="preview-dot"></span><span className="preview-dot"></span><span className="preview-url">yourbusiness.ca</span></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}<img className="preview-photo" src={work[0].photo} alt={work[0].alt} /></div>
          <p className="fs-sm text-body-secondary text-center pt-3 mb-0">Example concept — your site is built around your business, logo and photos. <a href="/work">See more concepts</a></p>
        </div>
      </div></div></section>
      <section className="container py-5">
        <div className="text-center pb-4"><h2 className="h1"><i className="bx bx-layout me-2 text-primary" aria-hidden="true"></i>What we build</h2><p className="fs-lg text-body-secondary mb-0">Everything a local business needs to look professional online.</p></div>
        <div className="row g-4">{services.map(([icon,title,text])=>(<div className="col-md-4" key={title}><div className="card h-100 border-0 shadow-sm"><div className="card-body p-4"><div className="service-icon mb-3"><i className={`bx ${icon}`}></i></div><h3 className="h5">{title}</h3><p className="text-body-secondary mb-0">{text}</p></div></div></div>))}</div>
        <p className="text-center pt-4 mb-0"><a href="/services" className="btn btn-outline-primary">Explore services</a></p>
      </section>
      <section className="container py-4"><div className="row align-items-center g-5">
        <div className="col-lg-6">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/img/photos/studio.jpg" loading="lazy" alt="Website design work on a laptop at a tidy desk" className="img-fluid rounded-4 shadow-sm about-photo" /></div>
        <div className="col-lg-6"><span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3"><i className="bx bx-user me-1" aria-hidden="true"></i>About Webstride Studios</span>
        <h2 className="h1 pb-2">Local, personal, and easy to work with</h2>
        <p className="text-body-secondary">I&apos;m Michael, the founder of Webstride Studios here in Edmonton. I work directly with local business owners — no account managers, no jargon.</p>
        <a href="/about" className="btn btn-primary"><i className="bx bx-user me-1" aria-hidden="true"></i>Meet Michael</a></div>
      </div></section>
      <section className="container py-5"><div className="text-center pb-4"><h2 className="h1"><i className="bx bx-list-check me-2 text-primary" aria-hidden="true"></i>How it works</h2></div>
        <div className="row g-4">{[["1","bx-chat","Tell us about your business","A short chat about your services, customers and what you want the site to do."],["2","bx-palette","See a design concept","We mock up your homepage with your logo and photos."],["3","bx-code-alt","We build and refine","Your pages, forms and details are built out, then adjusted with your feedback."],["4","bx-rocket","Go live and grow","Your site launches, and on a monthly plan we handle hosting and updates."]].map(([n,icon,title,text])=>(<div className="col-md-6 col-lg-3" key={n}><div className="d-flex align-items-center gap-2 mb-3"><div className="step-num">{n}</div><span className="service-icon step-icon"><i className={`bx ${icon}`} aria-hidden="true"></i></span></div><h3 className="h5">{title}</h3><p className="text-body-secondary">{text}</p></div>))}</div>
      </section>
      <section className="container py-5"><div className="text-center pb-4"><h2 className="h1"><i className="bx bx-purchase-tag me-2 text-primary" aria-hidden="true"></i>Simple monthly plans</h2><p className="fs-lg text-body-secondary mb-0">Starter $49/month · Growth $99/month · Pro $149/month · or $499 flat fee.</p></div>
        <div className="row g-4 align-items-stretch">{plans.map(p=>(<div className="col-md-4" key={p.name}><div className={`card plan-card h-100 shadow-sm ${"popular" in p&&p.popular?"border-primary border-2":"border"}`}><div className="card-body p-4 d-flex flex-column">{"popular" in p&&p.popular?<span className="badge bg-primary align-self-start mb-2">Most popular</span>:null}<h3 className="h5 text-uppercase text-body-secondary"><i className={`bx ${p.icon} me-1 text-primary`} aria-hidden="true"></i>{p.name}</h3><div className="display-6 fw-bold">${p.price}<span className="fs-6 text-body-secondary fw-normal">/month</span></div><ul className="check-list pt-3">{p.features.map(f=><li key={f}>{f}</li>)}</ul><a href="/pricing" className="btn btn-outline-primary mt-auto">Compare plans</a></div></div></div>))}</div>
      </section>
      <section className="container py-5"><div className="text-center pb-4"><h2 className="h1"><i className="bx bx-news me-2 text-primary" aria-hidden="true"></i>From the blog</h2></div>
        <div className="row g-4">{posts.slice(0,3).map(post=>(<div className="col-md-4" key={post.slug}><a href={`/blog/${post.slug}`} className="card blog-teaser-card h-100 border-0 shadow-sm text-decoration-none"><div className="card-body p-4"><span className="badge bg-primary bg-opacity-10 text-primary mb-2">{post.category}</span><h3 className="h5">{post.title}</h3><p className="text-body-secondary mb-0">{post.excerpt}</p></div></a></div>))}</div>
      </section>
      <CtaBand />
    </main>
    <SiteFooter />
    <Script src="/assets/vendor/@lottiefiles/lottie-player/dist/lottie-player.js" strategy="lazyOnload" />
  </>;
}
