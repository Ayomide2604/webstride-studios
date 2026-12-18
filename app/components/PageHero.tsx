import { Reveal, Stagger, StaggerItem } from "./motion"; export default function PageHero({badge,icon,title,lead}:{badge:string;icon:string;title:React.ReactNode;lead:string}){
  return <section className="hero-gradient page-hero"><div className="container"><Stagger>
    <StaggerItem><span className="badge bg-primary bg-opacity-10 text-primary fs-sm mb-3"><i className={`bx ${icon} me-1`} aria-hidden="true"></i>{badge}</span></StaggerItem>
    <StaggerItem><h1 className="display-5 fw-bold mb-3">{title}</h1></StaggerItem>
    <StaggerItem><p className="fs-lg text-body-secondary page-hero-lead mb-0">{lead}</p></StaggerItem></Stagger>
  </div></section>;
}
export function CtaBand(){
  return <section className="container pb-5"><Reveal><div className="cta-band text-center">
    <h2 className="h1 mb-3">Ready for a website that brings in calls?</h2>
    <p className="fs-lg mb-4">Tell us about your business and get a free quote — replies within 1 business day.</p>
    <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center">
      <a href="/contact" className="btn btn-dark btn-lg"><i className="bx bx-message-dots me-1" aria-hidden="true"></i>Get a free quote</a>
      <a href="/pricing" className="btn btn-outline-dark btn-lg"><i className="bx bx-purchase-tag me-1" aria-hidden="true"></i>See plans from $49/month</a>
    </div></div></Reveal></section>;
}
