import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader"; import SiteFooter from "../components/SiteFooter";
import PageHero,{CtaBand} from "../components/PageHero";
export const metadata:Metadata={title:"About — Webstride Studios",description:"Michael, founder of Webstride Studios in Edmonton, builds websites for local businesses."};
export default function About(){return <><SiteHeader active="about"/><main>
<PageHero badge="About" icon="bx-user" lead="A small Edmonton studio with one point of contact: Michael, the person who designs and builds your site." title={<>Local, personal, <span className="text-primary">easy to work with</span></>}/>
<section className="container py-5"><div className="row align-items-center g-5"><div className="col-lg-6">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/img/photos/studio.jpg" loading="lazy" alt="Website design work on a laptop" className="img-fluid rounded-4 shadow-sm about-photo"/></div>
<div className="col-lg-6"><h2 className="h1 pb-2">Hi, I&apos;m Michael</h2><p className="text-body-secondary">I started Webstride Studios because too many good Edmonton businesses were invisible online — great work, happy customers, but no website for new people to find. I build modern, affordable sites for trades, salons, clinics, cafés and neighbourhood businesses, then keep them updated so owners can focus on their customers.</p>
<ul className="check-list"><li>Direct contact with the person building your site</li><li>Clear monthly pricing, or pay once if you prefer</li><li>Free homepage mockup so you can see it before committing</li><li>Replies within 1 business day</li></ul>
<div className="d-flex flex-wrap gap-3"><a href="/contact" className="btn btn-primary"><i className="bx bx-message-dots me-1" aria-hidden="true"></i>Talk to Michael</a><a href="/work" className="btn btn-outline-primary">See concepts</a></div></div></div></section>
<CtaBand/></main><SiteFooter/></>;}
