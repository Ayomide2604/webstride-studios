import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader"; import SiteFooter from "../components/SiteFooter";
import PageHero,{CtaBand} from "../components/PageHero"; import WorkGrid from "../components/WorkGrid";
export const metadata:Metadata={title:"Work & Concepts — Webstride Studios",description:"Example website concepts for Edmonton trades, salons, clinics and cafés."};
export default function Work(){return <><SiteHeader active="work"/><main>
<PageHero badge="Portfolio / Work" icon="bx-briefcase" lead="Design concepts for the kinds of Edmonton businesses we build for. Yours is designed around your logo, photos and services." title={<>See what your site <span className="text-primary">could look like</span></>}/>
<section className="container py-5"><WorkGrid/></section><CtaBand/></main><SiteFooter/></>;}
