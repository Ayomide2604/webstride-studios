"use client";
import { useState } from "react";
import { work } from "../lib/siteData";
const cats=["All","Trades","Salon","Clinic","Café"];
export default function WorkGrid(){
  const [cat,setCat]=useState("All");const [open,setOpen]=useState<number|null>(null);
  const shown=work.filter(w=>cat==="All"||w.cat===cat);
  return <>
    <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter concepts by business type">
      {cats.map(c=><button type="button" key={c} aria-pressed={cat===c} onClick={()=>setCat(c)} className={`btn btn-sm ${cat===c?"btn-primary":"btn-outline-primary"}`}>{c}</button>)}
    </div>
    <div className="row g-4">{shown.map(w=>{const i=work.indexOf(w);return <div className="col-md-6" key={w.name}>
      <article className="card work-card h-100 border-0 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={w.photo} alt={w.alt} className="work-photo" loading="lazy"/>
        <div className="card-body p-4">
          <span className="badge bg-primary bg-opacity-10 text-primary mb-2"><i className={`bx ${w.icon} me-1`} aria-hidden="true"></i>{w.cat} · {"live" in w && w.live ? "Live site" : "Concept"}</span>
          <h2 className="h4 mb-1">{w.name}</h2><p className="text-body-secondary fs-sm mb-2">{w.sub}</p>
          <p className="mb-3">{w.tagline}</p>
          {"url" in w && w.url ? <a href={w.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm me-2">Visit live site</a> : null}<button type="button" className="btn btn-outline-primary btn-sm" aria-expanded={open===i} onClick={()=>setOpen(open===i?null:i)}>{open===i?"Hide details":"See what's included"}</button>
          {open===i&&<ul className="check-list mt-3 mb-0">{w.points.map(p=><li key={p}>{p}</li>)}<li>Tap-to-call, hours &amp; directions</li><li>Mobile-friendly, fast loading</li></ul>}
        </div></article></div>;})}
    </div>
    <p className="text-body-secondary text-center pt-4 mb-0">Live sites we have built, plus design concepts showing what yours could look like — built around your business, logo and photos.</p>
  </>;
}
