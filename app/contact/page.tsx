import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader"; import SiteFooter from "../components/SiteFooter";
import PageHero from "../components/PageHero"; import ContactForm from "../components/ContactForm";
export const metadata:Metadata={title:"Get a Free Website Quote",description:"Get a free quote and homepage mockup for your business website, wherever you are in Canada. Tell us about your business — we reply within 1 business day.",alternates:{canonical:"/contact"}};
export default function Contact(){return <><SiteHeader active="contact"/><main>
<PageHero badge="Contact" icon="bx-envelope" lead="Tell us about your business and what you need. We will reply within 1 business day with next steps and a quote." title={<>Get your <span className="text-primary">free quote</span></>}/>
<section className="container py-5"><div className="row g-5"><div className="col-lg-4">
<h2 className="h4 mb-3">Reach us directly</h2>
<ul className="footer-links footer-contact">
<li><a href="mailto:info@webstridestudios.ca"><i className="bx bx-envelope" aria-hidden="true"></i>info@webstridestudios.ca</a></li>
<li><a href="tel:+14376855676"><i className="bx bx-phone" aria-hidden="true"></i>437-685-5676</a></li>
<li><span><i className="bx bx-map-pin" aria-hidden="true"></i>Edmonton, Alberta, Canada</span></li>
<li><span><i className="bx bx-time" aria-hidden="true"></i>Replies within 1 business day</span></li></ul>
<div className="card border-0 shadow-sm mt-4"><div className="card-body p-4"><h3 className="h5">What happens next?</h3><ol className="text-body-secondary mb-0"><li>We review your details</li><li>You get a reply with a quote and next steps</li><li>See a homepage mockup before you commit</li></ol></div></div>
</div><div className="col-lg-8"><ContactForm/></div></div></section></main><SiteFooter/></>;}
