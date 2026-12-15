"use client";
import { useState } from "react";
const planOptions=["Starter — $49/month","Growth — $99/month","Pro — $149/month","Flat fee — $499 one-time","Not sure yet"];
const extraOptions=["Online booking","Quote request form","Logo help","Copywriting help","Google Business Profile help","E-commerce / online payments"];
export default function ContactForm({initialPlan="Growth — $99/month"}:{initialPlan?:string}){
  const [form,setForm]=useState({name:"",business:"",email:"",phone:"",type:"Trades / home services",plan:initialPlan,message:"",hp:""});
  const [extras,setExtras]=useState<string[]>([]);
  const [error,setError]=useState("");
  const [status,setStatus]=useState<"idle"|"sending"|"sent"|"failed">("idle");
  const [note,setNote]=useState("Send your details and we'll reply with next steps and a quote.");
  const set=(k:string,v:string)=>setForm(f=>({...f,[k]:v}));
  const estimate=()=>{const m=form.plan.match(/\$(\d+)/);return m?Number(m[1]):null;};
  async function submit(e:React.FormEvent){
    e.preventDefault();
    const ok=Boolean(form.name.trim()&&form.business.trim()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()));
    setError(ok?"":"Please add your name, business name, and a valid email address so we can reply.");
    if(!ok||status==="sending")return;
    setStatus("sending");setNote("Sending your details…");
    try{
      const res=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:form.name.trim(),business:form.business.trim(),email:form.email.trim().toLowerCase(),phone:form.phone.trim(),type:form.type,plan:form.plan,extras:[...extras],estimate:estimate(),message:form.message.trim(),hp:form.hp})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.ok)throw new Error(typeof data.error==="string"&&data.error?data.error:"Something went wrong sending your details.");
      setStatus("sent");setNote("Thanks — your details are in. Michael will reply within 1 business day.");
    }catch(err){setStatus("failed");setNote(`${err instanceof Error?err.message:"Something went wrong."} Please try again, or email info@webstridestudios.ca.`);}
  }
  return <form onSubmit={submit} className="card border-0 shadow-sm"><div className="card-body p-4 p-lg-5">
    <div className="row g-3">
      <div className="col-md-6"><label className="form-label fw-bold" htmlFor="cf-name">Your name *</label><input id="cf-name" className="form-control" value={form.name} onChange={e=>set("name",e.target.value)} autoComplete="name" required/></div>
      <div className="col-md-6"><label className="form-label fw-bold" htmlFor="cf-business">Business name *</label><input id="cf-business" className="form-control" value={form.business} onChange={e=>set("business",e.target.value)} autoComplete="organization" required/></div>
      <div className="col-md-6"><label className="form-label fw-bold" htmlFor="cf-email">Email *</label><input id="cf-email" type="email" className="form-control" value={form.email} onChange={e=>set("email",e.target.value)} autoComplete="email" required/></div>
      <div className="col-md-6"><label className="form-label fw-bold" htmlFor="cf-phone">Phone (optional)</label><input id="cf-phone" type="tel" className="form-control" value={form.phone} onChange={e=>set("phone",e.target.value)} autoComplete="tel"/></div>
      <div className="col-md-6"><label className="form-label fw-bold" htmlFor="cf-type">Business type</label><select id="cf-type" className="form-select" value={form.type} onChange={e=>set("type",e.target.value)}>{["Trades / home services","Salon / barber / beauty","Clinic / health & care","Café / restaurant / retail","Other local business"].map(o=><option key={o}>{o}</option>)}</select></div>
      <div className="col-md-6"><label className="form-label fw-bold" htmlFor="cf-plan">Plan you're interested in</label><select id="cf-plan" className="form-select" value={form.plan} onChange={e=>set("plan",e.target.value)}>{planOptions.map(o=><option key={o}>{o}</option>)}</select></div>
      <div className="col-12"><span className="form-label fw-bold d-block">Extras you might want</span><div className="d-flex flex-wrap gap-2">{extraOptions.map(x=><button type="button" key={x} aria-pressed={extras.includes(x)} onClick={()=>setExtras(p=>p.includes(x)?p.filter(y=>y!==x):[...p,x])} className={`btn btn-sm ${extras.includes(x)?"btn-primary":"btn-outline-primary"}`}>{x}</button>)}</div></div>
      <div className="col-12"><label className="form-label fw-bold" htmlFor="cf-message">Tell us about your business</label><textarea id="cf-message" className="form-control" rows={4} value={form.message} onChange={e=>set("message",e.target.value)} placeholder="Services, area you serve, current website or social pages…"/></div>
      {/* Honeypot: humans never fill this */}
      <div aria-hidden="true" style={{position:"absolute",left:"-9999px",top:"auto",width:1,height:1,overflow:"hidden"}}><label>Leave this empty<input tabIndex={-1} autoComplete="off" value={form.hp} onChange={e=>set("hp",e.target.value)}/></label></div>
      {error?<div className="col-12"><div className="alert alert-danger mb-0" role="alert">{error}</div></div>:null}
      <div className="col-12 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
        <button className="btn btn-primary btn-lg" disabled={status==="sending"}>{status==="sending"?"Sending…":"Send my details"}</button>
        <p className={`mb-0 ${status==="sent"?"text-success fw-bold":status==="failed"?"text-danger":"text-body-secondary"}`} role="status">{note}</p>
      </div>
    </div></div></form>;
}
