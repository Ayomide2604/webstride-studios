import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader"; import SiteFooter from "../components/SiteFooter";
import PageHero,{CtaBand} from "../components/PageHero";
export const metadata:Metadata={title:"About — Webstride Studios",description:"Webstride Studios is an Edmonton web design studio building modern, affordable websites for local businesses."};
export default function About(){return <><SiteHeader active="about"/><main>
<PageHero badge="About" icon="bx-buildings" lead="An Edmonton web design studio helping local businesses get found, look professional, and win more customers online." title={<>Built in Edmonton, <span className="text-primary">for Edmonton businesses</span></>}/>
<section className="container py-5"><div className="row align-items-center g-5"><div className="col-lg-6">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/img/photos/studio.jpg" loading="lazy" alt="Website design work on a laptop" className="img-fluid rounded-4 shadow-sm about-photo"/></div>
<div className="col-lg-6"><h2 className="h1 pb-2">About Webstride Studios</h2><p className="text-body-secondary">Webstride Studios exists because too many good Edmonton businesses are invisible online — great work, happy customers, but no website for new people to find. We build modern, affordable sites for trades, salons, clinics, cafés and neighbourhood businesses, then keep them updated so owners can focus on their customers.</p>
<ul className="check-list"><li>Websites designed around your business, logo and photos</li><li>Clear monthly pricing, or pay once if you prefer</li><li>Free homepage mockup so you can see it before committing</li><li>Hosting, updates and support handled for you</li><li>Replies within 1 business day</li></ul>
<div className="d-flex flex-wrap gap-3"><a href="/contact" className="btn btn-primary"><i className="bx bx-message-dots me-1" aria-hidden="true"></i>Start your website</a><a href="/work" className="btn btn-outline-primary">See concepts</a></div></div></div></section>
<CtaBand/></main><SiteFooter/></>;}
