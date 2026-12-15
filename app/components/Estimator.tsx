"use client";
import { useState } from "react";
import { plans } from "../lib/siteData";
const addons=[["Online booking setup",20],["E-commerce / payments",40],["Logo help",15],["Copywriting help",15],["Google Business Profile help",10]] as const;
export default function Estimator(){
  const [plan,setPlan]=useState(1);const [flat,setFlat]=useState(false);const [picked,setPicked]=useState<string[]>([]);
  const addTotal=addons.filter(([n])=>picked.includes(n)).reduce((s,[,p])=>s+p,0);
  const monthly=plans[plan].price+addTotal;
  return <div className="card border-0 shadow-sm"><div className="card-body p-4 p-lg-5">
    <h2 className="h3 mb-1"><i className="bx bx-calculator me-2 text-primary" aria-hidden="true"></i>Estimate your plan</h2>
    <p className="text-body-secondary">Pick a plan and any extras for a ballpark. Your written quote confirms the exact scope.</p>
    <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Choose a plan">
      {plans.map((p,i)=><button type="button" key={p.name} aria-pressed={!flat&&plan===i} onClick={()=>{setPlan(i);setFlat(false);}} className={`btn ${!flat&&plan===i?"btn-primary":"btn-outline-primary"}`}>{p.name} — ${p.price}/mo</button>)}
      <button type="button" aria-pressed={flat} onClick={()=>setFlat(true)} className={`btn ${flat?"btn-primary":"btn-outline-primary"}`}>Flat fee — $499 once</button>
    </div>
    {!flat&&<><span className="fw-bold d-block mb-2">Optional extras (per month)</span>
    <div className="d-flex flex-wrap gap-2 mb-4">{addons.map(([n,p])=><button type="button" key={n} aria-pressed={picked.includes(n)} onClick={()=>setPicked(prev=>prev.includes(n)?prev.filter(x=>x!==n):[...prev,n])} className={`btn btn-sm ${picked.includes(n)?"btn-primary":"btn-outline-primary"}`}>{n} +${p}</button>)}</div></>}
    <div className="estimate-box d-flex flex-column flex-sm-row align-items-sm-center gap-3">
      <div><div className="text-body-secondary fs-sm">Estimated</div>
      <div className="display-6 fw-bold">{flat?"$499":`$${monthly}`}<span className="fs-6 text-body-secondary fw-normal">{flat?" one-time":"/month"}</span></div></div>
      <a href="/contact" className="btn btn-primary btn-lg ms-sm-auto">Get my exact quote</a>
    </div></div></div>;
}
